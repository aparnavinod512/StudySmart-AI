import { Router } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { FileDocument } from '../models/FileDocument.js';
import { extractTextFromFile } from '../services/fileExtractor.js';
import { splitTextIntoChunks } from '../services/textProcessor.js';
import { callOllama } from '../services/ollamaService.js';
import { authenticate } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const upload = multer({ dest: path.join(__dirname, '../../uploads') });
const router = Router();

/**
 * Helper function to process a single file
 * @param {Object} file - Multer file object
 * @param {Object} user - Authenticated user object
 * @returns {Promise<Object>} - Processing result
 */
async function processFile(file, user) {
  const filepath = file.path;
  const originalname = file.originalname || 'uploaded';
  const mimetype = file.mimetype;

  try {
    // Extract text from file
    const text = await extractTextFromFile(filepath, mimetype, originalname);

    // Cleanup file from disk
    try { fs.unlinkSync(filepath); } catch (e) { /* ignore */ }

    if (!text || text.trim().length === 0) {
      throw new Error('Could not extract text from file or file is empty');
    }

    const chunks = splitTextIntoChunks(text, 1800);
    const fileId = uuidv4();

    // Prepare summarization prompt
    const sampleForSummary = chunks.slice(0, 6).map((c, i) => `--- CHUNK ${i} ---\n${c.text}`).join('\n\n');
    const summarizePrompt = `
You are an assistant that produces concise, accurate summaries of documents.

Here are several chunks from a document:
${sampleForSummary}

Task:
1) Provide a short (3-6 sentence) summary of the entire document's main ideas.
2) Provide 6 short bullet points of the most important facts / findings / claims.
3) Provide a suggested 1-line title for the document.

Respond in JSON with keys: "title", "summary", "bullets".
Be concise and avoid filler.
`;

    let summaryRaw;
    try {
      summaryRaw = await callOllama(summarizePrompt, 0.2, 400);
    } catch (err) {
      console.error('Ollama summarization error:', err.message);
      // Save with error summary
      const fileDoc = new FileDocument({
        fileId,
        userId: user.userId,
        filename: originalname,
        text,
        chunks,
        summary: { error: 'Summarization failed', raw: String(err.message) },
        uploadedBy: {
          email: user.email,
          name: user.name,
          role: user.role
        }
      });
      await fileDoc.save();
      throw new Error(`Summarization failed: ${err.message}`);
    }

    // Try parse JSON; if not parseable, store raw
    let summaryStored = summaryRaw;
    try {
      summaryStored = JSON.parse(summaryRaw);
    } catch (err) {
      summaryStored = { raw: summaryRaw };
    }

    // Save to MongoDB
    const fileDoc = new FileDocument({
      fileId,
      userId: user.userId,
      filename: originalname,
      text,
      chunks,
      summary: summaryStored,
      uploadedBy: {
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
    await fileDoc.save();

    return {
      fileId,
      filename: originalname,
      summary: summaryStored,
      chunkCount: chunks.length,
      status: 'success'
    };

  } catch (error) {
    // Cleanup file on error
    try { fs.unlinkSync(filepath); } catch (e) { /* ignore */ }

    return {
      fileId: null,
      filename: originalname,
      error: error.message || String(error),
      status: 'failed'
    };
  }
}

/**
 * POST /upload
 * form-data: file (pdf/docx)
 * Requires authentication
 */
router.post('/', authenticate, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded (field name: file)' });

    const result = await processFile(req.file, req.user);

    if (result.status === 'failed') {
      return res.status(500).json({
        error: 'Upload failed',
        detail: result.error
      });
    }

    return res.json({
      fileId: result.fileId,
      summary: result.summary,
      chunkCount: result.chunkCount,
      message: 'Upload processed and saved to database. Use /qa or /qa-stream with fileId to ask questions.'
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

/**
 * POST /upload/bulk
 * form-data: files[] (array of pdf/docx files)
 * Requires authentication
 * Max 10 files per request
 */
router.post('/bulk', authenticate, upload.array('files', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded (field name: files)' });
    }

    console.log(`Processing ${req.files.length} files for user: ${req.user.email}`);

    // Process all files in parallel
    const results = await Promise.allSettled(
      req.files.map(file => processFile(file, req.user))
    );

    // Extract values from settled promises
    const files = results.map(result => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        return {
          fileId: null,
          filename: 'unknown',
          error: result.reason?.message || String(result.reason),
          status: 'failed'
        };
      }
    });

    const successCount = files.filter(f => f.status === 'success').length;
    const failedCount = files.filter(f => f.status === 'failed').length;

    console.log(`Bulk upload complete: ${successCount} success, ${failedCount} failed`);

    return res.json({
      message: `Uploaded ${successCount}/${files.length} files successfully`,
      files,
      successCount,
      failedCount,
      total: files.length
    });

  } catch (err) {
    console.error('Bulk upload error:', err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

export default router;
