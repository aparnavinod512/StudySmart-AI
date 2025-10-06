import axios from 'axios';

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2';

export async function callOllama(prompt, temperature = 0.2, max_tokens = 512) {
  const url = `${OLLAMA_URL}/api/generate`;
  const body = {
    model: OLLAMA_MODEL,
    prompt,
    temperature,
    stream: false
  };

  try {
    const res = await axios.post(url, body, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 120000
    });

    const data = res.data;

    if (data.response && typeof data.response === 'string') {
      return data.response;
    }

    if (typeof data === 'string') return data;
    if (data.text) return data.text;

    throw new Error('Unexpected response format from Ollama');
  } catch (err) {
    if (err.response) {
      const status = err.response.status;
      const responseText = typeof err.response.data === 'string'
        ? err.response.data
        : JSON.stringify(err.response.data);
      throw new Error(`Ollama API error: ${status} ${responseText}`);
    } else if (err.request) {
      throw new Error(`No response from Ollama at ${url} — is the server running? (${err.message})`);
    } else {
      throw new Error(`Error calling Ollama: ${err.message}`);
    }
  }
}

export { OLLAMA_URL, OLLAMA_MODEL };
