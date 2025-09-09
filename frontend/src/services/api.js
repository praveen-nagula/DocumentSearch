import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3019',
});



// Batch ingest: send an array of records [{ input, id, metadata }]
export async function ingestRecords({ index, namespace, records }) {
  const res = await api.post('/doc/ingest', { index, namespace, records });
  return res.data;
}

export async function askQuestion(payload) {
  try {
    const res = await api.post('/doc/ask', payload);
    return res.data;
  } catch (e) {
    if (e?.response?.status === 404) {
      const res = await api.post('/doc/query', payload);
      return res.data;
    }
    throw e;
  }
}

// Streaming ask via SSE (fallback to normal ask)
export async function askQuestionStream(payload, { onToken, onDone, onError }) {
  try {
    const response = await fetch(`${api.defaults.baseURL}/doc/ask/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!response.body) {
      throw new Error('No stream supported');
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n\n');
      for (let i = 0; i < parts.length - 1; i++) {
        const line = parts[i].trim();
        if (line.startsWith('data: ')) {
          const data = JSON.parse(line.replace('data: ', ''));
          if (data.token && onToken) {
            // Clean any additional markdown formatting (bold, etc.) on client side
            const cleanToken = data.token
              .replace(/\*\*([^*]+)\*\*/g, '$1') // Bold
              .replace(/\*([^*]+)\*/g, '$1') // Italic
              .replace(/\_\_([^_]+)\_\_/g, '$1') // Underline  
              .replace(/\_([^_]+)\_/g, '$1') // Alternate italic
              .replace(/\`([^`]+)\`/g, '$1') // Code
              .replace(/\s+/g, ' ') // Multiple spaces
              .replace(/\s+([.,;:!?)])/g, '$1') // Spaces before punctuation
              .replace(/TR\s+N/gi, 'TRN') // Fix TR N spacing
              .replace(/(\w)\s+\-\s+(\w)/g, '$1-$2'); // Fix "e - mail" to "e-mail"
            onToken(cleanToken);
          }
          if (data.done && onDone) onDone(data.sources || []);
          if (data.error && onError) onError(data.error);
        }
      }
      buffer = parts[parts.length - 1];
    }
  } catch (err) {
    if (onError) onError(err.message || 'Streaming failed');
  }
}
