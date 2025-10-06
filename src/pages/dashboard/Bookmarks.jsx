import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBookmark, FaFile, FaComments, FaTrashAlt, FaFilePdf, FaFileWord, FaFileExcel, FaFilePowerpoint, FaFileAlt } from 'react-icons/fa';
import bookmarkService from '../../api/bookmarkService';

const Bookmarks = () => {
  const navigate = useNavigate();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('all');

  useEffect(() => {
    loadBookmarks();
  }, []);

  const loadBookmarks = async () => {
    try {
      setLoading(true);
      const data = await bookmarkService.getBookmarks();
      setBookmarks(data.bookmarks || []);
    } catch (error) {
      console.error('Error loading bookmarks:', error);
      alert('Failed to load bookmarks: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const deleteBookmark = async (bookmarkId) => {
    if (!window.confirm('Are you sure you want to remove this bookmark?')) return;

    try {
      await bookmarkService.deleteBookmark(bookmarkId);
      setBookmarks(prev => prev.filter(b => b._id !== bookmarkId));
    } catch (error) {
      console.error('Error deleting bookmark:', error);
      alert('Failed to delete bookmark: ' + (error.response?.data?.message || error.message));
    }
  };

  const getFileIcon = (filename) => {
    if (!filename) return <FaFileAlt />;
    const ext = filename.split('.').pop().toLowerCase();

    switch (ext) {
      case 'pdf':
        return <FaFilePdf style={{ color: '#FF0000' }} />;
      case 'doc':
      case 'docx':
        return <FaFileWord style={{ color: '#2B579A' }} />;
      case 'xls':
      case 'xlsx':
        return <FaFileExcel style={{ color: '#217346' }} />;
      case 'ppt':
      case 'pptx':
        return <FaFilePowerpoint style={{ color: '#D24726' }} />;
      default:
        return <FaFileAlt />;
    }
  };

  const handleBookmarkClick = (bookmark) => {
    if (bookmark.type === 'file') {
      navigate(`/dashboard/chat/${bookmark.fileId}`);
    } else if (bookmark.type === 'fileChat') {
      navigate(`/dashboard/chat/${bookmark.fileId}`);
    } else if (bookmark.type === 'generalChat') {
      navigate('/dashboard/chat');
    }
  };

  const getTypeLabel = (type) => {
    switch (type) {
      case 'file':
        return 'File';
      case 'fileChat':
        return 'File Chat';
      case 'generalChat':
        return 'General Chat';
      default:
        return type;
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'file':
        return '#3498db';
      case 'fileChat':
        return '#9b59b6';
      case 'generalChat':
        return '#667eea';
      default:
        return '#95a5a6';
    }
  };

  const filteredBookmarks = selectedType === 'all'
    ? bookmarks
    : bookmarks.filter(b => b.type === selectedType);

  const bookmarkCounts = {
    all: bookmarks.length,
    file: bookmarks.filter(b => b.type === 'file').length,
    fileChat: bookmarks.filter(b => b.type === 'fileChat').length,
    generalChat: bookmarks.filter(b => b.type === 'generalChat').length,
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        color: 'var(--text-secondary)',
      }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          style={{ fontSize: '48px' }}
        >
          ⚙️
        </motion.div>
      </div>
    );
  }

  return (
    <div style={{
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '20px',
    }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ marginBottom: '32px' }}
      >
        <h2 style={{
          fontSize: '32px',
          fontWeight: '700',
          color: 'var(--text-primary)',
          marginBottom: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
        }}>
          <FaBookmark style={{ color: '#3498db' }} />
          Bookmarks
        </h2>
        <p style={{
          fontSize: '16px',
          color: 'var(--text-secondary)',
          margin: 0,
        }}>
          View and manage all your bookmarked items
        </p>
      </motion.div>

      {/* Filter Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '32px',
          flexWrap: 'wrap',
        }}
      >
        {[
          { key: 'all', label: 'All', icon: FaBookmark },
          { key: 'file', label: 'Files', icon: FaFile },
          { key: 'fileChat', label: 'File Chats', icon: FaComments },
          { key: 'generalChat', label: 'General Chats', icon: FaComments },
        ].map(({ key, label, icon: Icon }) => (
          <motion.button
            key={key}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setSelectedType(key)}
            style={{
              background: selectedType === key
                ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                : 'var(--card-bg)',
              color: selectedType === key ? 'white' : 'var(--text-primary)',
              border: selectedType === key ? 'none' : '1px solid var(--border-primary)',
              padding: '12px 24px',
              borderRadius: '12px',
              fontSize: '15px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: selectedType === key ? '0 4px 15px rgba(102, 126, 234, 0.4)' : 'none',
              transition: 'all 0.2s',
            }}
          >
            <Icon />
            {label}
            <span style={{
              background: selectedType === key ? 'rgba(255, 255, 255, 0.2)' : 'rgba(102, 126, 234, 0.1)',
              padding: '2px 8px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: '700',
            }}>
              {bookmarkCounts[key]}
            </span>
          </motion.button>
        ))}
      </motion.div>

      {/* Bookmarks Grid */}
      {filteredBookmarks.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          style={{
            textAlign: 'center',
            padding: '80px 20px',
            background: 'var(--card-gradient)',
            borderRadius: '20px',
            border: '1px solid var(--border-primary)',
          }}
        >
          <FaBookmark style={{
            fontSize: '64px',
            color: 'var(--text-tertiary)',
            opacity: 0.3,
            marginBottom: '20px',
          }} />
          <p style={{
            fontSize: '18px',
            color: 'var(--text-secondary)',
            margin: 0,
          }}>
            {selectedType === 'all'
              ? 'No bookmarks yet. Start bookmarking items to see them here!'
              : `No ${getTypeLabel(selectedType).toLowerCase()} bookmarks yet.`}
          </p>
        </motion.div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '20px',
        }}>
          <AnimatePresence>
            {filteredBookmarks.map((bookmark, index) => (
              <motion.div
                key={bookmark._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{
                  scale: 1.02,
                  boxShadow: '0 8px 30px rgba(102, 126, 234, 0.2)',
                  y: -4,
                }}
                onClick={() => handleBookmarkClick(bookmark)}
                style={{
                  background: 'var(--card-gradient)',
                  borderRadius: '16px',
                  padding: '20px',
                  border: '1px solid var(--border-primary)',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  position: 'relative',
                }}
              >
                {/* Type Badge */}
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  background: getTypeColor(bookmark.type) + '20',
                  color: getTypeColor(bookmark.type),
                  padding: '4px 12px',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                }}>
                  {getTypeLabel(bookmark.type)}
                </div>

                {/* Icon and Title */}
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  marginBottom: '12px',
                  marginTop: '8px',
                }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: 'rgba(52, 152, 219, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    color: '#3498db',
                    flexShrink: 0,
                  }}>
                    {bookmark.type === 'file' || bookmark.type === 'fileChat'
                      ? getFileIcon(bookmark.filename)
                      : <FaComments />}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{
                      fontSize: '16px',
                      fontWeight: '700',
                      color: 'var(--text-primary)',
                      margin: '0 0 4px 0',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}>
                      {bookmark.filename || bookmark.chatTitle || 'Untitled'}
                    </h3>
                    <p style={{
                      fontSize: '12px',
                      color: 'var(--text-tertiary)',
                      margin: 0,
                    }}>
                      {new Date(bookmark.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>

                {/* Notes Preview */}
                {bookmark.notes && (
                  <p style={{
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    margin: '0 0 12px 0',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                  }}>
                    {bookmark.notes}
                  </p>
                )}

                {/* Tags */}
                {bookmark.tags && bookmark.tags.length > 0 && (
                  <div style={{
                    display: 'flex',
                    gap: '6px',
                    flexWrap: 'wrap',
                    marginBottom: '12px',
                  }}>
                    {bookmark.tags.map((tag, i) => (
                      <span
                        key={i}
                        style={{
                          background: 'rgba(102, 126, 234, 0.1)',
                          color: '#667eea',
                          padding: '4px 8px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: '600',
                        }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Delete Button */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  paddingTop: '8px',
                  borderTop: '1px solid var(--border-primary)',
                }}>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteBookmark(bookmark._id);
                    }}
                    style={{
                      background: 'rgba(231, 76, 60, 0.1)',
                      border: 'none',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      color: '#e74c3c',
                      fontSize: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: '600',
                    }}
                    title="Remove bookmark"
                  >
                    <FaTrashAlt />
                    Remove
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default Bookmarks;
