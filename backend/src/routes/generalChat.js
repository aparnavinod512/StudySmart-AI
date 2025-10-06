import { Router } from 'express';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { GeneralChat } from '../models/GeneralChat.js';
import { callOllama, OLLAMA_URL, OLLAMA_MODEL } from '../services/ollamaService.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

/**
 * POST /general-chat/start
 * JSON body: { title? }
 * Creates a new general chat session (no file required)
 */
router.post('/start', authenticate, async (req, res) => {
  try {
    const { title } = req.body;

    const chatId = uuidv4();
    const chat = new GeneralChat({
      chatId,
      userId: req.user.userId,
      title: title || 'New Chat',
      messages: []
    });
    await chat.save();

    return res.json({
      chatId,
      title: chat.title,
      message: 'General chat started. Use this chatId to send messages.'
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

/**
 * POST /general-chat/message
 * JSON body: { chatId, message }
 * Send a message in general chat (non-streaming)
 */
router.post('/message', authenticate, async (req, res) => {
  try {
    const { chatId, message } = req.body;
    if (!chatId || !message) {
      return res.status(400).json({ error: 'chatId and message are required' });
    }

    const chat = await GeneralChat.findOne({ chatId });
    if (!chat) {
      return res.status(404).json({ error: 'chatId not found. Start a new chat first.' });
    }

    // Check if user owns the chat
    if (chat.userId !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You do not have access to this chat'
      });
    }

    // Build conversation history for context (last 10 messages)
    const conversationHistory = chat.messages
      .slice(-10)
      .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
      .join('\n\n');

    const prompt = `You are a helpful AI assistant. Answer the user's question based on the conversation history.

${conversationHistory ? `Previous conversation:\n${conversationHistory}\n\n` : ''}Current question:
${message}

Provide a helpful, concise answer.`;

    const answerRaw = await callOllama(prompt, 0.7, 1024);

    // Auto-generate title from first message if still default
    if (chat.title === 'New Chat' && chat.messages.length === 0) {
      chat.title = message.substring(0, 50) + (message.length > 50 ? '...' : '');
    }

    // Save to chat history
    chat.messages.push(
      { role: 'user', content: message },
      { role: 'assistant', content: answerRaw }
    );
    chat.updatedAt = new Date();
    await chat.save();

    return res.json({
      answer: answerRaw,
      chatId: chat.chatId,
      title: chat.title
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

/**
 * POST /general-chat/message-stream
 * JSON body: { chatId, message }
 * Send a message with streaming response (SSE)
 */
router.post('/message-stream', authenticate, async (req, res) => {
  try {
    const { chatId, message } = req.body;
    if (!chatId || !message) {
      return res.status(400).json({ error: 'chatId and message are required' });
    }

    const chat = await GeneralChat.findOne({ chatId });
    if (!chat) {
      return res.status(404).json({ error: 'chatId not found. Start a new chat first.' });
    }

    // Check if user owns the chat
    if (chat.userId !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You do not have access to this chat'
      });
    }

    // Build conversation history for context (last 10 messages)
    const conversationHistory = chat.messages
      .slice(-10)
      .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
      .join('\n\n');

    const prompt = `You are a helpful AI assistant. Answer the user's question based on the conversation history.

${conversationHistory ? `Previous conversation:\n${conversationHistory}\n\n` : ''}Current question:
${message}

Provide a helpful, concise answer.`;

    // Set headers for SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    res.write(`data: ${JSON.stringify({ type: 'start', chatId: chat.chatId })}\n\n`);

    const ollamaResponse = await axios.post(`${OLLAMA_URL}/api/generate`, {
      model: OLLAMA_MODEL,
      prompt,
      temperature: 0.7,
      stream: true
    }, {
      responseType: 'stream',
      timeout: 120000
    });

    let fullText = '';
    let chatSaved = false;

    const saveChat = async () => {
      if (!chatSaved && fullText) {
        chatSaved = true;

        // Auto-generate title from first message if still default
        if (chat.title === 'New Chat' && chat.messages.length === 0) {
          chat.title = message.substring(0, 50) + (message.length > 50 ? '...' : '');
        }

        chat.messages.push(
          { role: 'user', content: message },
          { role: 'assistant', content: fullText }
        );
        chat.updatedAt = new Date();
        try {
          await chat.save();
          console.log(`General chat saved: ${chatId}, response length: ${fullText.length}`);
        } catch (err) {
          console.error('Error saving general chat:', err);
        }
      }
    };

    ollamaResponse.data.on('data', (chunk) => {
      const lines = chunk.toString().split('\n').filter(line => line.trim());

      for (const line of lines) {
        try {
          const parsed = JSON.parse(line);

          if (parsed.response) {
            fullText += parsed.response;
            res.write(`data: ${JSON.stringify({ type: 'token', content: parsed.response })}\n\n`);
          }

          if (parsed.done) {
            saveChat().then(() => {
              res.write(`data: ${JSON.stringify({ type: 'done', fullText, title: chat.title })}\n\n`);
              res.end();
            });
          }
        } catch (e) {
          console.error('Error parsing Ollama stream:', e);
        }
      }
    });

    ollamaResponse.data.on('error', (err) => {
      console.error('Stream error:', err);
      saveChat().then(() => {
        res.write(`data: ${JSON.stringify({ type: 'error', message: err.message })}\n\n`);
        res.end();
      });
    });

    ollamaResponse.data.on('end', () => {
      if (!res.writableEnded) {
        saveChat().then(() => {
          res.write(`data: ${JSON.stringify({ type: 'done', fullText, title: chat.title })}\n\n`);
          res.end();
        });
      }
    });

    req.on('close', () => {
      ollamaResponse.data.destroy();
    });

  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      return res.status(500).json({ error: err.message || String(err) });
    }
  }
});

/**
 * GET /general-chat/:chatId
 * Get chat history
 */
router.get('/:chatId', authenticate, async (req, res) => {
  try {
    const { chatId } = req.params;
    const chat = await GeneralChat.findOne({ chatId }).lean();

    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    // Check if user owns the chat
    if (chat.userId !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You do not have access to this chat'
      });
    }

    res.json({
      chatId: chat.chatId,
      title: chat.title,
      messages: chat.messages,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

/**
 * DELETE /general-chat/:chatId
 * Delete a chat
 */
router.delete('/:chatId', authenticate, async (req, res) => {
  try {
    const { chatId } = req.params;
    const chat = await GeneralChat.findOne({ chatId });

    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    // Check if user owns the chat
    if (chat.userId !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You do not have access to this chat'
      });
    }

    const result = await GeneralChat.deleteOne({ chatId });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    res.json({ message: 'Chat deleted successfully', chatId });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

/**
 * GET /general-chats
 * List all general chats for the authenticated user
 */
router.get('/', authenticate, async (req, res) => {
  try {
    // Users can only see their own chats, admins can see all
    const query = req.user.role === 'admin' ? {} : { userId: req.user.userId };

    const chats = await GeneralChat.find(query)
      .select('chatId title createdAt updatedAt messages')
      .sort({ updatedAt: -1 })
      .lean();

    const list = chats.map(chat => ({
      chatId: chat.chatId,
      title: chat.title,
      messageCount: chat.messages.length,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
      lastMessage: chat.messages.length > 0
        ? chat.messages[chat.messages.length - 1].content.substring(0, 100) + '...'
        : ''
    }));

    res.json(list);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

export default router;
