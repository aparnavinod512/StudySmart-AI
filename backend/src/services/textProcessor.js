export function splitTextIntoChunks(text, maxChars = 2000) {
  const paragraphs = text.split(/\n{1,}/).map(p => p.trim()).filter(Boolean);
  const chunks = [];
  let current = '';

  for (const p of paragraphs) {
    if ((current + '\n\n' + p).length <= maxChars) {
      current = current ? current + '\n\n' + p : p;
    } else {
      if (current) chunks.push(current);
      if (p.length <= maxChars) {
        current = p;
      } else {
        let start = 0;
        while (start < p.length) {
          chunks.push(p.slice(start, start + maxChars));
          start += maxChars;
        }
        current = '';
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.map((t, i) => ({ id: i, text: t }));
}

export function scoreChunkByQuery(chunkText, query) {
  const qWords = query.toLowerCase().split(/\W+/).filter(Boolean);
  if (qWords.length === 0) return 0;
  const chunkWords = new Set(chunkText.toLowerCase().split(/\W+/).filter(Boolean));
  let count = 0;
  for (const w of qWords) if (chunkWords.has(w)) count++;
  return count;
}
