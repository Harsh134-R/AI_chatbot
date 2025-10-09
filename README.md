```markdown
# AI Chatbot for Automated Conversations

An AI-powered chatbot application that enables automated, contextual conversations through a modern web interface. Leveraging OpenRouter API for AI responses, Nhost/Hasura for backend and database, and n8n for workflow automation.

## Live Demo

Try it out: https://talkwithai123.netlify.app/

## Features

- Automated conversational AI powered by OpenRouter
- Real-time messaging with optimistic UI updates
- Workflow automation for AI triggers using n8n
- Secure authentication and authorization via Nhost
- Scalable GraphQL backend with Hasura
- Local testing with ngrok and cloud deployment on Render
- Responsive React frontend hosted on Netlify

## Tech Stack

- **Frontend:** React.js, Tailwind CSS  
- **Backend:** Hasura GraphQL, Nhost Auth & Storage  
- **AI Integration:** OpenRouter API  
- **Automation:** n8n workflows  
- **Deployment:** Render (backend), Netlify (frontend)  
- **Local Development:** ngrok  

## Setup

1. Clone the repository:
   ```
   git clone <repo-url>
   ```

2. Install dependencies in both client and server folders:
   ```
   cd client && npm install
   cd ../server && npm install
   ```

3. Create a `.env` file in each folder and define:
   ```
   NHOST_BACKEND_URL=
   NHOST_PROJECT_ID=
   OPENROUTER_API_KEY=
   HASURA_GRAPHQL_ENDPOINT=
   NGROK_AUTH_TOKEN=
   ```

4. Start local development:
   ```
   # In server folder
   npm start

   # In client folder
   npm start
   ngrok http 3000
   ```

5. Deploy:
   - Push server to Render  
   - Push client to Netlify  

## Usage

- Click **+ New Chat** to start a conversation.  
- Type a message and press **Send**.  
- The bot will respond automatically, with messages streamed in real time.

## Contributing

Contributions are welcome! Please open issues or submit pull requests.

## License

This project is licensed under the MIT License.  
```
