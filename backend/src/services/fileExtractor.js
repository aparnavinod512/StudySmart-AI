import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import mammoth from 'mammoth';

// Use require for CommonJS pdf-parse module
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

export async function extractTextFromFile(filepath, mimetype, originalname) {
  const ext = path.extname(originalname).toLowerCase();

  if (ext === '.pdf' || mimetype === 'application/pdf') {
    const dataBuffer = fs.readFileSync(filepath);
    const pdfData = await pdfParse(dataBuffer);
    return pdfData.text || '';
  } else if (
    ext === '.docx' ||
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const buffer = fs.readFileSync(filepath);
    const result = await mammoth.extractRawText({ buffer });
    return result.value || '';
  } else {
    return fs.readFileSync(filepath, 'utf8');
  }
}
