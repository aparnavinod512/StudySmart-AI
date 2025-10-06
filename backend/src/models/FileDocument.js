import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
  fileId: { type: String, required: true, unique: true, index: true },
  userId: { type: String, required: true, index: true, ref: 'User' },
  filename: { type: String, required: true },
  text: { type: String, required: true },
  chunks: [{
    id: Number,
    text: String
  }],
  summary: { type: mongoose.Schema.Types.Mixed },
  uploadedBy: {
    email: String,
    name: String,
    role: String
  },
  createdAt: { type: Date, default: Date.now }
});

export const FileDocument = mongoose.model('FileDocument', fileSchema);
