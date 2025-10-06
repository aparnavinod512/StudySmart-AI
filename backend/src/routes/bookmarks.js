import express from 'express';
import Bookmark from '../models/Bookmark.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Apply authentication to all routes
router.use(authenticate);

// Create a new bookmark
router.post('/', async (req, res) => {
  try {
    const { type, fileId, filename, conversationId, chatId, chatTitle, notes, tags, color } = req.body;

    if (!type) {
      return res.status(400).json({ message: 'Type is required' });
    }

    // Check if bookmark already exists
    const query = { userId: req.user.userId, type };
    if (fileId) query.fileId = fileId;
    if (conversationId) query.conversationId = conversationId;
    if (chatId) query.chatId = chatId;

    const existingBookmark = await Bookmark.findOne(query);
    if (existingBookmark) {
      return res.status(400).json({ message: 'Bookmark already exists' });
    }

    const bookmark = new Bookmark({
      userId: req.user.userId,
      type,
      fileId,
      filename,
      conversationId,
      chatId,
      chatTitle,
      notes: notes || '',
      tags: tags || [],
      color: color || 'blue',
    });

    await bookmark.save();

    res.status(201).json({
      message: 'Bookmark created successfully',
      bookmark,
    });
  } catch (error) {
    console.error('Error creating bookmark:', error);
    res.status(500).json({ message: 'Failed to create bookmark', error: error.message });
  }
});

// Get all bookmarks for the current user
router.get('/', async (req, res) => {
  try {
    const { search, type, tags, color, sortBy } = req.query;

    // Build query
    let query = { userId: req.user.userId };

    // Type filter
    if (type) {
      query.type = type;
    }

    // Search filter
    if (search) {
      query.$text = { $search: search };
    }

    // Tags filter
    if (tags) {
      const tagArray = tags.split(',');
      query.tags = { $in: tagArray };
    }

    // Color filter
    if (color) {
      query.color = color;
    }

    // Sorting
    let sortOptions = {};
    if (sortBy === 'oldest') {
      sortOptions = { createdAt: 1 };
    } else {
      sortOptions = { createdAt: -1 }; // Default: most recent first
    }

    const bookmarks = await Bookmark.find(query).sort(sortOptions);

    res.json({
      bookmarks,
      count: bookmarks.length,
    });
  } catch (error) {
    console.error('Error fetching bookmarks:', error);
    res.status(500).json({ message: 'Failed to fetch bookmarks', error: error.message });
  }
});

// Get a specific bookmark by ID
router.get('/:id', async (req, res) => {
  try {
    const bookmark = await Bookmark.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!bookmark) {
      return res.status(404).json({ message: 'Bookmark not found' });
    }

    res.json({ bookmark });
  } catch (error) {
    console.error('Error fetching bookmark:', error);
    res.status(500).json({ message: 'Failed to fetch bookmark', error: error.message });
  }
});

// Update a bookmark
router.put('/:id', async (req, res) => {
  try {
    const { notes, tags, color } = req.body;

    const bookmark = await Bookmark.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!bookmark) {
      return res.status(404).json({ message: 'Bookmark not found' });
    }

    // Update fields if provided
    if (notes !== undefined) bookmark.notes = notes;
    if (tags !== undefined) bookmark.tags = tags;
    if (color !== undefined) bookmark.color = color;

    await bookmark.save();

    res.json({
      message: 'Bookmark updated successfully',
      bookmark,
    });
  } catch (error) {
    console.error('Error updating bookmark:', error);
    res.status(500).json({ message: 'Failed to update bookmark', error: error.message });
  }
});

// Delete a bookmark
router.delete('/:id', async (req, res) => {
  try {
    const bookmark = await Bookmark.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!bookmark) {
      return res.status(404).json({ message: 'Bookmark not found' });
    }

    res.json({ message: 'Bookmark deleted successfully' });
  } catch (error) {
    console.error('Error deleting bookmark:', error);
    res.status(500).json({ message: 'Failed to delete bookmark', error: error.message });
  }
});

// Check if a resource is bookmarked
router.post('/check', async (req, res) => {
  try {
    const { type, fileId, conversationId, chatId } = req.body;

    const query = { userId: req.user.userId, type };
    if (fileId) query.fileId = fileId;
    if (conversationId) query.conversationId = conversationId;
    if (chatId) query.chatId = chatId;

    const bookmark = await Bookmark.findOne(query);

    res.json({
      isBookmarked: !!bookmark,
      bookmark: bookmark || null,
    });
  } catch (error) {
    console.error('Error checking bookmark:', error);
    res.status(500).json({ message: 'Failed to check bookmark', error: error.message });
  }
});

export default router;
