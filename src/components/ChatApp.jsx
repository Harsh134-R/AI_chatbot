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
  <div className="flex h-screen bg-gray-50">
  {/* Sidebar */}
  <aside className="w-72 bg-white border-r shadow-sm p-6 flex flex-col">
    <h2 className="text-xl font-semibold text-gray-800 mb-6">Chats</h2>
    <button
      onClick={handleCreateChat}
      disabled={createChatMutation.isPending}
      className="w-full py-2 mb-4 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white font-medium rounded-lg transition-transform transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed shadow"
    >
      + New Chat
    </button>
    <nav className="flex-1 space-y-2 overflow-y-auto">
      {memoizedChats}
    </nav>
  </aside>

  {/* Main Content */}
  <main className="flex-1 flex flex-col p-8">
    {selectedChatId ? (
      <>
        <header className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-800">Messages</h2>
          {sendMessageMutation.isPending && (
            <div className="flex items-center space-x-2 text-gray-500">
              <svg className="animate-spin h-5 w-5 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              <span>Sending...</span>
            </div>
          )}
        </header>

        <div className="flex-1 overflow-y-auto bg-white rounded-lg shadow-inner p-6 flex flex-col space-y-4">
          {messages?.map(msg => (
            <div
              key={msg.id}
              className={`max-w-[70%] px-4 py-3 rounded-2xl break-words relative ${
                msg.is_bot
                  ? 'bg-gray-100 text-gray-800 self-start'
                  : 'bg-blue-600 text-white self-end'
              }`}
            >
              {/* Arrow pointer */}
              <span
                className={`absolute top-2 ${
                  msg.is_bot ? '-left-2' : '-right-2'
                } w-0 h-0 border-t-8 border-b-8 border-transparent ${
                  msg.is_bot ? 'border-r-8 border-gray-100' : 'border-l-8 border-blue-600'
                }`}
              />
              {msg.content}
            </div>
          ))}

          {createChatMutation.isPending && (
            <div className="flex space-x-4 animate-pulse self-start">
              <div className="h-6 w-6 bg-gray-300 rounded-full" />
              <div className="flex-1 h-6 bg-gray-300 rounded-lg" />
            </div>
          )}
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            const content = e.target.elements.message.value;
            handleSendMessage(content);
            e.target.reset();
          }}
          className="mt-6 flex items-center"
        >
          <input
            type="text"
            name="message"
            placeholder="Type your message..."
            className="flex-1 px-4 py-3 border border-gray-200 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200"
          />
          <button
            type="submit"
            disabled={sendMessageMutation.isPending}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-r-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </form>
      </>
    ) : (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-gray-500 italic">Select a chat to view messages</p>
      </div>
    )}
  </main>
</div>



  );
}

export default ChatApp;
