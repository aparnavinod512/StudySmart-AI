# Ollama Document Summarizer - Postman API Documentation

Complete API documentation and testing guide for the Ollama Document Summarizer & Q&A system.

## 📁 Collection Files

### 🔐 **NEW: Authenticated Collection (Recommended)**
- `ollama-summarizer-auth.postman_collection.json` - **Full collection with JWT authentication**
- `AUTH-GUIDE.md` - Complete authentication guide
- `TOKEN-MANAGEMENT.md` - **NEW: Detailed automatic token management guide**

### 📦 Legacy Collection (No Auth)
- `ollama-summarizer.postman_collection.json` - Original collection (no authentication)
- `README.md` - This documentation file

> **⚠️ Important:** The API now requires authentication. Use the **authenticated collection** for full functionality!

## 🎯 Documentation Quick Links

| Document | Purpose |
|----------|---------|
| **README.md** (this file) | General API documentation and overview |
| **AUTH-GUIDE.md** | Authentication workflow, examples, and troubleshooting |
| **TOKEN-MANAGEMENT.md** | How automatic token saving works in Postman |

## 🚀 Quick Start

### 1. Import Collection

**For Full Functionality (With Authentication):**
1. Open Postman
2. Click **Import** button
3. Select `ollama-summarizer-auth.postman_collection.json`
4. Collection will appear with automatic token management

**OR - Legacy Collection (No Auth):**
1. Import `ollama-summarizer.postman_collection.json`
2. Note: This won't work with the current API (auth required)

### 2. Setup Environment

**Create Postman Environment (Recommended):**
1. Click **Environments** in left sidebar
2. Click **"+"** to create new environment
3. Name it (e.g., "Local Development")
4. Select it from dropdown in top-right corner

**Environment Variables (Auto-managed):**

| Variable | Description | Auto-Saved By |
|----------|-------------|---------------|
| `base_url` | API server URL | Manual (default: `http://localhost:3000`) |
| `auth_token` | JWT Bearer token | ✅ Login/Register endpoints |
| `file_id` | Uploaded file ID | ✅ Upload endpoint |
| `conversation_id` | Conversation ID | ✅ Start Conversation endpoint |

> **💡 Pro Tip:** All variables are automatically saved - no manual copying needed! See [TOKEN-MANAGEMENT.md](TOKEN-MANAGEMENT.md) for details.

### 3. Prerequisites

Before testing, ensure:

```bash
# 1. MongoDB is running
mongod

# 2. Ollama is running with a model
ollama serve
ollama pull llama3.2

# 3. Create admin user (first time only)
node src/scripts/createAdmin.js

# 4. Server is running
npm start
```

**Default Admin Account:**
- Email: `admin@example.com`
- Password: `admin123`
- **⚠️ Change password after first login!**

## 📋 API Workflow

### Authenticated Workflow (Current)

```mermaid
graph LR
    A[Login/Register] --> B[Get JWT Token]
    B --> C[Upload Document]
    C --> D[Get fileId]
    D --> E[Start Conversation]
    E --> F[Get conversationId]
    F --> G[Ask Questions]
    G --> H[Get Answers]
```

### Legacy Workflow (Old - No Auth)

```mermaid
graph LR
    A[Upload Document] --> B[Get fileId]
    B --> C[Start Conversation]
    C --> D[Get conversationId]
    D --> E[Ask Questions]
    E --> F[Get Answers]
```

### Step-by-Step Guide (Authenticated)

#### Step 0: Login/Register

**Endpoint:** `POST /auth/login` or `POST /auth/register`

1. Use "Login" request with admin credentials:
   - Email: `admin@example.com`
   - Password: `admin123`
2. Click **Send**
3. `auth_token` is automatically saved
4. All subsequent requests automatically include the token

**OR Register a new user:**
1. Use "Register User" request
2. Provide email, password, and name
3. `auth_token` is automatically saved

#### Step 1: Upload a Document

**Endpoint:** `POST /upload`

1. Select the "Upload Document" request
2. Go to **Body** tab → **form-data**
3. Click on file input and select a PDF, DOCX, or TXT file
4. Click **Send**
5. `file_id` is automatically saved to environment

**Example Response:**
```json
{
  "fileId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "summary": {
    "title": "Document Title",
    "summary": "Brief summary...",
    "bullets": ["Point 1", "Point 2", ...]
  },
  "message": "Upload processed and saved..."
}
```

#### Step 2: Start a Conversation

**Endpoint:** `POST /conversation/start`

1. Select "Start Conversation" request
2. Body already uses `{{file_id}}` variable
3. Click **Send**
4. `conversation_id` is automatically saved

