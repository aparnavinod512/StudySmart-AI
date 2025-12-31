import api from './axiosConfig';

/**
 * File Service
 * All file-related API calls
 */

export const fileService = {
  /**
   * Save folder with files to database
   */
  saveFolder: async (folderData) => {
    const response = await api.post('/files', folderData);
    return response.data;
  },

  /**
   * Get all files for current user
   */
  getFiles: async () => {
    const response = await api.get('/files');
    return response.data;
  },

  /**
   * Get recent files (limit to 6 for homepage)
   */
  getRecentFiles: async (limit = 6) => {
    const response = await api.get('/files');
    // Sort by createdAt descending and limit
    const files = response.data || [];
    return files
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit);
  },

  /**
   * Get specific folder by ID
   */
  getFolderById: async (folderId) => {
    const response = await api.get(`/files/${folderId}`);
    return response.data;
  },

  /**
   * Get specific file by ID with full content (including text)
   */
  getFileById: async (fileId) => {
    const response = await api.get(`/files/${fileId}`);
    return response.data;
  },

  /**
   * Update folder
   */
  updateFolder: async (folderId, folderData) => {
    const response = await api.put(`/files/${folderId}`, folderData);
    return response.data;
  },

  /**
   * Delete folder
   */
  deleteFolder: async (folderId) => {
    const response = await api.delete(`/files/${folderId}`);
    return response.data;
  },

  /**
   * Upload single file
   */
  uploadFile: async (file, customName, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('customName', customName);

    const response = await api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percentCompleted);
        }
      },
    });
    return response.data;
  },

  /**
   * Upload multiple files (bulk)
   */
  uploadFiles: async (filesWithNames, onProgress) => {
    const formData = new FormData();
    filesWithNames.forEach(item => {
      formData.append('files', item.file);
      formData.append('customNames', item.customName);
    });

    const response = await api.post('/upload/bulk', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percentCompleted);
        }
      },
    });
    return response.data;
  },

  /**
   * Upload multiple files combined into single module
   */
  uploadFilesCombined: async (files, customName, onProgress) => {
    const formData = new FormData();
    // Append all files
    files.forEach(file => {
      formData.append('files', file);
    });
    // Append single customName
    formData.append('customName', customName);

    const response = await api.post('/upload/bulk-combined', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percentCompleted);
        }
      },
    });
    return response.data;
  },
};

export default fileService;