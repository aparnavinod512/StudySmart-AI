import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  content: {
    type: String,
    required: true,
  },
  plainText: {
    type: String, // For search purposes
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
  }],
  isPinned: {
    type: Boolean,
    default: false,
  },
  color: {
    type: String,
    enum: ['purple', 'pink', 'amber', 'blue', 'green', 'gray'],
    default: 'purple',
  },
  linkedFiles: [{
    fileId: String,
    filename: String,
  }],
  linkedConversations: [{
    conversationId: String,
    type: {
      type: String,
      enum: ['file', 'general'],
    },
  }],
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
noteSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for search
noteSchema.index({ title: 'text', plainText: 'text', tags: 'text' });

const Note = mongoose.model('Note', noteSchema);

export default Note;