**Example Response:**
```json
{
  "conversationId": "f1e2d3c4-b5a6-7890-dcba-ef0987654321",
  "fileId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "filename": "document.pdf",
  "message": "Conversation started..."
}
```

#### Step 3: Ask Questions

**Endpoint:** `POST /conversation/chat`

1. Select "Chat (Non-Streaming)" request
2. Body already uses `{{conversation_id}}` variable
3. Modify the question in the body
4. Click **Send**

**Example Request:**
```json
{
  "conversationId": "{{conversation_id}}",
  "question": "What are the main topics?"
}
```

**Example Response:**
```json
{
  "answer": "The main topics covered are...",
  "usedChunks": [0, 2, 5, 8],
  "conversationId": "f1e2d3c4-b5a6-7890-dcba-ef0987654321"
}
```

## 📚 API Reference

### 1. Health & Info Endpoints

#### GET / - API Information
Returns API metadata and available endpoints.

**No parameters required**

**Response:**
- API name, version
- Complete endpoint list

#### GET /health - Health Check
Check server and database status.

**Response Fields:**
- `status`: "ok" or error
- `mongodb`: "connected" or "disconnected"
- `timestamp`: Current server time

---

### 2. Document Upload

#### POST /upload - Upload Document

Upload and process a document for Q&A.

**Request:**
- **Method:** POST
- **Content-Type:** multipart/form-data
- **Body:** Form field `file` with document

**Supported Formats:**
- PDF (.pdf)
- Word (.docx)
- Text (.txt)

**Processing Steps:**
1. Text extraction from file
2. Text chunking (1800 chars per chunk)
3. AI summarization (first 6 chunks)
4. MongoDB storage

**Response:**
```json
{
  "fileId": "uuid",
  "summary": {
    "title": "Generated title",
    "summary": "3-6 sentence summary",
    "bullets": ["key point 1", "key point 2", ...]
  },
  "message": "Success message"
}
```

**Error Codes:**
- `400` - No file or empty file
- `500` - Processing/Ollama error

---

### 3. Conversational Q&A

#### POST /conversation/start - Start Conversation

Initialize a new conversation session.

**Request Body:**
```json
{
  "fileId": "file-uuid"
}
```

**Response:**
```json
{
  "conversationId": "conversation-uuid",
  "fileId": "file-uuid",
  "filename": "document.pdf",
  "message": "Conversation started..."
}
```

**Use Cases:**
- Create new Q&A session
- Enable contextual follow-up questions
- Separate conversation threads

---

#### POST /conversation/chat - Ask Question (Non-Streaming)

Ask a question with conversation context.

**Request Body:**
```json
{
  "conversationId": "conversation-uuid",
  "question": "Your question here"
}
```

**How It Works:**
1. Retrieves last 6 conversation messages
2. Scores document chunks by relevance
3. Selects top 4 chunks (or 3 if no keyword match)
4. Includes conversation history in prompt
5. Generates contextual answer
6. Saves to conversation history

**Response:**
```json
{
  "answer": "AI-generated answer with context",
  "usedChunks": [0, 2, 5],
  "conversationId": "conversation-uuid"
}
```

**Context Features:**
- Understands "it", "that", "the previous point"
- Maintains topic continuity
- References earlier discussion

---

#### POST /conversation/chat-stream - Ask Question (Streaming)

Same as `/conversation/chat` but with Server-Sent Events streaming.

**Request Body:**
```json
{
  "conversationId": "conversation-uuid",
  "question": "Your question"
}
```

**Response Format (SSE):**

**Start Event:**
```
data: {"type": "start", "usedChunks": [0, 2, 5]}
```

**Token Events:**
```
data: {"type": "token", "content": "The"}
data: {"type": "token", "content": " answer"}
data: {"type": "token", "content": " is..."}
```

**Done Event:**
```
data: {"type": "done", "fullText": "Complete answer"}
```

**Error Event:**
```
data: {"type": "error", "message": "Error description"}
```

**Client Example (JavaScript):**
```javascript
const eventSource = new EventSource('/conversation/chat-stream');

let fullAnswer = '';

eventSource.addEventListener('message', (e) => {
  const data = JSON.parse(e.data);

  switch(data.type) {
    case 'start':
      console.log('Using chunks:', data.usedChunks);
      break;
    case 'token':
      fullAnswer += data.content;
      updateUI(data.content); // Append to display
      break;
    case 'done':
      console.log('Complete:', data.fullText);
      eventSource.close();
      break;
    case 'error':
      console.error('Error:', data.message);
      eventSource.close();
      break;
  }
});
```

---

#### GET /conversation/:conversationId - Get History

Retrieve complete conversation history.

**URL Parameters:**
- `conversationId` - Conversation UUID

