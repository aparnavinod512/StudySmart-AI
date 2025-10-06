import express from 'express';
import Note from '../models/Note.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Create a new note
router.post('/', async (req, res) => {
  try {
    const { title, content, plainText, tags, color, linkedFiles, linkedConversations, isPinned } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const note = new Note({
      userId: req.user.userId,
      title,
      content,
      plainText: plainText || content.replace(/<[^>]*>/g, ''), // Strip HTML if not provided
      tags: tags || [],
      color: color || 'purple',
      linkedFiles: linkedFiles || [],
      linkedConversations: linkedConversations || [],
      isPinned: isPinned || false,
    });

    await note.save();

    res.status(201).json({
      message: 'Note created successfully',
      note,
    });
  } catch (error) {
    console.error('Error creating note:', error);
    res.status(500).json({ message: 'Failed to create note', error: error.message });
  }
});

// Get all notes for the current user
router.get('/', async (req, res) => {
  try {
    const { search, tags, pinned, color, sortBy } = req.query;

    // Build query
    let query = { userId: req.user.userId };

    // Search filter
    if (search) {
      query.$text = { $search: search };
    }

    // Tags filter
    if (tags) {
      const tagArray = tags.split(',');
      query.tags = { $in: tagArray };
    }

    // Pinned filter
    if (pinned !== undefined) {
      query.isPinned = pinned === 'true';
    }

    // Color filter
    if (color) {
      query.color = color;
    }

    // Sorting
    let sortOptions = {};
    if (sortBy === 'title') {
      sortOptions = { title: 1 };
    } else if (sortBy === 'oldest') {
      sortOptions = { createdAt: 1 };
    } else {
      sortOptions = { updatedAt: -1 }; // Default: most recently updated first
    }

    const notes = await Note.find(query).sort(sortOptions);

    res.json({
      notes,
      count: notes.length,
    });
  } catch (error) {
    console.error('Error fetching notes:', error);
    res.status(500).json({ message: 'Failed to fetch notes', error: error.message });
  }
});

// Get a specific note by ID
router.get('/:id', async (req, res) => {
  try {
    const note = await Note.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    res.json({ note });
  } catch (error) {
    console.error('Error fetching note:', error);
    res.status(500).json({ message: 'Failed to fetch note', error: error.message });
  }
});

// Update a note
router.put('/:id', async (req, res) => {
  try {
    const { title, content, plainText, tags, color, linkedFiles, linkedConversations, isPinned } = req.body;

    const note = await Note.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Update fields if provided
    if (title !== undefined) note.title = title;
    if (content !== undefined) note.content = content;
    if (plainText !== undefined) note.plainText = plainText;
    if (tags !== undefined) note.tags = tags;
    if (color !== undefined) note.color = color;
    if (linkedFiles !== undefined) note.linkedFiles = linkedFiles;
    if (linkedConversations !== undefined) note.linkedConversations = linkedConversations;
    if (isPinned !== undefined) note.isPinned = isPinned;

    await note.save();

    res.json({
      message: 'Note updated successfully',
      note,
    });
  } catch (error) {
    console.error('Error updating note:', error);
    res.status(500).json({ message: 'Failed to update note', error: error.message });
  }
});

// Delete a note
router.delete('/:id', async (req, res) => {
  try {
    const note = await Note.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    console.error('Error deleting note:', error);
    res.status(500).json({ message: 'Failed to delete note', error: error.message });
  }
});

// Toggle pin status
router.patch('/:id/pin', async (req, res) => {
  try {
    const note = await Note.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    note.isPinned = !note.isPinned;
    await note.save();

    res.json({
      message: `Note ${note.isPinned ? 'pinned' : 'unpinned'} successfully`,
      note,
    });
  } catch (error) {
    console.error('Error toggling pin:', error);
    res.status(500).json({ message: 'Failed to toggle pin', error: error.message });
  }
});

// Duplicate a note
router.post('/:id/duplicate', async (req, res) => {
  try {
    const originalNote = await Note.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!originalNote) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const duplicatedNote = new Note({
      userId: req.user.userId,
      title: `${originalNote.title} (Copy)`,
      content: originalNote.content,
      plainText: originalNote.plainText,
      tags: originalNote.tags,
      color: originalNote.color,
      linkedFiles: originalNote.linkedFiles,
      linkedConversations: originalNote.linkedConversations,
      isPinned: false,
    });

    await duplicatedNote.save();

    res.status(201).json({
      message: 'Note duplicated successfully',
      note: duplicatedNote,
    });
  } catch (error) {
    console.error('Error duplicating note:', error);
    res.status(500).json({ message: 'Failed to duplicate note', error: error.message });
  }
});

export default router;
