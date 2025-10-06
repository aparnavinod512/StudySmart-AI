# Ollama Document Summarizer & Q&A

A powerful document processing system that uses Ollama LLMs to summarize documents and answer questions about their content. Built with Express.js, MongoDB, and Ollama.

## Features

- 🔐 **User Authentication**: JWT-based authentication with role-based access control
- 👥 **User Roles**: Support for admin, moderator, and user roles
- 📄 **Document Upload**: Support for PDF, DOCX, and text files (user-specific)
- 🤖 **AI Summarization**: Automatic document summarization using Ollama
- 💬 **Conversational Q&A**: Chat with your documents with context retention
- 🔍 **Smart Chunking**: Intelligent text splitting and relevance scoring
- 🌊 **Streaming Support**: Real-time streaming responses
- 💾 **MongoDB Storage**: Persistent storage for users, documents, and conversations
- 🔒 **Access Control**: Users can only access their own files and conversations (admins can access all)

## Architecture

```
ollama-summarizer/
├── src/
│   ├── config/          # Configuration (database, etc.)
│   ├── models/          # MongoDB schemas (User, FileDocument, Conversation)
│   ├── services/        # Business logic (Ollama, text processing, file extraction)
│   ├── routes/          # API endpoints (auth, upload, conversation, qa, files)
│   ├── middleware/      # Express middleware (auth, cors)
│   ├── scripts/         # Utility scripts (createAdmin)
│   └── app.js          # Express app setup
├── uploads/            # Temporary file uploads
├── server.js          # Application entry point
└── .env               # Environment configuration
```

## Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or Atlas)
- [Ollama](https://ollama.ai) with a model installed (e.g., llama3.2, mistral)

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd ollama-summarizer
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` to match your setup:
```env
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
PORT=3000
MONGODB_URI=mongodb://localhost:27017/document-qa

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-make-it-long-and-random
JWT_EXPIRES_IN=7d
```

**⚠️ IMPORTANT**: Change the `JWT_SECRET` to a strong, random value in production!

4. Start MongoDB (if running locally):
```bash
mongod
```

5. Start Ollama and pull a model:
```bash
ollama serve
ollama pull llama3.2
```

6. Create an admin user:
```bash
node src/scripts/createAdmin.js
```

This creates an admin user with:
- Email: `admin@example.com`
- Password: `admin123`
- Role: `admin`

**⚠️ Change the password after first login!**

7. Start the server:
```bash
npm start
```

## API Endpoints

### Authentication (Public)
- `POST /auth/register` - Register a new user
- `POST /auth/login` - Login and get JWT token
- `GET /auth/me` - Get current user profile (protected)
- `PUT /auth/profile` - Update user profile (protected)
- `PUT /auth/password` - Change password (protected)
- `GET /auth/users` - List all users (admin only)
- `PUT /auth/users/:userId/role` - Update user role (admin only)
- `DELETE /auth/users/:userId` - Deactivate user (admin only)

### Document Upload (Protected)
- `POST /upload` - Upload and process a document (PDF, DOCX, TXT)
  - Requires: Bearer token
  - Saves userId with the file

### Conversational Q&A (Protected)
- `POST /conversation/start` - Start a new conversation
- `POST /conversation/chat` - Ask a question (non-streaming)
- `POST /conversation/chat-stream` - Ask a question (streaming)
- `GET /conversation/:conversationId` - Get conversation history
- `GET /conversations` - List all conversations (filtered by user)
- `DELETE /conversation/:conversationId` - Delete a conversation

### Single Question (Protected)
- `POST /qa` - Ask a single question (non-streaming)
- `POST /qa-stream` - Ask a single question (streaming)

### File Management (Protected)
- `GET /files` - List all uploaded files (filtered by user)
- `DELETE /files/:fileId` - Delete a file

### Health Check (Public)
- `GET /health` - Server health status
- `GET /` - API information

## Usage Examples

### 1. Register a User
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "name": "John Doe"
  }'
```

Response includes JWT token:
```json
{
  "message": "User registered successfully",
  "user": { "userId": "...", "email": "...", "name": "...", "role": "user" },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 2. Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

### 3. Upload a Document (with authentication)
```bash
curl -X POST http://localhost:3000/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@document.pdf"
```

Response:
```json
{
  "fileId": "uuid-here",
  "summary": {
    "title": "Document Title",
    "summary": "Brief summary...",
    "bullets": ["Key point 1", "Key point 2", ...]
  }
}
```

### 4. Start a Conversation
```bash
curl -X POST http://localhost:3000/conversation/start \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"fileId": "uuid-here"}'
```

### 5. Ask a Question
```bash
curl -X POST http://localhost:3000/conversation/chat \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "conversation-uuid",
    "question": "What is the main topic?"
  }'
```

## Development

### Project Structure

- **Models** (`src/models/`): MongoDB schemas for documents and conversations
- **Services** (`src/services/`):
  - `ollamaService.js` - Ollama API integration
  - `textProcessor.js` - Text chunking and scoring
  - `fileExtractor.js` - PDF/DOCX text extraction
- **Routes** (`src/routes/`): API endpoint handlers
- **Config** (`src/config/`): Database and app configuration

### Adding New Features

1. Create service in `src/services/`
2. Add routes in `src/routes/`
3. Register routes in `src/app.js`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `OLLAMA_URL` | Ollama server URL | `http://localhost:11434` |
| `OLLAMA_MODEL` | Model to use | `llama2` |
| `PORT` | Server port | `3000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/document-qa` |
| `JWT_SECRET` | Secret key for JWT signing | (required - change in production) |
| `JWT_EXPIRES_IN` | JWT token expiration time | `7d` |

## Troubleshooting

### Ollama Connection Issues
- Ensure Ollama is running: `ollama serve`
- Check the model is installed: `ollama list`
- Verify OLLAMA_URL in `.env`

### MongoDB Connection Issues
- Ensure MongoDB is running
- Check MONGODB_URI in `.env`
- Verify network connectivity

### File Upload Issues
- Check file size limits in multer configuration
- Ensure `uploads/` directory exists
- Verify file format (PDF, DOCX, TXT)

## License

ISC

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
