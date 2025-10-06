import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
  conversationId: { type: String, required: true, unique: true, index: true },
  userId: { type: String, required: true, index: true, ref: 'User' },
  fileIds: { type: [String], required: true, index: true },
  messages: [{
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    usedChunks: [{
      fileId: String,
      chunkId: Number
    }]
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export const Conversation = mongoose.model('Conversation', conversationSchema);
