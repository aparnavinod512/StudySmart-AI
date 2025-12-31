import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FaFilePdf, FaFileWord, FaFileExcel, FaFilePowerpoint, FaFileImage, FaFileAlt, FaFolder, FaClock, FaPlus, FaThumbtack, FaStickyNote, FaBookmark } from 'react-icons/fa';
import fileService from '../../api/fileService';
import noteService from '../../api/noteService';
import bookmarkService from '../../api/bookmarkService';
import FileUpload from '../../components/FileUpload';

const Home = ({ username, welcomeMessage }) => {
  const [recentFiles, setRecentFiles] = useState([]);
  const [pinnedNotes, setPinnedNotes] = useState([]);
  const [bookmarkedFiles, setBookmarkedFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadRecentFiles();
    loadPinnedNotes();
    loadBookmarkedFiles();
  }, []);

  const loadRecentFiles = async () => {
    try {
      setLoading(true);
      const files = await fileService.getRecentFiles(6);
      setRecentFiles(files);
    } catch (error) {
      console.error('Error loading recent files:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPinnedNotes = async () => {
    try {
      const data = await noteService.getNotes({ pinned: true });
      setPinnedNotes(data.notes || []);
    } catch (error) {
      console.error('Error loading pinned notes:', error);
    }
  };

  const loadBookmarkedFiles = async () => {
    try {
      const data = await bookmarkService.getBookmarks({ type: 'file' });
      setBookmarkedFiles(data.bookmarks || []);
    } catch (error) {
      console.error('Error loading bookmarked files:', error);
    }
  };

  const handleUploadComplete = () => {
    loadRecentFiles();
    // Navigate to Files page after upload
    navigate('/dashboard/files');
  };
  // Animation variants for each letter
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.02,
      }
    }
  };

  const letterVariants = {
    hidden: {
      opacity: 0,
      scale: 0,
      rotate: 180,
    },
    visible: {
      opacity: 1,
      scale: 1,
      rotate: 0,
      transition: {
        type: "spring",
        damping: 8,
        stiffness: 120,
        mass: 0.8,
      }
    }
  };

  const message = welcomeMessage || 'Start your learning journey with Study Smart AI';
  const words = message.split(' ');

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
        delay: i * 0.1,
        type: "spring",
        stiffness: 100,
        damping: 12
      }
    })
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Stats Dashboard */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '20px',
          marginBottom: '40px',
        }}
      >
        {/* Total Files Card */}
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
            background: 'linear-gradient(135deg, rgba(167, 139, 250, 0.1) 0%, rgba(167, 139, 250, 0.05) 100%)',
            borderRadius: '20px',
            padding: '24px',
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
              style={{
                fontSize: '14px',
                color: 'var(--text-secondary)',
                marginBottom: '8px',
                fontWeight: '500',
              }}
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
              {recentFiles.length}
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

        {/* Quick Upload Card */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 100 }}
          whileHover={{
            scale: 1.05,
            y: -8,
            boxShadow: '0 20px 40px rgba(244, 114, 182, 0.3)',
            transition: { duration: 0.2 }
          }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowUploadModal(true)}
          style={{
            background: 'linear-gradient(135deg, rgba(244, 114, 182, 0.1) 0%, rgba(244, 114, 182, 0.05) 100%)',
            borderRadius: '20px',
            padding: '24px',
            border: '1px solid rgba(244, 114, 182, 0.2)',
            boxShadow: 'var(--shadow-md)',
            position: 'relative',
            overflow: 'hidden',
            cursor: 'pointer',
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
              style={{
                fontSize: '14px',
                color: 'var(--text-secondary)',
                marginBottom: '8px',
                fontWeight: '500',
              }}
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}
            >
              Quick Upload
            </motion.div>
            <motion.div
              style={{
                fontSize: '16px',
                fontWeight: '600',
                color: '#f472b6',
              }}
              animate={{ x: [0, 5, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              Click to Upload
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
              y: [0, -10, 0],
              rotate: [0, -15, 15, 0]
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            📤
          </motion.div>
        </motion.div>

        {/* AI Assistant Card */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3, type: 'spring', stiffness: 100 }}
          whileHover={{
            scale: 1.05,
            y: -8,
            boxShadow: '0 20px 40px rgba(251, 191, 36, 0.3)',
            transition: { duration: 0.2 }
          }}
          style={{
            background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.1) 0%, rgba(251, 191, 36, 0.05) 100%)',
            borderRadius: '20px',
            padding: '24px',
            border: '1px solid rgba(251, 191, 36, 0.2)',
            boxShadow: 'var(--shadow-md)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <motion.div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.2) 0%, transparent 100%)',
              opacity: 0,
            }}
            whileHover={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          />
          <div style={{ position: 'relative', zIndex: 1 }}>
            <motion.div
              style={{
                fontSize: '14px',
                color: 'var(--text-secondary)',
                marginBottom: '8px',
                fontWeight: '500',
              }}
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 3, repeat: Infinity, delay: 1 }}
            >
              AI Status
            </motion.div>
            <div style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#fbbf24',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <motion.span
                animate={{
                  scale: [1, 1.3, 1],
                  boxShadow: [
                    '0 0 0px rgba(251, 191, 36, 0.5)',
                    '0 0 10px rgba(251, 191, 36, 0.8)',
                    '0 0 0px rgba(251, 191, 36, 0.5)'
                  ]
                }}
                transition={{ duration: 1.5, repeat: Infinity }}
                style={{
                  display: 'inline-block',
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#fbbf24',
                }}
              />
              <motion.span
                animate={{ opacity: [0.8, 1, 0.8] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                Online & Ready
              </motion.span>
            </div>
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
              rotate: [0, 15, -15, 0],
              y: [0, -5, 0]
            }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            🤖
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Recent Files Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.5 }}
      >
        {recentFiles.length > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            marginBottom: '24px',
          }}>
            <span style={{
              fontSize: '14px',
              color: 'var(--text-secondary)',
              fontWeight: '500',
            }}>
              {recentFiles.length} file{recentFiles.length !== 1 ? 's' : ''}
            </span>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              style={{ display: 'inline-block', fontSize: '32px' }}
            >
              ⚙️
            </motion.div>
            <p style={{ marginTop: '16px' }}>Loading your files...</p>
          </div>
        ) : recentFiles.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              textAlign: 'center',
              padding: '60px 20px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
              borderRadius: '20px',
              border: '2px dashed var(--border-secondary)',
            }}
          >
            <FaFolder style={{ fontSize: '64px', color: '#667eea', opacity: 0.5, marginBottom: '16px' }} />
            <h3 style={{ fontSize: '20px', color: '#666', margin: '12px 0' }}>No files yet</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>Upload your first file to get started!</p>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowUploadModal(true)}
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                padding: '16px 32px',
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
              Upload Files
            </motion.button>
          </motion.div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '20px',
          }}>
            {recentFiles.map((file, index) => (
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
                  {/* File Icon */}
                  <div style={{
                    background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
                    width: '60px',
                    height: '60px',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '16px',
                  }}>
                    {getFileIcon(file.filename)}
                  </div>

                  {/* File Name */}
                  <h3 style={{
                    fontSize: '16px',
                    fontWeight: '600',
                    color: 'var(--text-primary)',
                    marginBottom: '8px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {file.customName || file.filename}
                  </h3>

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
                      padding: '4px 12px',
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
        )}

        {/* Upload Button (when files exist) */}
        {recentFiles.length > 0 && (
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowUploadModal(true)}
            style={{
              marginTop: '24px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              padding: '16px 32px',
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
            Upload More Files
          </motion.button>
        )}
      </motion.div>

      {/* Bookmarked Files Section */}
      {bookmarkedFiles.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          style={{ marginTop: '48px' }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '24px',
          }}>
            <h3 style={{
              fontSize: '20px',
              fontWeight: '700',
              color: 'var(--text-primary)',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}>
              <FaBookmark style={{ color: '#3498db' }} />
              Bookmarked Files
            </h3>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/dashboard/bookmarks')}
              style={{
                background: 'transparent',
                border: '1px solid var(--border-primary)',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '14px',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontWeight: '500',
              }}
            >
              View All Bookmarks →
            </motion.button>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: '20px',
          }}>
            {bookmarkedFiles.slice(0, 4).map((bookmark, index) => {
              const getFileIcon = (filename) => {
                if (!filename) return <FaFileAlt style={{ fontSize: '32px', color: '#95a5a6' }} />;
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
                  default: return <FaFileAlt style={{ ...iconStyle, color: '#95a5a6' }} />;
                }
              };

              return (
                <motion.div
                  key={bookmark._id}
                  initial={{ opacity: 0, y: 20, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: index * 0.1, type: 'spring', stiffness: 100 }}
                  whileHover={{
                    scale: 1.05,
                    y: -10,
                    boxShadow: '0 20px 40px rgba(52, 152, 219, 0.3)',
                    transition: { duration: 0.2 }
                  }}
                  onClick={() => navigate(`/dashboard/file/${bookmark.fileId}`)}
                  style={{
                    background: 'rgba(52, 152, 219, 0.1)',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid rgba(52, 152, 219, 0.3)',
                    boxShadow: 'var(--shadow-md)',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px',
                  }}>
                    <div style={{
                      background: 'rgba(52, 152, 219, 0.15)',
                      width: '60px',
                      height: '60px',
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      {getFileIcon(bookmark.filename)}
                    </div>

                    <div style={{ textAlign: 'center', width: '100%' }}>
                      <h4 style={{
                        fontSize: '14px',
                        fontWeight: '600',
                        color: 'var(--text-primary)',
                        margin: '0 0 4px 0',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {bookmark.customName || bookmark.filename}
                      </h4>
                      <div style={{
                        fontSize: '11px',
                        color: '#3498db',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '4px',
                      }}>
                        <FaBookmark style={{ fontSize: '10px' }} />
                        Bookmarked
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Pinned Notes Section */}
      {pinnedNotes.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          style={{ marginTop: '48px' }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '24px',
          }}>
            <h3 style={{
              fontSize: '20px',
              fontWeight: '700',
              color: 'var(--text-primary)',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}>
              <FaThumbtack style={{ color: '#f472b6' }} />
              Pinned Notes
            </h3>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/dashboard/notes')}
              style={{
                background: 'transparent',
                border: '1px solid var(--border-primary)',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '14px',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontWeight: '500',
              }}
            >
              View All Notes →
            </motion.button>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '20px',
          }}>
            {pinnedNotes.slice(0, 3).map((note, index) => {
              const getColorStyles = (color) => {
                const colors = {
                  purple: { bg: 'rgba(167, 139, 250, 0.1)', border: 'rgba(167, 139, 250, 0.3)', shadow: 'rgba(167, 139, 250, 0.3)' },
                  pink: { bg: 'rgba(244, 114, 182, 0.1)', border: 'rgba(244, 114, 182, 0.3)', shadow: 'rgba(244, 114, 182, 0.3)' },
                  amber: { bg: 'rgba(251, 191, 36, 0.1)', border: 'rgba(251, 191, 36, 0.3)', shadow: 'rgba(251, 191, 36, 0.3)' },
                  blue: { bg: 'rgba(59, 130, 246, 0.1)', border: 'rgba(59, 130, 246, 0.3)', shadow: 'rgba(59, 130, 246, 0.3)' },
                  green: { bg: 'rgba(34, 197, 94, 0.1)', border: 'rgba(34, 197, 94, 0.3)', shadow: 'rgba(34, 197, 94, 0.3)' },
                  gray: { bg: 'rgba(156, 163, 175, 0.1)', border: 'rgba(156, 163, 175, 0.3)', shadow: 'rgba(156, 163, 175, 0.3)' },
                };
                return colors[color] || colors.purple;
              };

              const colorStyle = getColorStyles(note.color);

              return (
                <motion.div
                  key={note._id}
                  initial={{ opacity: 0, y: 20, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: index * 0.1, type: 'spring', stiffness: 100 }}
                  whileHover={{
                    scale: 1.05,
                    y: -10,
                    boxShadow: `0 20px 40px ${colorStyle.shadow}`,
                    transition: { duration: 0.2 }
                  }}
                  onClick={() => navigate('/dashboard/notes')}
                  style={{
                    background: colorStyle.bg,
                    borderRadius: '16px',
                    padding: '20px',
                    border: `1px solid ${colorStyle.border}`,
                    boxShadow: 'var(--shadow-md)',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: '12px',
                  }}>
                    <h4 style={{
                      fontSize: '16px',
                      fontWeight: '600',
                      color: 'var(--text-primary)',
                      margin: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      flex: 1,
                    }}>
                      {note.title}
                    </h4>
                    <FaThumbtack style={{ color: '#f472b6', fontSize: '14px', flexShrink: 0, marginLeft: '8px' }} />
                  </div>

                  <div
                    style={{
                      fontSize: '14px',
                      color: 'var(--text-secondary)',
                      lineHeight: '1.6',
                      marginBottom: '12px',
                      maxHeight: '80px',
                      overflow: 'hidden',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                    }}
                    dangerouslySetInnerHTML={{ __html: note.content }}
                  />

                  {note.tags && note.tags.length > 0 && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {note.tags.slice(0, 2).map((tag, i) => (
                        <span
                          key={i}
                          style={{
                            fontSize: '11px',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            background: 'var(--bg-tertiary)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          #{tag}
                        </span>
                      ))}
                      {note.tags.length > 2 && (
                        <span style={{
                          fontSize: '11px',
                          padding: '4px 8px',
                          color: 'var(--text-tertiary)',
                        }}>
                          +{note.tags.length - 2}
                        </span>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </motion.div>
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

export default Home;