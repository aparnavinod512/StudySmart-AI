import axiosInstance from './axiosConfig';

const noteService = {
  // Create a new note
  createNote: async (noteData) => {
    try {
      const response = await axiosInstance.post('/notes', noteData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get all notes
  getNotes: async (filters = {}) => {
    try {
      const params = new URLSearchParams();

      if (filters.search) params.append('search', filters.search);
      if (filters.tags) params.append('tags', filters.tags);
      if (filters.pinned !== undefined) params.append('pinned', filters.pinned);
      if (filters.color) params.append('color', filters.color);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);

      const response = await axiosInstance.get(`/notes?${params.toString()}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get a specific note
  getNote: async (noteId) => {
    try {
      const response = await axiosInstance.get(`/notes/${noteId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Update a note
  updateNote: async (noteId, noteData) => {
    try {
      const response = await axiosInstance.put(`/notes/${noteId}`, noteData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Delete a note
  deleteNote: async (noteId) => {
    try {
      const response = await axiosInstance.delete(`/notes/${noteId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Toggle pin status
  togglePin: async (noteId) => {
    try {
      const response = await axiosInstance.patch(`/notes/${noteId}/pin`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Duplicate a note
  duplicateNote: async (noteId) => {
    try {
      const response = await axiosInstance.post(`/notes/${noteId}/duplicate`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

export default noteService;
