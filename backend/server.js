import 'dotenv/config';
import mongoose from 'mongoose';
import app from './src/app.js';
import { connectDB } from './src/config/database.js';
import { OLLAMA_URL, OLLAMA_MODEL } from './src/services/ollamaService.js';
import { MONGODB_URI } from './src/config/database.js';

const PORT = process.env.PORT || 3000;

async function startServer() {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`
========================================
🚀 Document Q&A Chatbot Server Started
========================================
Server:      http://localhost:${PORT}
MongoDB:     ${MONGODB_URI}
Ollama:      ${OLLAMA_URL}
Model:       ${OLLAMA_MODEL}
========================================
    `);
  });
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down gracefully...');
  await mongoose.connection.close();
  process.exit(0);
});

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});



