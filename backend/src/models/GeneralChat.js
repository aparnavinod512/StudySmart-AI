import mongoose from 'mongoose';

/**
 * GeneralChat model for conversations without file context
 * Used for general AI chat without document references
 */
const generalChatSchema = new mongoose.Schema({
  chatId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userId: {
    type: String,
    required: true,
    index: true,
    ref: 'User'
  },
  title: {
    type: String,
    default: 'New Chat'
  },
  messages: [{
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true
    },
    content: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for efficient user queries
generalChatSchema.index({ userId: 1, createdAt: -1 });

export const GeneralChat = mongoose.model('GeneralChat', generalChatSchema);
