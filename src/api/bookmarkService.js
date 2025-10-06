import axiosInstance from './axiosConfig';

const bookmarkService = {
  // Create a new bookmark
  createBookmark: async (bookmarkData) => {
    try {
      const response = await axiosInstance.post('/bookmarks', bookmarkData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get all bookmarks
  getBookmarks: async (filters = {}) => {
    try {
      const params = new URLSearchParams();

      if (filters.search) params.append('search', filters.search);
      if (filters.type) params.append('type', filters.type);
      if (filters.tags) params.append('tags', filters.tags);
      if (filters.color) params.append('color', filters.color);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);

      const response = await axiosInstance.get(`/bookmarks?${params.toString()}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get a specific bookmark
  getBookmark: async (bookmarkId) => {
    try {
      const response = await axiosInstance.get(`/bookmarks/${bookmarkId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Update a bookmark
  updateBookmark: async (bookmarkId, bookmarkData) => {
    try {
      const response = await axiosInstance.put(`/bookmarks/${bookmarkId}`, bookmarkData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Delete a bookmark
  deleteBookmark: async (bookmarkId) => {
    try {
      const response = await axiosInstance.delete(`/bookmarks/${bookmarkId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Check if a resource is bookmarked
  checkBookmark: async (checkData) => {
    try {
      const response = await axiosInstance.post('/bookmarks/check', checkData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

export default bookmarkService;
