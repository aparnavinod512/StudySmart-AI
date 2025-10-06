import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaCloudUploadAlt, FaFilePdf, FaFileWord, FaTimes, FaCheckCircle, FaExclamationCircle } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import fileService from '../api/fileService';

const FileUpload = ({ onUploadComplete, onClose }) => {
  const navigate = useNavigate();
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const fileInputRef = useRef(null);

  const acceptedTypes = {
    'application/pdf': '.pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'application/msword': '.doc',
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    addFiles(droppedFiles);
  };

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files);
    addFiles(selectedFiles);
  };

  const addFiles = (newFiles) => {
    const validFiles = newFiles.filter(file => {
      const isValidType = Object.keys(acceptedTypes).includes(file.type);
      const isValidSize = file.size <= 50 * 1024 * 1024; // 50MB limit

      if (!isValidType) {
        alert(`${file.name}: Only PDF and DOCX files are supported`);
        return false;
      }
      if (!isValidSize) {
        alert(`${file.name}: File size must be less than 50MB`);
        return false;
      }
      return true;
    });

    setFiles(prev => [...prev, ...validFiles.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      status: 'pending', // pending, uploading, success, error
      progress: 0,
      error: null,
    }))]);
  };

  const removeFile = (id) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const uploadFiles = async () => {
    if (files.length === 0) return;

    setUploading(true);

    try {
      // Upload files one by one
      for (const fileItem of files) {
        if (fileItem.status !== 'pending') continue;

        // Update status to uploading
        setFiles(prev => prev.map(f =>
          f.id === fileItem.id ? { ...f, status: 'uploading', progress: 0 } : f
        ));

        try {
          const result = await fileService.uploadFile(fileItem.file, (progress) => {
            setFiles(prev => prev.map(f =>
              f.id === fileItem.id ? { ...f, progress } : f
            ));
          });

          // Update status to success
          setFiles(prev => prev.map(f =>
            f.id === fileItem.id ? { ...f, status: 'success', progress: 100 } : f
          ));
        } catch (error) {
          // Update status to error
          setFiles(prev => prev.map(f =>
            f.id === fileItem.id ? {
              ...f,
              status: 'error',
              error: error.response?.data?.detail || error.message || 'Upload failed'
            } : f
          ));
        }
      }

      // Check if all uploads completed
      const allCompleted = files.every(f => f.status === 'success' || f.status === 'error');
      const hasSuccessful = files.some(f => f.status === 'success');

      if (allCompleted && hasSuccessful) {
        setTimeout(() => {
          if (onUploadComplete) onUploadComplete();
          onClose();

          // Show success popup
          alert('✅ Files uploaded successfully!');

          // Navigate to Files tab
          navigate('/dashboard/files');
        }, 1500);
      }
    } finally {
      setUploading(false);
    }
  };

  const getFileIcon = (filename) => {
    const ext = filename.split('.').pop().toLowerCase();
    if (ext === 'pdf') return <FaFilePdf style={{ fontSize: '24px', color: '#FF0000' }} />;
    return <FaFileWord style={{ fontSize: '24px', color: '#2B579A' }} />;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px',
      }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'white',
          borderRadius: '24px',
          padding: '40px',
          maxWidth: '700px',
          width: '100%',
          maxHeight: '80vh',
          overflow: 'auto',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <h2 style={{
            fontSize: '28px',
            fontWeight: '700',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: 0,
          }}>
            📤 Upload Files
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              color: '#999',
              cursor: 'pointer',
              padding: '8px',
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => e.target.style.color = '#333'}
            onMouseLeave={(e) => e.target.style.color = '#999'}
          >
            <FaTimes />
          </button>
        </div>

        {/* Drag & Drop Area */}
        <motion.div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          animate={{
            borderColor: isDragging ? '#667eea' : 'rgba(102, 126, 234, 0.3)',
            background: isDragging
              ? 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)'
              : 'transparent',
          }}
          style={{
            border: '3px dashed',
            borderRadius: '16px',
            padding: '48px 32px',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            marginBottom: '24px',
          }}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />

          <motion.div
            animate={{ y: isDragging ? -10 : 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          >
            <FaCloudUploadAlt style={{
              fontSize: '64px',
              color: '#667eea',
              marginBottom: '16px',
            }} />
          </motion.div>

          <h3 style={{ fontSize: '20px', fontWeight: '600', color: '#333', margin: '12px 0' }}>
            {isDragging ? 'Drop files here' : 'Drag & drop files here'}
          </h3>
          <p style={{ color: '#999', fontSize: '14px', margin: '8px 0' }}>or click to browse</p>
          <p style={{ color: '#bbb', fontSize: '12px', marginTop: '12px' }}>
            Supports: PDF, DOC, DOCX (Max 50MB)
          </p>
        </motion.div>

        {/* File List */}
        {files.length > 0 && (
          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#666', marginBottom: '12px' }}>
              Selected Files ({files.length})
            </h4>
            <div style={{ maxHeight: '300px', overflow: 'auto' }}>
              <AnimatePresence>
                {files.map((fileItem) => (
                  <motion.div
                    key={fileItem.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: '16px',
                      background: '#f8f9ff',
                      borderRadius: '12px',
                      marginBottom: '12px',
                      border: '1px solid rgba(102, 126, 234, 0.1)',
                    }}
                  >
                    {/* Icon */}
                    <div style={{ marginRight: '16px' }}>
                      {getFileIcon(fileItem.file.name)}
                    </div>

                    {/* File Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#333',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {fileItem.file.name}
                      </div>
                      <div style={{ fontSize: '12px', color: '#999', marginTop: '4px' }}>
                        {(fileItem.file.size / 1024 / 1024).toFixed(2)} MB
                      </div>

                      {/* Progress Bar */}
                      {fileItem.status === 'uploading' && (
                        <div style={{
                          width: '100%',
                          height: '4px',
                          background: '#e0e0e0',
                          borderRadius: '2px',
                          marginTop: '8px',
                          overflow: 'hidden',
                        }}>
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${fileItem.progress}%` }}
                            style={{
                              height: '100%',
                              background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                            }}
                          />
                        </div>
                      )}

                      {/* Error Message */}
                      {fileItem.status === 'error' && (
                        <div style={{ fontSize: '12px', color: '#e74c3c', marginTop: '4px' }}>
                          {fileItem.error}
                        </div>
                      )}
                    </div>

                    {/* Status Icon */}
                    <div style={{ marginLeft: '16px' }}>
                      {fileItem.status === 'pending' && !uploading && (
                        <button
                          onClick={() => removeFile(fileItem.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#999',
                            cursor: 'pointer',
                            fontSize: '18px',
                            padding: '4px',
                          }}
                        >
                          <FaTimes />
                        </button>
                      )}
                      {fileItem.status === 'uploading' && (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                          style={{ color: '#667eea', fontSize: '20px' }}
                        >
                          ⚙️
                        </motion.div>
                      )}
                      {fileItem.status === 'success' && (
                        <FaCheckCircle style={{ color: '#27ae60', fontSize: '20px' }} />
                      )}
                      {fileItem.status === 'error' && (
                        <FaExclamationCircle style={{ color: '#e74c3c', fontSize: '20px' }} />
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Upload Button */}
        {files.length > 0 && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={uploadFiles}
            disabled={uploading || files.every(f => f.status !== 'pending')}
            style={{
              width: '100%',
              padding: '16px',
              background: uploading
                ? '#ccc'
                : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: uploading ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease',
            }}
          >
            {uploading ? 'Uploading...' : `Upload ${files.filter(f => f.status === 'pending').length} File(s)`}
          </motion.button>
        )}
      </motion.div>
    </motion.div>
  );
};

export default FileUpload;