**Response:**
```json
{
  "conversationId": "uuid",
  "fileId": "file-uuid",
  "filename": "document.pdf",
  "messages": [
    {
      "role": "user",
      "content": "Question text",
      "timestamp": "2024-01-15T10:35:00.000Z",
      "usedChunks": []
    },
    {
      "role": "assistant",
      "content": "Answer text",
      "timestamp": "2024-01-15T10:35:02.000Z",
      "usedChunks": [0, 2, 5]
    }
  ],
  "createdAt": "2024-01-15T10:35:00.000Z",
  "updatedAt": "2024-01-15T10:36:00.000Z"
}
```

---

#### GET /conversations - List Conversations

Get all conversations, optionally filtered by file.

**Query Parameters:**
- `fileId` (optional) - Filter by file

**Response:**
```json
[
  {
    "conversationId": "uuid",
    "fileId": "file-uuid",
    "filename": "document.pdf",
    "messageCount": 6,
    "createdAt": "2024-01-15T10:35:00.000Z",
    "updatedAt": "2024-01-15T10:40:00.000Z",
    "lastMessage": "Preview of last message (100 chars)..."
  }
]
```

---

#### DELETE /conversation/:conversationId - Delete Conversation

Delete a conversation and all messages.

**URL Parameters:**
- `conversationId` - Conversation to delete

**Response:**
```json
{
  "message": "Conversation deleted successfully",
  "conversationId": "uuid"
}
```

**Notes:**
- Does NOT delete associated file
- Permanent action
- Cannot be undone

---

### 4. Single Question Q&A

Use these endpoints for one-off questions without conversation context.

#### POST /qa - Ask Question (Non-Streaming)

**Request Body:**
```json
{
  "fileId": "file-uuid",
  "question": "Your question"
}
```

**Response:**
```json
{
  "answer": "AI-generated answer",
  "usedChunks": [2, 5, 8]
}
```

**Differences from /conversation/chat:**
- No conversation context
- No history saved
- Stateless operation
- Cannot reference previous questions

---

#### POST /qa-stream - Ask Question (Streaming)

Same as `/qa` but with SSE streaming.

**Request Body:**
```json
{
  "fileId": "file-uuid",
  "question": "Your question"
}
```

**Response:** Same SSE format as `/conversation/chat-stream`

---

### 5. File Management

#### GET /files - List Files

Get all uploaded files.

**Response:**
```json
[
  {
    "fileId": "uuid",
    "filename": "document.pdf",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "chunkCount": 24
  }
]
```

---

#### DELETE /files/:fileId - Delete File

Delete a file and its data.

**URL Parameters:**
- `fileId` - File to delete

**Response:**
```json
{
  "message": "File deleted successfully",
  "fileId": "uuid"
}
```

**What Gets Deleted:**
- File metadata
- Text chunks
- Generated summary

**What Stays:**
- Associated conversations (delete separately)

---

## 🔧 Testing Scenarios

### Scenario 1: Complete Workflow Test

1. **Upload Document** → Save fileId
2. **Start Conversation** → Save conversationId
3. **Ask 3-4 Questions** → Test context understanding
4. **Get History** → Verify all messages saved
5. **List Conversations** → Check it appears
6. **Delete Conversation** → Cleanup

### Scenario 2: Context Awareness Test

Ask these questions in sequence to test context:

1. "What is the main topic of this document?"
2. "Can you elaborate on that?" ← Tests "that" reference
3. "What are the key findings related to it?" ← Tests "it" reference
4. "Tell me more about the second point you mentioned" ← Tests conversation memory

### Scenario 3: Streaming vs Non-Streaming

Compare both methods:
1. Use `/conversation/chat` for a question
2. Use `/conversation/chat-stream` for the same question
3. Compare response quality and timing

### Scenario 4: Single Q&A vs Conversation

Test stateless vs stateful:
1. Upload document
2. Ask question via `/qa` (no context)
3. Start conversation
4. Ask same question via `/conversation/chat` (with potential context)
5. Ask follow-up referencing first answer (only works in conversation)

### Scenario 5: Multiple Documents

1. Upload multiple documents
2. Start separate conversations for each
3. Ask questions in each conversation
4. Verify responses are document-specific
5. List all conversations

---

## 🐛 Common Issues & Solutions

### Issue: "No response from Ollama"

**Solutions:**
1. Check Ollama is running: `ollama serve`
2. Verify OLLAMA_URL in .env
3. Test Ollama directly: `curl http://localhost:11434/api/tags`

### Issue: "fileId not found"

**Solutions:**
1. Verify upload was successful
2. Check `file_id` environment variable is set
3. List all files: `GET /files`

### Issue: "MongoDB connection error"

**Solutions:**
1. Ensure MongoDB is running: `mongod`
2. Check MONGODB_URI in .env
3. Verify connection: `GET /health`

