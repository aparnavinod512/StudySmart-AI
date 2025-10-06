import { Router } from 'express';
import { FileDocument } from '../models/FileDocument.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

/**
 * GET /files
 * Returns list of all uploaded files
 */
router.get('/', authenticate, async (req, res) => {
  try {
    // Users can only see their own files, admins can see all
    const query = req.user.role === 'admin' ? {} : { userId: req.user.userId };

    const files = await FileDocument.find(query, 'fileId filename createdAt chunks userId uploadedBy').lean();
    const list = files.map(f => ({
      fileId: f.fileId,
      filename: f.filename,
      createdAt: f.createdAt,
      chunkCount: f.chunks.length,
      uploadedBy: f.uploadedBy
    }));
    res.json(list);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

/**
 * DELETE /files/:fileId
 * Delete a specific file
 */
router.delete('/:fileId', authenticate, async (req, res) => {
  try {
    const { fileId } = req.params;
    const file = await FileDocument.findOne({ fileId });

    if (!file) {
      return res.status(404).json({ error: 'fileId not found in database' });
    }

    // Check if user owns the file
    if (file.userId !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You do not have access to this file'
      });
    }

    const result = await FileDocument.deleteOne({ fileId });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'fileId not found in database' });
    }

    res.json({ message: 'File deleted successfully', fileId });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

export default router;
