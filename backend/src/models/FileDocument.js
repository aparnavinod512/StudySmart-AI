import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
  fileId: { type: String, required: true, unique: true, index: true },
  userId: { type: String, required: true, index: true, ref: 'User' },
  filename: { type: String, required: true },
  customName: { type: String, required: true },
  // Fields for combined file uploads
  isCombined: { type: Boolean, default: false },
  sourceFiles: [{ type: String }],  // Array of original filenames when multiple files are combined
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
// Exporting the model to be used in other parts of the application