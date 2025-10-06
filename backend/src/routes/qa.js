import { Router } from 'express';
import axios from 'axios';
import { FileDocument } from '../models/FileDocument.js';
import { scoreChunkByQuery } from '../services/textProcessor.js';
import { callOllama, OLLAMA_URL, OLLAMA_MODEL } from '../services/ollamaService.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

/**
 * POST /qa
 * JSON body: { fileId, question }
 * Single question non-streaming (no conversation context)
 */
router.post('/', authenticate, async (req, res) => {
  try {
    const { fileId, question } = req.body;
    if (!fileId || !question) return res.status(400).json({ error: 'fileId and question are required in body' });

    const entry = await FileDocument.findOne({ fileId });
    if (!entry) return res.status(404).json({ error: 'fileId not found in database' });

    // Check if user owns the file
    if (entry.userId !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You do not have access to this file'
      });
    }

    const scored = entry.chunks.map(c => ({ id: c.id, text: c.text, score: scoreChunkByQuery(c.text, question) }));
    scored.sort((a, b) => b.score - a.score);
    let selected = scored.filter(s => s.score > 0).slice(0, 4);
    if (selected.length === 0) selected = scored.slice(0, 3);

    const contextText = selected.map(s => `--- chunk ${s.id} ---\n${s.text}`).join('\n\n');

    const prompt = `
You are a helpful assistant with access to parts of a document. Use the provided chunks to answer the user's question. If the answer is not contained in the chunks, be honest and say you don't know or that the information wasn't provided.

Document summary (if available):
${typeof entry.summary === 'string' ? entry.summary : (entry.summary && entry.summary.summary) ? entry.summary.summary : JSON.stringify(entry.summary)}

Context chunks:
${contextText}

Question:
${question}

Instructions:
- Provide a concise answer in 1-3 paragraphs.
- If relevant, include which chunk(s) you used (by chunk id).
- If you cannot answer, say you can't find the info in the provided context.
`;

    const answerRaw = await callOllama(prompt, 0.1, 512);

    return res.json({
      answer: answerRaw,
      usedChunks: selected.map(s => s.id)
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

/**
 * POST /qa-stream
 * JSON body: { fileId, question }
 * Single question streaming (no conversation context)
 */
router.post('/stream', authenticate, async (req, res) => {
  try {
    const { fileId, question } = req.body;
    if (!fileId || !question) return res.status(400).json({ error: 'fileId and question are required in body' });

    const entry = await FileDocument.findOne({ fileId });
    if (!entry) return res.status(404).json({ error: 'fileId not found in database' });

    // Check if user owns the file
    if (entry.userId !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You do not have access to this file'
      });
    }

    const scored = entry.chunks.map(c => ({ id: c.id, text: c.text, score: scoreChunkByQuery(c.text, question) }));
    scored.sort((a, b) => b.score - a.score);
    let selected = scored.filter(s => s.score > 0).slice(0, 4);
    if (selected.length === 0) selected = scored.slice(0, 3);

    const contextText = selected.map(s => `--- chunk ${s.id} ---\n${s.text}`).join('\n\n');

    const prompt = `
You are a helpful assistant with access to parts of a document. Use the provided chunks to answer the user's question. If the answer is not contained in the chunks, be honest and say you don't know or that the information wasn't provided.

Document summary (if available):
${typeof entry.summary === 'string' ? entry.summary : (entry.summary && entry.summary.summary) ? entry.summary.summary : JSON.stringify(entry.summary)}

Context chunks:
${contextText}

Question:
${question}

Instructions:
- Provide a concise answer in 1-3 paragraphs.
- If relevant, include which chunk(s) you used (by chunk id).
- If you cannot answer, say you can't find the info in the provided context.
`;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    res.write(`data: ${JSON.stringify({ type: 'start', usedChunks: selected.map(s => s.id) })}\n\n`);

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
            res.write(`data: ${JSON.stringify({ type: 'done', fullText })}\n\n`);
            res.end();
          }
        } catch (e) {
          console.error('Error parsing Ollama stream:', e);
        }
      }
    });

    ollamaResponse.data.on('error', (err) => {
      console.error('Stream error:', err);
      res.write(`data: ${JSON.stringify({ type: 'error', message: err.message })}\n\n`);
      res.end();
    });

    ollamaResponse.data.on('end', () => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ type: 'done', fullText })}\n\n`);
        res.end();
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

export default router;
