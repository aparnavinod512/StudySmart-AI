import api from './axiosConfig';

/**
 * General Chat Service
 * All general chat-related API calls
 */

export const generalChatService = {
  /**
   * Start a new general chat
   */
  startChat: async (title = 'New Chat') => {
    const response = await api.post('/general-chat/start', { title });
    return response.data;
  },

  /**
   * Send a message in streaming mode
   */
  messageStream: async (chatId, message, onToken, onComplete, onError) => {
    try {
      const response = await fetch(`${api.defaults.baseURL}/general-chat/message-stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ chatId, message }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send message');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';
      let chatTitle = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter(line => line.trim() !== '');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = JSON.parse(line.substring(6));

            if (data.type === 'start') {
              // Chat started
            } else if (data.type === 'token') {
              fullText += data.content;
              if (onToken) onToken(data.content, fullText);
            } else if (data.type === 'done') {
              chatTitle = data.title || '';
              if (onComplete) onComplete(fullText, chatTitle);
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
   * Get chat history
   */
  getChat: async (chatId) => {
    const response = await api.get(`/general-chat/${chatId}`);
    return response.data;
  },

  /**
   * Get all chats
   */
  getAllChats: async () => {
    const response = await api.get('/general-chat');
    return response.data;
  },

  /**
   * Delete a chat
   */
  deleteChat: async (chatId) => {
    const response = await api.delete(`/general-chat/${chatId}`);
    return response.data;
  },
};

export default generalChatService;
