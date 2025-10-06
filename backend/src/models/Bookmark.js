import mongoose from 'mongoose';

const bookmarkSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['file', 'fileChat', 'generalChat'],
    required: true,
  },
  // For file bookmarks
  fileId: {
    type: String,
    sparse: true,
  },
  filename: {
    type: String,
  },
  // For chat bookmarks
  conversationId: {
    type: String,
    sparse: true,
  },
  chatId: {
    type: String,
    sparse: true,
  },
  chatTitle: {
    type: String,
  },
  // Common fields
  notes: {
    type: String,
    default: '',
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
  }],
  color: {
    type: String,
    enum: ['purple', 'pink', 'amber', 'blue', 'green', 'gray'],
    default: 'blue',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Update the updatedAt timestamp before saving
bookmarkSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for search
bookmarkSchema.index({ notes: 'text', tags: 'text', filename: 'text', chatTitle: 'text' });

const Bookmark = mongoose.model('Bookmark', bookmarkSchema);

export default Bookmark;
