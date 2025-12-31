import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaFilePdf, FaFileWord, FaFileExcel, FaFilePowerpoint, FaFileImage, FaFileAlt, FaFolder, FaClock, FaPlus, FaTrashAlt, FaBookmark } from 'react-icons/fa';
import fileService from '../../api/fileService';
import bookmarkService from '../../api/bookmarkService';
import FileUpload from '../../components/FileUpload';

const Files = () => {
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [bookmarkedFiles, setBookmarkedFiles] = useState(new Set());
  const [showChunksTooltip, setShowChunksTooltip] = useState(false);

  useEffect(() => {
    loadFiles();
    loadBookmarks();
  }, []);

  const loadFiles = async () => {
    try {
      setLoading(true);
      const allFiles = await fileService.getFiles();
      setFiles(allFiles);
    } catch (error) {
      console.error('Error loading files:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadComplete = () => {
    loadFiles();
  };

  const loadBookmarks = async () => {
    try {
      const data = await bookmarkService.getBookmarks({ type: 'file' });
      const bookmarkedFileIds = new Set(data.bookmarks.map(b => b.fileId));
      setBookmarkedFiles(bookmarkedFileIds);
    } catch (error) {
      console.error('Error loading bookmarks:', error);
    }
  };

  const toggleBookmark = async (file) => {
    try {
      const isBookmarked = bookmarkedFiles.has(file.fileId);

      if (isBookmarked) {
        // Find and delete bookmark
        const data = await bookmarkService.getBookmarks({ type: 'file' });
        const bookmark = data.bookmarks.find(b => b.fileId === file.fileId);
        if (bookmark) {
          await bookmarkService.deleteBookmark(bookmark._id);
          setBookmarkedFiles(prev => {
            const newSet = new Set(prev);
            newSet.delete(file.fileId);
            return newSet;
          });
        }
      } else {
        // Create bookmark
        await bookmarkService.createBookmark({
          type: 'file',
          fileId: file.fileId,
          filename: file.customName || file.filename,
        });
        setBookmarkedFiles(prev => new Set([...prev, file.fileId]));
      }
    } catch (error) {
      console.error('Error toggling bookmark:', error);
      alert('Failed to toggle bookmark');
    }
  };

  const handleDeleteFile = async (fileId) => {
    if (!window.confirm('Are you sure you want to delete this file?')) return;

    try {
      await fileService.deleteFolder(fileId);
      setFiles(prev => prev.filter(f => f.fileId !== fileId));
      alert('✅ File deleted successfully!');
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to delete file';
      alert(`❌ ${errorMessage}`);
      console.error('Error deleting file:', error);
    }
  };

  // Get file icon based on extension
  const getFileIcon = (filename) => {
    const ext = filename.split('.').pop().toLowerCase();
    const iconStyle = { fontSize: '32px' };

    switch (ext) {
      case 'pdf': return <FaFilePdf style={{ ...iconStyle, color: '#FF0000' }} />;
      case 'doc':
      case 'docx': return <FaFileWord style={{ ...iconStyle, color: '#2B579A' }} />;
      case 'xls':
      case 'xlsx': return <FaFileExcel style={{ ...iconStyle, color: '#217346' }} />;
      case 'ppt':
      case 'pptx': return <FaFilePowerpoint style={{ ...iconStyle, color: '#D24726' }} />;
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif': return <FaFileImage style={{ ...iconStyle, color: '#8E44AD' }} />;
      default: return <FaFileAlt style={{ ...iconStyle, color: '#95A5A6' }} />;
    }
  };

  // Format date to relative time
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  // Animation variants for file tiles
  const tileVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.9 },
    visible: (i) => ({
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        delay: i * 0.05,
        type: "spring",
        stiffness: 100,
        damping: 12
      }
    })
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginBottom: '32px',
      }}>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowUploadModal(true)}
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            padding: '14px 28px',
            borderRadius: '12px',
            fontSize: '15px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 4px 20px rgba(102, 126, 234, 0.4)',
          }}
        >
          <FaPlus style={{ fontSize: '16px' }} />
          Upload Files
        </motion.button>
      </div>

      {/* Files Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-secondary)' }}>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            style={{ display: 'inline-block', fontSize: '48px' }}
          >
            ⚙️
          </motion.div>
          <p style={{ marginTop: '20px', fontSize: '16px' }}>Loading your files...</p>
        </div>
      ) : files.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          style={{
            textAlign: 'center',
            padding: '80px 20px',
            background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
            borderRadius: '24px',
            border: '2px dashed var(--border-secondary)',
          }}
        >
          <FaFolder style={{ fontSize: '80px', color: '#667eea', opacity: 0.5, marginBottom: '20px' }} />
          <h3 style={{ fontSize: '24px', color: '#666', margin: '16px 0' }}>No files uploaded yet</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginBottom: '32px' }}>
            Start by uploading your first document to get started!
          </p>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowUploadModal(true)}
            style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              padding: '16px 36px',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '12px',
              boxShadow: '0 4px 20px rgba(102, 126, 234, 0.4)',
            }}
          >
            <FaPlus style={{ fontSize: '18px' }} />
            Upload Your First File
          </motion.button>
        </motion.div>
      ) : (
        <>
          {/* Stats Bar */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '20px',
            marginBottom: '32px',
            position: 'relative',
            zIndex: 10,
          }}>
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 100 }}
              whileHover={{
                scale: 1.05,
                y: -8,
                boxShadow: '0 20px 40px rgba(167, 139, 250, 0.3)',
                transition: { duration: 0.2 }
              }}
              style={{
                background: 'linear-gradient(135deg, rgba(167, 139, 250, 0.1) 0%, rgba(244, 114, 182, 0.1) 100%)',
                padding: '24px',
                borderRadius: '20px',
                border: '1px solid rgba(167, 139, 250, 0.2)',
                boxShadow: 'var(--shadow-md)',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <motion.div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(135deg, rgba(167, 139, 250, 0.2) 0%, transparent 100%)',
                  opacity: 0,
                }}
                whileHover={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              />
              <div style={{ position: 'relative', zIndex: 1 }}>
                <motion.div
                  style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '500' }}
                  animate={{ opacity: [0.7, 1, 0.7] }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  Total Files
                </motion.div>
                <motion.div
                  style={{
                    fontSize: '36px',
                    fontWeight: '700',
                    background: 'linear-gradient(135deg, #a78bfa 0%, #f472b6 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  {files.length}
                </motion.div>
              </div>
              <motion.div
                style={{
                  position: 'absolute',
                  right: '20px',
                  top: '20px',
                  fontSize: '48px',
                  opacity: '0.1',
                }}
                animate={{
                  rotate: [0, 10, -10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                📁
              </motion.div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 100 }}
              whileHover={{
                scale: 1.05,
                y: -8,
                boxShadow: '0 20px 40px rgba(244, 114, 182, 0.3)',
                transition: { duration: 0.2 }
              }}
              onMouseEnter={() => setShowChunksTooltip(true)}
              onMouseLeave={() => setShowChunksTooltip(false)}
              style={{
                background: 'linear-gradient(135deg, rgba(244, 114, 182, 0.1) 0%, rgba(251, 191, 36, 0.1) 100%)',
                padding: '24px',
                borderRadius: '20px',
                border: '1px solid rgba(244, 114, 182, 0.2)',
                boxShadow: 'var(--shadow-md)',
                position: 'relative',
                overflow: 'visible',
              }}
            >
              <motion.div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(135deg, rgba(244, 114, 182, 0.2) 0%, transparent 100%)',
                  opacity: 0,
                }}
                whileHover={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              />
              <div style={{ position: 'relative', zIndex: 1 }}>
                <motion.div
                  style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '500' }}
                  animate={{ opacity: [0.7, 1, 0.7] }}
                  transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}
                >
                  Total Chunks
                </motion.div>
                <motion.div
                  style={{
                    fontSize: '36px',
                    fontWeight: '700',
                    background: 'linear-gradient(135deg, #f472b6 0%, #fbbf24 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 0.3 }}
                >
                  {files.reduce((sum, f) => sum + (f.chunkCount || 0), 0)}
                </motion.div>
              </div>
              <motion.div
                style={{
                  position: 'absolute',
                  right: '20px',
                  top: '20px',
                  fontSize: '48px',
                  opacity: '0.1',
                }}
                animate={{
                  y: [0, -5, 0],
                  rotate: [0, 10, -10, 0]
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                📊
              </motion.div>

              {/* Custom Tooltip */}
              <AnimatePresence>
                {showChunksTooltip && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    style={{
                      position: 'absolute',
                      bottom: '-120px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      padding: '16px 20px',
                      borderRadius: '12px',
                      fontSize: '13px',
                      lineHeight: '1.5',
                      maxWidth: '280px',
                      boxShadow: '0 10px 30px rgba(102, 126, 234, 0.4)',
                      zIndex: 1000,
                      pointerEvents: 'none',
                      fontWeight: '500',
                    }}
                  >
                    <div style={{
                      position: 'absolute',
                      top: '-6px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 0,
                      height: 0,
                      borderLeft: '8px solid transparent',
                      borderRight: '8px solid transparent',
                      borderBottom: '8px solid #667eea',
                    }} />
                    Document chunks are smaller segments of text that the AI processes. Breaking documents into chunks allows the AI to efficiently search and retrieve relevant information when answering your questions.
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Files Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '20px',
          }}>
            {files.map((file, index) => (
              <motion.div
                key={file.fileId}
                custom={index}
                variants={tileVariants}
                initial="hidden"
                animate="visible"
                whileHover={{
                  scale: 1.05,
                  y: -10,
                  boxShadow: '0 20px 40px rgba(167, 139, 250, 0.3)',
                  transition: { duration: 0.2 }
                }}
                onClick={() => navigate(`/dashboard/file/${file.fileId}`)}
                style={{
                  background: 'var(--card-gradient)',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: 'var(--shadow-md)',
                  border: '1px solid var(--border-primary)',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {/* Gradient overlay on hover */}
                <motion.div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
                    opacity: 0,
                  }}
                  whileHover={{ opacity: 1 }}
                />

                <div style={{ position: 'relative', zIndex: 1 }}>
                  {/* Header with icon and menu */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                    {/* File Icon */}
                    <div style={{
                      background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
                      width: '60px',
                      height: '60px',
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      {getFileIcon(file.filename)}
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {/* Bookmark Button */}
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleBookmark(file);
                        }}
                        style={{
                          background: bookmarkedFiles.has(file.fileId)
                            ? 'rgba(52, 152, 219, 0.2)'
                            : 'rgba(52, 152, 219, 0.1)',
                          border: 'none',
                          padding: '8px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          color: bookmarkedFiles.has(file.fileId) ? '#3498db' : '#95a5a6',
                          fontSize: '16px',
                          transition: 'all 0.2s',
                        }}
                      >
                        <FaBookmark />
                      </motion.button>

                      {/* Delete Button */}
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteFile(file.fileId);
                        }}
                        style={{
                          background: 'rgba(231, 76, 60, 0.1)',
                          border: 'none',
                          padding: '8px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          color: '#e74c3c',
                          fontSize: '16px',
                          transition: 'all 0.2s',
                        }}
                      >
                        <FaTrashAlt />
                      </motion.button>
                    </div>
                  </div>

                  {/* File Name */}
                  <h3 style={{
                    fontSize: '16px',
                    fontWeight: '600',
                    color: 'var(--text-primary)',
                    marginBottom: '4px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {file.customName || file.filename}
                  </h3>

                  {/* Combined Files Indicator */}
                  {file.isCombined && file.sourceFiles && file.sourceFiles.length > 0 && (
                    <div
                      style={{
                        fontSize: '11px',
                        color: '#667eea',
                        marginBottom: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                      title={`Combined from: ${file.sourceFiles.join(', ')}`}
                    >
                      📎 {file.sourceFiles.length} files combined
                    </div>
                  )}

                  {/* File Info */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: 'var(--text-secondary)',
                    fontSize: '13px',
                    marginBottom: '12px',
                  }}>
                    <FaClock style={{ fontSize: '12px' }} />
                    <span>{formatDate(file.createdAt)}</span>
                  </div>

                  {/* Footer with chunks and uploader */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}>
                    {/* Chunks Badge */}
                    <div style={{
                      display: 'inline-block',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      padding: '6px 14px',
                      borderRadius: '20px',
                      fontSize: '12px',
                      fontWeight: '600',
                    }}>
                      {file.chunkCount} chunk{file.chunkCount !== 1 ? 's' : ''}
                    </div>

                    {/* Uploader Info */}
                    {file.uploadedBy && (
                      <div style={{
                        fontSize: '11px',
                        color: 'var(--text-tertiary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        by {file.uploadedBy.name || file.uploadedBy.email}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}

      {/* Upload Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <FileUpload
            onUploadComplete={handleUploadComplete}
            onClose={() => setShowUploadModal(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Files;