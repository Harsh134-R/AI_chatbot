import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const graphqlRequest = async (nhost, query, variables) => {
  const token = await nhost.auth.getAccessToken();
  const response = await fetch('https://lbhnahteqnfddofxglue.hasura.ap-south-1.nhost.run/v1/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : ''
    },
    body: JSON.stringify({ query, variables })
  });
  const { data, errors } = await response.json();
  if (errors) throw new Error(errors[0].message);
  return data;
};

const GET_CHATS_QUERY = `
  query GetChats {
    chats {
      id
      title
    }
  }
`;

const CREATE_CHAT_MUTATION = `
  mutation CreateChat($title: String!) {
    insert_chats_one(object: { title: $title }) {
      id
      title
    }
  }
`;

const GET_MESSAGES_QUERY = `
  query GetMessages($chatId: uuid!) {
    messages(where: { chat_id: { _eq: $chatId } }, order_by: { created_at: asc }) {
      id
      content
      is_bot
    }
  }
`;

// Mutation to insert user message (without is_bot)
const SEND_MESSAGE_MUTATION = `
  mutation SendMessage($chatId: uuid!, $content: String!) {
    insert_messages_one(object: { chat_id: $chatId, content: $content }) {
      id
    }
  }
`;

// Hasura Action mutation to trigger n8n bot reply
const SEND_BOT_REPLY_ACTION = `
  mutation SendBotAction($chatId: uuid!, $message: String!) {
    sendMessage(chat_id: $chatId, message: $message)
  }
`;

function ChatApp({ nhost }) {
  const [selectedChatId, setSelectedChatId] = useState(null);
  const queryClient = useQueryClient();

  // Fetch chats
  const { data: chatsData } = useQuery({
    queryKey: ['chats'],
    queryFn: () => graphqlRequest(nhost, GET_CHATS_QUERY),
    select: (data) => data.chats
  });

  const createChatMutation = useMutation({
    mutationFn: ({ title }) => graphqlRequest(nhost, CREATE_CHAT_MUTATION, { title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    }
  });

  // Fetch messages for selected chat with polling (consider switching to subscriptions)
  const { data: messages } = useQuery({
    queryKey: ['messages', selectedChatId],
    queryFn: () => graphqlRequest(nhost, GET_MESSAGES_QUERY, { chatId: selectedChatId }),
    select: (data) => data.messages,
    enabled: !!selectedChatId,
    refetchInterval: 5000
  });

  // Insert user message mutation
  const sendMessageMutation = useMutation({
    mutationFn: ({ chatId, content }) =>
      graphqlRequest(nhost, SEND_MESSAGE_MUTATION, { chatId, content }),
    onMutate: async ({ content }) => {
      const previousMessages = queryClient.getQueryData(['messages', selectedChatId]);
      const optimisticMessage = {
        id: Date.now(),
        content,
        is_bot: false
      };
      queryClient.setQueryData(
        ['messages', selectedChatId],
        (old) => {
          const arr = Array.isArray(old) ? old : [];
          return [...arr, optimisticMessage];
        }
      );
      return { previousMessages };
    },
    onError: (err, variables, context) => {
      if (context && context.previousMessages) {
        queryClient.setQueryData(['messages', selectedChatId], context.previousMessages);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', selectedChatId] });
    }
  });

  // Mutation to call Hasura Action to trigger bot reply
  const sendBotReplyMutation = useMutation({
    mutationFn: ({ chatId, message }) =>
      graphqlRequest(nhost, SEND_BOT_REPLY_ACTION, { chatId, message })
  });

  // Combined send message handler
  const handleSendMessage = async (content) => {
    if (selectedChatId && content) {
      // 1. Insert user message
      await sendMessageMutation.mutateAsync({ chatId: selectedChatId, content });
      // 2. Call Hasura Action for bot reply
      await sendBotReplyMutation.mutateAsync({ chatId: selectedChatId, message: content });
    }
  };

  // Memoized chat list rendering
  const memoizedChats = useMemo(
    () =>
      chatsData?.map((chat) => (
        <div
          key={chat.id}
          onClick={() => setSelectedChatId(chat.id)}
          className={`p-2 mb-2 cursor-pointer rounded ${
            selectedChatId === chat.id ? 'bg-blue-200' : 'hover:bg-gray-200'
          }`}
        >
          {chat.title || 'Untitled'}
        </div>
      )),
    [chatsData, selectedChatId]
  );

  // Create chat
  const handleCreateChat = async () => {
    await createChatMutation.mutateAsync({ title: 'New Chat' });
  };

  return (
    <div className="flex h-screen">
      <div className="w-1/4 bg-gray-100 p-4 border-r">
        <h2 className="text-lg font-bold mb-4">Chats</h2>
        <button
          onClick={handleCreateChat}
          disabled={createChatMutation.isPending}
          className="w-full p-2 mb-4 bg-blue-500 text-white rounded disabled:opacity-50"
        >
          New Chat
        </button>
        {memoizedChats}
      </div>
      <div className="flex-1 p-4 flex flex-col">
        {selectedChatId ? (
          <>
            <h2 className="text-lg font-bold mb-4">Messages</h2>
            <div className="flex-1 overflow-y-auto border p-4 mb-4 rounded bg-gray-50">
              {messages?.map((msg) => (
                <div
                  key={msg.id}
                  className={`mb-2 p-3 rounded-lg max-w-md ${
                    msg.is_bot
                      ? 'bg-gray-200 text-left'
                      : 'bg-blue-500 text-white ml-auto text-right'
                  }`}
                >
                  {msg.content}
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const content = e.target.elements.message.value;
                handleSendMessage(content);
                e.target.reset();
              }}
              className="flex"
            >
              <input
                name="message"
                placeholder="Type a message"
                className="flex-1 p-2 border rounded-l"
              />
              <button type="submit" disabled={sendMessageMutation.isPending} className="p-2 bg-blue-500 text-white rounded-r disabled:opacity-50">
                Send
              </button>
            </form>
          </>
        ) : (
          <p className="text-center mt-10">Select a chat to view messages</p>
        )}
      </div>
    </div>
  );
}

export default ChatApp;
