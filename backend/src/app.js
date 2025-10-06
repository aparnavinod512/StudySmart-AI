import express from 'express';
import mongoose from 'mongoose';
import { corsMiddleware } from './middleware/cors.js';
import authRouter from './routes/auth.js';
import uploadRouter from './routes/upload.js';
import conversationRouter from './routes/conversation.js';
import qaRouter from './routes/qa.js';
import filesRouter from './routes/files.js';
import generalChatRouter from './routes/generalChat.js';
import notesRouter from './routes/notes.js';
import bookmarksRouter from './routes/bookmarks.js';

const app = express();

// Middleware
app.use(express.json());
app.use(corsMiddleware);

// Public routes (no authentication required)
app.use('/auth', authRouter);

// Protected routes (authentication required)
app.use('/upload', uploadRouter);
app.use('/conversation', conversationRouter);
app.use('/conversations', conversationRouter);
app.use('/general-chat', generalChatRouter);
app.use('/general-chats', generalChatRouter);
app.use('/qa', qaRouter);
app.use('/qa-stream', (req, res, next) => {
  req.url = '/stream';
  qaRouter(req, res, next);
});
app.use('/files', filesRouter);
app.use('/notes', notesRouter);
app.use('/bookmarks', bookmarksRouter);

/**
 * GET /health
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

/**
 * GET /
 * API information
 */
app.get('/', (req, res) => {
  res.json({
    name: 'Document Q&A Chatbot API',
    version: '1.0.0',
    authentication: 'JWT Bearer token required for protected endpoints',
    endpoints: {
      auth: {
        register: 'POST /auth/register',
        login: 'POST /auth/login',
        profile: 'GET /auth/me (protected)',
        updateProfile: 'PUT /auth/profile (protected)',
        changePassword: 'PUT /auth/password (protected)',
        listUsers: 'GET /auth/users (admin only)',
        updateRole: 'PUT /auth/users/:userId/role (admin only)',
        deactivateUser: 'DELETE /auth/users/:userId (admin only)'
      },
      upload: {
        single: 'POST /upload (protected)',
        bulk: 'POST /upload/bulk (protected, max 10 files)'
      },
      conversational: {
        start: 'POST /conversation/start (protected)',
        chat: 'POST /conversation/chat (protected)',
        chatStream: 'POST /conversation/chat-stream (protected)',
        history: 'GET /conversation/:conversationId (protected)',
        list: 'GET /conversations (protected)',
        delete: 'DELETE /conversation/:conversationId (protected)'
      },
      generalChat: {
        start: 'POST /general-chat/start (protected)',
        message: 'POST /general-chat/message (protected)',
        messageStream: 'POST /general-chat/message-stream (protected)',
        history: 'GET /general-chat/:chatId (protected)',
        list: 'GET /general-chats (protected)',
        delete: 'DELETE /general-chat/:chatId (protected)'
      },
      singleQuestion: {
        qa: 'POST /qa (protected)',
        qaStream: 'POST /qa-stream (protected)'
      },
      files: {
        list: 'GET /files (protected)',
        delete: 'DELETE /files/:fileId (protected)'
      },
      health: 'GET /health'
    }
  });
});

export default app;
