import api from './axiosConfig';

/**
 * Conversation Service
 * All conversation-related API calls
 */

export const conversationService = {
  /**
   * Start a new conversation with a file
   */
  startConversation: async (fileId) => {
    const response = await api.post('/conversation/start', { fileId });
    return response.data;
  },

  /**
   * Send a message in streaming mode
   */
  chatStream: async (conversationId, question, onToken, onComplete, onError) => {
    try {
      const response = await fetch(`${api.defaults.baseURL}/conversation/chat-stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ conversationId, question }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send message');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';
      let usedChunks = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter(line => line.trim() !== '');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = JSON.parse(line.substring(6));

            if (data.type === 'start') {
              usedChunks = data.usedChunks || [];
            } else if (data.type === 'token') {
              fullText += data.content;
              if (onToken) onToken(data.content, fullText);
            } else if (data.type === 'done') {
              if (onComplete) onComplete(fullText, usedChunks);
            } else if (data.type === 'error') {
              if (onError) onError(new Error(data.message));
            }
          }
        }
      }
    } catch (error) {
      if (onError) onError(error);
      throw error;
    }
  },

  /**
   * Get conversation history
   */
  getConversation: async (conversationId) => {
    const response = await api.get(`/conversation/${conversationId}`);
    return response.data;
  },

  /**
   * Get all conversations
   */
  getConversations: async (fileId = null) => {
    const url = fileId ? `/conversation?fileId=${fileId}` : '/conversation';
    const response = await api.get(url);
    return response.data;
  },

  /**
   * Delete a conversation
   */
  deleteConversation: async (conversationId) => {
    const response = await api.delete(`/conversation/${conversationId}`);
    return response.data;
  },
};

export default conversationService;