### Issue: "File upload fails"

**Solutions:**
1. Check file format (PDF, DOCX, TXT only)
2. Verify file is not corrupted
3. Try smaller file first
4. Check server logs for extraction errors

### Issue: "Streaming not working in Postman"

**Note:** Postman has limited SSE support. For streaming endpoints:
1. Use a browser with EventSource
2. Use curl with `--no-buffer`
3. Build a simple HTML test page
4. Use specialized SSE testing tools

**Curl Example:**
```bash
curl -X POST http://localhost:3000/qa-stream \
  -H "Content-Type: application/json" \
  -d '{"fileId":"xxx","question":"test"}' \
  --no-buffer
```

---

## 📊 Response Examples

### Upload Response (Success)

```json
{
  "fileId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "summary": {
    "title": "Machine Learning Fundamentals Guide",
    "summary": "This comprehensive guide introduces core machine learning concepts including supervised and unsupervised learning, neural networks, and practical applications. It emphasizes hands-on learning with code examples and best practices for model development.",
    "bullets": [
      "Machine learning enables data-driven predictions without explicit programming",
      "Supervised learning uses labeled data for classification and regression",
      "Neural networks mimic biological brain structure for complex pattern recognition",
      "Feature engineering significantly impacts model performance",
      "Cross-validation prevents overfitting and assesses generalization",
      "Model interpretability is crucial for production deployments"
    ]
  },
  "message": "Upload processed and saved to database. Use /qa or /qa-stream with fileId to ask questions."
}
```

### Conversation Answer (Success)

```json
{
  "answer": "Based on the document, the main topics covered are:\n\n1. **Machine Learning Fundamentals** - The document starts with core concepts of supervised and unsupervised learning, explaining how algorithms learn from data patterns.\n\n2. **Neural Network Architecture** - It provides detailed coverage of neural network structure, including layers, activation functions, and backpropagation.\n\n3. **Practical Implementation** - The guide includes hands-on coding examples in Python, showing how to implement common algorithms.\n\n4. **Model Evaluation** - It emphasizes the importance of proper validation techniques, cross-validation, and metrics selection.\n\nThe content is structured progressively from theory to practice, making it suitable for beginners while covering essential advanced concepts.",
  "usedChunks": [0, 1, 2, 5],
  "conversationId": "f1e2d3c4-b5a6-7890-dcba-ef0987654321"
}
```

### Error Response Examples

**400 Bad Request:**
```json
{
  "error": "fileId and question are required in body"
}
```

**404 Not Found:**
```json
{
  "error": "conversationId not found. Start a new conversation first."
}
```

**500 Server Error:**
```json
{
  "error": "No response from Ollama at http://localhost:11434/api/generate — is the server running? (ECONNREFUSED)"
}
```

---

## 🔐 Security Notes

**Current State:**
- No authentication required
- Open CORS (allows all origins)
- No rate limiting

**Production Recommendations:**
1. Add JWT/API key authentication
2. Configure CORS for specific domains
3. Implement rate limiting
4. Add request size limits
5. Validate and sanitize file uploads
6. Add user management and file ownership

---

## 📈 Performance Tips

### Optimizing Upload
- Chunk size affects processing time (default: 1800 chars)
- Summarization uses first 6 chunks for speed
- Large files take longer to process

### Optimizing Q&A
- Use streaming for better UX on long responses
- Conversation context limited to last 6 messages for performance
- Chunk selection uses simple keyword scoring (can be improved)

### Database Optimization
- fileId and conversationId are indexed
- Consider adding text search indexes for better chunk matching
- Regular cleanup of old conversations

---

## 🚦 Rate Limiting Recommendations

If implementing rate limiting, suggested limits:

| Endpoint | Limit | Window |
|----------|-------|--------|
| /upload | 10 requests | 1 hour |
| /conversation/chat | 60 requests | 1 minute |
| /qa | 100 requests | 1 minute |
| /files | 100 requests | 1 minute |

---

## 📝 Changelog

### Version 1.0.0
- Initial API release
- Document upload and processing
- Conversational Q&A with context
- Single question Q&A
- File management
- Streaming support (SSE)
- MongoDB persistence

---

## 🤝 Support

For issues or questions:
1. Check server logs
2. Verify prerequisites (MongoDB, Ollama)
3. Test with curl/Postman
4. Review error responses
5. Check MongoDB data directly

---

## 📚 Additional Resources

- [Ollama Documentation](https://ollama.ai/docs)
- [MongoDB Documentation](https://docs.mongodb.com)
- [Express.js Guide](https://expressjs.com)
- [Server-Sent Events (SSE)](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)
- [Postman Learning Center](https://learning.postman.com)

---

**Happy Testing! 🎉**
