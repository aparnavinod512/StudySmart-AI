import { Router } from 'express';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { FileDocument } from '../models/FileDocument.js';
import { Conversation } from '../models/Conversation.js';
import { scoreChunkByQuery } from '../services/textProcessor.js';
import { callOllama, OLLAMA_URL, OLLAMA_MODEL } from '../services/ollamaService.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

/**
 * POST /conversation/start
 * JSON body: { fileIds: ["id1", "id2"] } or { fileId: "id1" } for backward compatibility
 * Creates a new conversation session with one or multiple files
 */
router.post('/start', authenticate, async (req, res) => {
  try {
    let { fileIds, fileId } = req.body;

    // Backward compatibility: convert single fileId to array
    if (!fileIds && fileId) {
      fileIds = [fileId];
    }

    if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
      return res.status(400).json({
        error: 'fileIds array is required',
        message: 'Provide fileIds as array: {"fileIds": ["id1", "id2"]}'
      });
    }

    // Validate all files exist and user has access
    const files = await FileDocument.find({ fileId: { $in: fileIds } });

    if (files.length !== fileIds.length) {
      const foundIds = files.map(f => f.fileId);
      const missingIds = fileIds.filter(id => !foundIds.includes(id));
      return res.status(404).json({
        error: 'Some file IDs not found',
        missing: missingIds
      });
    }

    // Check access for all files
    const forbiddenFiles = files.filter(f =>
      f.userId !== req.user.userId && req.user.role !== 'admin'
    );

    if (forbiddenFiles.length > 0) {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You do not have access to some of these files',
        forbidden: forbiddenFiles.map(f => ({ fileId: f.fileId, filename: f.filename }))
      });
    }

    const conversationId = uuidv4();
    const conversation = new Conversation({
      conversationId,
      userId: req.user.userId,
      fileIds,
      messages: []
    });
    await conversation.save();

    return res.json({
      conversationId,
      fileIds,
      files: files.map(f => ({ fileId: f.fileId, filename: f.filename })),
      message: `Conversation started with ${files.length} file(s). Use this conversationId for follow-up questions.`
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

/**
 * POST /conversation/chat
 * JSON body: { conversationId, question }
 * Non-streaming version with conversation context (supports multiple files)
 */
router.post('/chat', authenticate, async (req, res) => {
  try {
    const { conversationId, question } = req.body;
    if (!conversationId || !question) {
      return res.status(400).json({ error: 'conversationId and question are required' });
    }

    const conversation = await Conversation.findOne({ conversationId });
    if (!conversation) {
      return res.status(404).json({ error: 'conversationId not found. Start a new conversation first.' });
    }

    // Check if user owns the conversation
    if (conversation.userId !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You do not have access to this conversation'
      });
    }

    // Retrieve all files for this conversation
    const files = await FileDocument.find({ fileId: { $in: conversation.fileIds } });
    if (files.length === 0) {
      return res.status(404).json({ error: 'Associated files not found in database' });
    }

    // Collect and score chunks from all files
    let allChunks = [];
    files.forEach(file => {
      file.chunks.forEach(chunk => {
        allChunks.push({
          fileId: file.fileId,
          filename: file.filename,
          chunkId: chunk.id,
          text: chunk.text,
          score: scoreChunkByQuery(chunk.text, question)
        });
      });
    });

    // Sort by score and select top chunks
    allChunks.sort((a, b) => b.score - a.score);
    let selected = allChunks.filter(c => c.score > 0).slice(0, 6);
    if (selected.length === 0) selected = allChunks.slice(0, 4);

    const contextText = selected.map(s =>
      `--- ${s.filename} (chunk ${s.chunkId}) ---\n${s.text}`
    ).join('\n\n');

    // Build document summaries
    const summaries = files.map(f => {
      const summary = typeof f.summary === 'string'
        ? f.summary
        : (f.summary && f.summary.summary)
          ? f.summary.summary
          : JSON.stringify(f.summary);
      return `${f.filename}: ${summary}`;
    }).join('\n');

    // Build conversation history for context
    const conversationHistory = conversation.messages
      .slice(-6)
      .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
      .join('\n\n');

    const prompt = `
You are a helpful assistant with access to parts of ${files.length} document(s). Use the provided chunks to answer the user's question. Consider the conversation history for context.

Document summaries:
${summaries}

Context chunks from documents:
${contextText}

${conversationHistory ? `Previous conversation:\n${conversationHistory}\n` : ''}
Current question:
${question}

Instructions:
- Provide a concise answer based on the document chunks.
- When referencing information, mention which document it comes from.
- Use the conversation history to understand context and references (like "it", "that", "the previous point").
- If the question refers to something from earlier in the conversation, acknowledge that context.
- If you cannot answer from the provided chunks, say so honestly.
`;

    const answerRaw = await callOllama(prompt, 0.1, 512);

    // Save to conversation history
    conversation.messages.push(
      { role: 'user', content: question, usedChunks: [] },
      {
        role: 'assistant',
        content: answerRaw,
        usedChunks: selected.map(s => ({ fileId: s.fileId, chunkId: s.chunkId }))
      }
    );
    conversation.updatedAt = new Date();
    await conversation.save();

    return res.json({
      answer: answerRaw,
      usedChunks: selected.map(s => ({
        fileId: s.fileId,
        filename: s.filename,
        chunkId: s.chunkId
      })),
      conversationId: conversation.conversationId
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

/**
 * POST /conversation/chat-stream
 * JSON body: { conversationId, question }
 * Streams response with conversation context (supports multiple files)
 */
router.post('/chat-stream', authenticate, async (req, res) => {
  try {
    const { conversationId, question } = req.body;
    if (!conversationId || !question) {
      return res.status(400).json({ error: 'conversationId and question are required' });
    }

    const conversation = await Conversation.findOne({ conversationId });
    if (!conversation) {
      return res.status(404).json({ error: 'conversationId not found. Start a new conversation first.' });
    }

    // Check if user owns the conversation
    if (conversation.userId !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You do not have access to this conversation'
      });
    }

    // Retrieve all files for this conversation
    const files = await FileDocument.find({ fileId: { $in: conversation.fileIds } });
    if (files.length === 0) {
      return res.status(404).json({ error: 'Associated files not found in database' });
    }

    // Collect and score chunks from all files
    let allChunks = [];
    files.forEach(file => {
      file.chunks.forEach(chunk => {
        allChunks.push({
          fileId: file.fileId,
          filename: file.filename,
          chunkId: chunk.id,
          text: chunk.text,
          score: scoreChunkByQuery(chunk.text, question)
        });
      });
    });

    // Sort by score and select top chunks
    allChunks.sort((a, b) => b.score - a.score);
    let selected = allChunks.filter(c => c.score > 0).slice(0, 6);
    if (selected.length === 0) selected = allChunks.slice(0, 4);

    const contextText = selected.map(s =>
      `--- ${s.filename} (chunk ${s.chunkId}) ---\n${s.text}`
    ).join('\n\n');

    // Build document summaries
    const summaries = files.map(f => {
      const summary = typeof f.summary === 'string'
        ? f.summary
        : (f.summary && f.summary.summary)
          ? f.summary.summary
          : JSON.stringify(f.summary);
      return `${f.filename}: ${summary}`;
    }).join('\n');

    const conversationHistory = conversation.messages
      .slice(-6)
      .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
      .join('\n\n');

    const prompt = `
You are a helpful assistant with access to parts of ${files.length} document(s). Use the provided chunks to answer the user's question. Consider the conversation history for context.

Document summaries:
${summaries}

Context chunks from documents:
${contextText}

${conversationHistory ? `Previous conversation:\n${conversationHistory}\n` : ''}
Current question:
${question}

Instructions:
- Provide a concise answer based on the document chunks.
- When referencing information, mention which document it comes from.
- Use the conversation history to understand context and references (like "it", "that", "the previous point").
- If the question refers to something from earlier in the conversation, acknowledge that context.
- If you cannot answer from the provided chunks, say so honestly.
`;

    // Set headers for SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    res.write(`data: ${JSON.stringify({
      type: 'start',
      usedChunks: selected.map(s => ({
        fileId: s.fileId,
        filename: s.filename,
        chunkId: s.chunkId
      }))
    })}\n\n`);

    const ollamaResponse = await axios.post(`${OLLAMA_URL}/api/generate`, {
      model: OLLAMA_MODEL,
      prompt,
      temperature: 0.1,
      stream: true
    }, {
      responseType: 'stream',
      timeout: 120000
    });

    let fullText = '';
    let conversationSaved = false;

    const saveConversation = async () => {
      if (!conversationSaved && fullText) {
        conversationSaved = true;
        conversation.messages.push(
          { role: 'user', content: question, usedChunks: [] },
          {
            role: 'assistant',
            content: fullText,
            usedChunks: selected.map(s => ({ fileId: s.fileId, chunkId: s.chunkId }))
          }
        );
        conversation.updatedAt = new Date();
        try {
          await conversation.save();
          console.log(`Conversation saved: ${conversationId}, response length: ${fullText.length}`);
        } catch (err) {
          console.error('Error saving conversation:', err);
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
            saveConversation().then(() => {
              res.write(`data: ${JSON.stringify({ type: 'done', fullText })}\n\n`);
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
      saveConversation().then(() => {
        res.write(`data: ${JSON.stringify({ type: 'error', message: err.message })}\n\n`);
        res.end();
      });
    });

    ollamaResponse.data.on('end', () => {
      if (!res.writableEnded) {
        saveConversation().then(() => {
          res.write(`data: ${JSON.stringify({ type: 'done', fullText })}\n\n`);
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
 * GET /conversation/:conversationId
 * Get conversation history
 */
router.get('/:conversationId', authenticate, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const conversation = await Conversation.findOne({ conversationId }).lean();

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    // Check if user owns the conversation
    if (conversation.userId !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You do not have access to this conversation'
      });
    }

    const files = await FileDocument.find(
      { fileId: { $in: conversation.fileIds } },
      'fileId filename'
    ).lean();

    res.json({
      conversationId: conversation.conversationId,
      fileIds: conversation.fileIds,
      files: files.map(f => ({ fileId: f.fileId, filename: f.filename })),
      messages: conversation.messages,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

/**
 * DELETE /conversation/:conversationId
 * Delete a conversation
 */
router.delete('/:conversationId', authenticate, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const conversation = await Conversation.findOne({ conversationId });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    // Check if user owns the conversation
    if (conversation.userId !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You do not have access to this conversation'
      });
    }

    const result = await Conversation.deleteOne({ conversationId });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    res.json({ message: 'Conversation deleted successfully', conversationId });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

/**
 * GET /conversations
 * List all conversations (optionally filter by fileId)
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const { fileId } = req.query;

    // Users can only see their own conversations, admins can see all
    const query = req.user.role === 'admin'
      ? (fileId ? { fileIds: fileId } : {})
      : (fileId ? { fileIds: fileId, userId: req.user.userId } : { userId: req.user.userId });

    const conversations = await Conversation.find(query)
      .select('conversationId fileIds createdAt updatedAt messages')
      .lean();

    const list = await Promise.all(conversations.map(async (conv) => {
      const files = await FileDocument.find(
        { fileId: { $in: conv.fileIds } },
        'fileId filename'
      ).lean();

      return {
        conversationId: conv.conversationId,
        fileIds: conv.fileIds,
        files: files.map(f => ({ fileId: f.fileId, filename: f.filename })),
        messageCount: conv.messages.length,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
        lastMessage: conv.messages.length > 0
          ? conv.messages[conv.messages.length - 1].content.substring(0, 100) + '...'
          : ''
      };
    }));

    res.json(list);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

export default router;
