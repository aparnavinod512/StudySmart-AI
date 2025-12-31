import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FaFilePdf, FaFileWord, FaPaperPlane, FaArrowLeft, FaRobot, FaUser, FaStickyNote, FaBookmark, FaEye, FaTimes } from 'react-icons/fa';
import conversationService from '../../api/conversationService';
import fileService from '../../api/fileService';
import noteService from '../../api/noteService';
import bookmarkService from '../../api/bookmarkService';
import NoteEditor from '../../components/NoteEditor';

const FileChat = () => {
  const { fileId } = useParams();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState('');
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [messageToSave, setMessageToSave] = useState(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [bookmarkId, setBookmarkId] = useState(null);
  const [viewingFile, setViewingFile] = useState(null); // {filename, content}
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    initializeChat();
  }, [fileId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingMessage]);

  useEffect(() => {
    if (conversationId) {
      checkIfBookmarked();
    }
  }, [conversationId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const initializeChat = async () => {
    try {
      setLoading(true);

      // Get file info with full content (including text for combined files)
      const currentFile = await fileService.getFileById(fileId);

      if (!currentFile) {
        alert('File not found');
        navigate('/dashboard/files');
        return;
      }

      setFile(currentFile);

      // Check for existing conversations
      const existingConversations = await conversationService.getConversations(fileId);

      if (existingConversations && existingConversations.length > 0) {
        // Filter conversations with actual messages (not just empty conversations)
        const conversationsWithMessages = existingConversations.filter(conv => conv.messageCount > 0);

        if (conversationsWithMessages.length > 0) {
          // Use the most recent conversation with messages
          const latestConversation = conversationsWithMessages.sort((a, b) =>
            new Date(b.updatedAt) - new Date(a.updatedAt)
          )[0];

          // Get full conversation details
          const conversationDetails = await conversationService.getConversation(latestConversation.conversationId);

          setConversationId(conversationDetails.conversationId);

          // Load previous messages
          const loadedMessages = conversationDetails.messages.map(msg => ({
            role: msg.role,
            content: msg.content,
            timestamp: msg.timestamp || new Date(),
            usedChunks: msg.usedChunks,
          }));

          setMessages(loadedMessages);
        } else {
          // No messages in existing conversations, start new one with welcome message
          const conversation = await conversationService.startConversation(fileId);
          setConversationId(conversation.conversationId);

          setMessages([{
            role: 'assistant',
            content: `Hi! I'm ready to help you with **${currentFile.customName || currentFile.filename}**. What would you like to know about this document?`,
            timestamp: new Date(),
          }]);
        }
      } else {
        // Start new conversation
        const conversation = await conversationService.startConversation(fileId);
        setConversationId(conversation.conversationId);

        // Add welcome message
        setMessages([{
          role: 'assistant',
          content: `Hi! I'm ready to help you with **${currentFile.customName || currentFile.filename}**. What would you like to know about this document?`,
          timestamp: new Date(),
        }]);
      }

    } catch (error) {
      console.error('Error initializing chat:', error);
      alert('Failed to start conversation: ' + (error.response?.data?.message || error.message));
      navigate('/dashboard/files');
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!inputValue.trim() || sending || !conversationId) return;

    const userMessage = inputValue.trim();
    setInputValue('');
    setSending(true);

    // Add user message
    const newUserMessage = {
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, newUserMessage]);

    // Add loading message
    setStreamingMessage('loading');

    try {
      let fullResponse = '';

      await conversationService.chatStream(
        conversationId,
        userMessage,
        // onToken
        (token, fullText) => {
          setStreamingMessage(fullText);
        },
        // onComplete
        (fullText, usedChunks) => {
          fullResponse = fullText;
          setStreamingMessage('');
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: fullText,
            timestamp: new Date(),
            usedChunks,
          }]);
          setSending(false);
        },
        // onError
        (error) => {
          console.error('Streaming error:', error);
          setStreamingMessage('');
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: 'Sorry, I encountered an error. Please try again.',
            timestamp: new Date(),
            error: true,
          }]);
          setSending(false);
        }
      );

    } catch (error) {
      console.error('Error sending message:', error);
      setStreamingMessage('');
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
        error: true,
      }]);
      setSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleSaveToNote = (message) => {
    setMessageToSave(message);
    setShowNoteEditor(true);
  };

  const handleNoteSave = async (noteData) => {
    try {
      // Add linked file information
      const noteToSave = {
        ...noteData,
        linkedFiles: [{
          fileId: file.fileId,
          filename: file.filename,
        }],
        linkedConversations: [{
          conversationId: conversationId,
          type: 'file',
        }],
      };

      await noteService.createNote(noteToSave);
      setShowNoteEditor(false);
      setMessageToSave(null);

      // Show success feedback
      alert('Note saved successfully!');
    } catch (error) {
      console.error('Error saving note:', error);
      alert('Failed to save note: ' + (error.response?.data?.message || error.message));
    }
  };

  const checkIfBookmarked = async () => {
    try {
      const data = await bookmarkService.checkBookmark({
        type: 'fileChat',
        conversationId: conversationId,
      });
      setIsBookmarked(data.isBookmarked);
      if (data.bookmark) {
        setBookmarkId(data.bookmark._id);
      }
    } catch (error) {
      console.error('Error checking bookmark:', error);
    }
  };

  const toggleBookmark = async () => {
    try {
      if (isBookmarked && bookmarkId) {
        await bookmarkService.deleteBookmark(bookmarkId);
        setIsBookmarked(false);
        setBookmarkId(null);
      } else {
        const response = await bookmarkService.createBookmark({
          type: 'fileChat',
          conversationId: conversationId,
          fileId: file.fileId,
          filename: file.filename,
        });
        setIsBookmarked(true);
        setBookmarkId(response.bookmark._id);
      }
    } catch (error) {
      console.error('Error toggling bookmark:', error);
      alert('Failed to toggle bookmark: ' + (error.response?.data?.message || error.message));
    }
  };

  const getFileIcon = (filename) => {
    if (!filename) return <FaFileWord style={{ fontSize: '24px' }} />;
    const ext = filename.split('.').pop().toLowerCase();
    if (ext === 'pdf') return <FaFilePdf style={{ fontSize: '24px', color: '#FF0000' }} />;
    return <FaFileWord style={{ fontSize: '24px', color: '#2B579A' }} />;
  };

  // Extract individual file content from combined text
  const extractFileContent = (filename) => {
    if (!file?.text || !file?.isCombined) return '';

    // The format from backend is:
    // \n\n================================================================================
    // SOURCE FILE X: filename.pdf
    // ================================================================================\n\n
    // {content}

    const separator = '='.repeat(80);
    const searchPattern = `${separator}\nSOURCE FILE`;
    const sections = file.text.split(searchPattern);

    for (let i = 1; i < sections.length; i++) {
      const section = sections[i];
      // Extract filename from the header
      const headerMatch = section.match(/\d+:\s*([^\n]+)\n/);
      if (headerMatch && headerMatch[1].trim() === filename) {
        // Extract content after the second separator line
        const contentStart = section.indexOf('\n' + separator + '\n\n');
        if (contentStart !== -1) {
          let content = section.substring(contentStart + separator.length + 4);
          // Remove content from next file if exists
          const nextFileIndex = content.indexOf('\n\n' + separator);
          if (nextFileIndex !== -1) {
            content = content.substring(0, nextFileIndex);
          }
          return content.trim();
        }
      }
    }
    return 'Content not found for this file.';
  };

  const handleViewFile = (filename) => {
    const content = extractFileContent(filename);
    setViewingFile({ filename, content });
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '80vh',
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
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '20px',
    }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          background: 'var(--card-gradient)',
          borderRadius: '20px',
          padding: '20px 24px',
          marginBottom: '20px',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--border-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/dashboard/files')}
          style={{
            background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
            border: 'none',
            padding: '12px',
            borderRadius: '12px',
            cursor: 'pointer',
            color: '#667eea',
            fontSize: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <FaArrowLeft />
        </motion.button>

        <div style={{
          background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
          width: '50px',
          height: '50px',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {getFileIcon(file?.filename)}
        </div>

        <div style={{ flex: 1 }}>
          <h2 style={{
            fontSize: '20px',
            fontWeight: '700',
            color: 'var(--text-primary)',
            margin: '0 0 4px 0',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            {file?.customName || file?.filename}
          </h2>
          <p style={{
            fontSize: '13px',
            color: 'var(--text-secondary)',
            margin: 0,
          }}>
            {file?.isCombined && file?.sourceFiles?.length > 0 ? (
              <>
                📎 Combined from {file.sourceFiles.length} files: {file.sourceFiles.join(', ')} • {file?.chunkCount} chunks • AI-powered chat
              </>
            ) : (
              <>
                File: {file?.filename} • {file?.chunkCount} chunks • AI-powered chat
              </>
            )}
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={toggleBookmark}
          style={{
            background: isBookmarked
              ? 'rgba(52, 152, 219, 0.2)'
              : 'rgba(52, 152, 219, 0.1)',
            border: 'none',
            padding: '12px',
            borderRadius: '12px',
            cursor: 'pointer',
            color: isBookmarked ? '#3498db' : '#95a5a6',
            fontSize: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s',
          }}
          title={isBookmarked ? 'Remove bookmark' : 'Bookmark this chat'}
        >
          <FaBookmark />
        </motion.button>
      </motion.div>

      {/* Source Files Grid - Only show for combined files */}
      {file?.isCombined && file?.sourceFiles && file.sourceFiles.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: 'var(--card-gradient)',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '20px',
            boxShadow: 'var(--shadow-sm)',
            border: '1px solid var(--border-primary)',
          }}
        >
          <h3 style={{
            fontSize: '14px',
            fontWeight: '600',
            color: 'var(--text-secondary)',
            marginBottom: '16px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}>
            Source Files ({file.sourceFiles.length})
          </h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: '12px',
          }}>
            {file.sourceFiles.map((filename, index) => {
              const getFileIcon = (fname) => {
                const ext = fname.split('.').pop().toLowerCase();
                if (ext === 'pdf') return <FaFilePdf style={{ fontSize: '24px', color: '#FF0000' }} />;
                return <FaFileWord style={{ fontSize: '24px', color: '#2B579A' }} />;
              };

              return (
                <motion.div
                  key={index}
                  whileHover={{ scale: 1.02, y: -2 }}
                  style={{
                    background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
                    border: '1px solid rgba(102, 126, 234, 0.1)',
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    cursor: 'default',
                    transition: 'all 0.2s',
                  }}
                >
                  {/* File Icon */}
                  <div style={{
                    background: 'rgba(102, 126, 234, 0.1)',
                    width: '48px',
                    height: '48px',
                    borderRadius: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    {getFileIcon(filename)}
                  </div>

                  {/* File Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: '13px',
                      fontWeight: '600',
                      color: 'var(--text-primary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      marginBottom: '4px',
                    }} title={filename}>
                      {filename}
                    </div>
                    <div style={{
                      fontSize: '11px',
                      color: 'var(--text-tertiary)',
                    }}>
                      {filename.split('.').pop().toUpperCase()} Document
                    </div>
                  </div>

                  {/* View Button */}
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewFile(filename);
                    }}
                    style={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      border: 'none',
                      padding: '10px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      color: 'white',
                      fontSize: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      boxShadow: '0 2px 8px rgba(102, 126, 234, 0.3)',
                    }}
                    title="View file content"
                  >
                    <FaEye />
                  </motion.button>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Messages Container */}
      <div style={{
        flex: 1,
        background: 'var(--card-gradient)',
        borderRadius: '20px',
        padding: '24px',
        marginBottom: '20px',
        boxShadow: 'var(--shadow-md)',
        border: '1px solid var(--border-primary)',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
      }}>
        <AnimatePresence>
          {messages.map((message, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              style={{
                display: 'flex',
                gap: '12px',
                marginBottom: '20px',
                alignItems: 'flex-start',
              }}
            >
              {/* Avatar */}
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                background: message.role === 'user'
                  ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                  : 'linear-gradient(135deg, rgba(102, 126, 234, 0.15) 0%, rgba(118, 75, 162, 0.15) 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: message.role === 'user' ? 'white' : '#667eea',
                fontSize: '18px',
                flexShrink: 0,
              }}>
                {message.role === 'user' ? <FaUser /> : <FaRobot />}
              </div>

              {/* Message Content */}
              <div style={{
                flex: 1,
                background: message.role === 'user'
                  ? 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)'
                  : 'var(--card-bg)',
                padding: '16px 20px',
                borderRadius: '16px',
                border: message.role === 'user'
                  ? '1px solid rgba(102, 126, 234, 0.2)'
                  : '1px solid var(--border-primary)',
                boxShadow: message.role === 'assistant' ? 'var(--shadow-sm)' : 'none',
              }}>
                <div style={{
                  fontSize: '15px',
                  lineHeight: '1.6',
                  color: 'var(--text-primary)',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}>
                  {message.content.split('**').map((part, i) =>
                    i % 2 === 0 ? part : <strong key={i}>{part}</strong>
                  )}
                </div>
                {message.role === 'assistant' && !message.error && (
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '8px',
                  }}>
                    <div style={{
                      fontSize: '11px',
                      color: 'var(--text-tertiary)',
                    }}>
                      {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => handleSaveToNote(message)}
                      style={{
                        background: 'linear-gradient(135deg, rgba(167, 139, 250, 0.1) 0%, rgba(244, 114, 182, 0.1) 100%)',
                        border: '1px solid rgba(167, 139, 250, 0.3)',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '12px',
                        color: '#a78bfa',
                        fontWeight: '600',
                      }}
                      title="Save to Notes"
                    >
                      <FaStickyNote />
                      Save
                    </motion.button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Streaming Message */}
        {streamingMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              display: 'flex',
              gap: '12px',
              marginBottom: '20px',
              alignItems: 'flex-start',
            }}
          >
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.15) 0%, rgba(118, 75, 162, 0.15) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#667eea',
              fontSize: '18px',
              flexShrink: 0,
            }}>
              <FaRobot />
            </div>

            <div style={{
              flex: 1,
              background: 'var(--card-bg)',
              padding: '16px 20px',
              borderRadius: '16px',
              border: '1px solid var(--border-primary)',
              boxShadow: 'var(--shadow-sm)',
            }}>
              {streamingMessage === 'loading' ? (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  fontSize: '15px',
                  color: '#667eea',
                }}>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    style={{ fontSize: '20px' }}
                  >
                    ⚙️
                  </motion.div>
                  <span>Thinking...</span>
                </div>
              ) : (
                <div style={{
                  fontSize: '15px',
                  lineHeight: '1.6',
                  color: 'var(--text-primary)',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}>
                  {streamingMessage}
                  <motion.span
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    style={{ marginLeft: '2px' }}
                  >
                    ▊
                  </motion.span>
                </div>
              )}
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        style={{
          background: 'var(--card-gradient)',
          borderRadius: '20px',
          padding: '16px 20px',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--border-primary)',
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
        }}
      >
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={handleKeyPress}
          disabled={sending}
          placeholder="Ask a question about this document..."
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            fontSize: '15px',
            color: 'var(--text-primary)',
            padding: '8px 0',
          }}
        />

        <motion.button
          whileHover={{ scale: sending ? 1 : 1.05 }}
          whileTap={{ scale: sending ? 1 : 0.95 }}
          onClick={sendMessage}
          disabled={sending || !inputValue.trim()}
          style={{
            background: sending || !inputValue.trim()
              ? '#ccc'
              : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            padding: '14px 24px',
            borderRadius: '12px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: sending || !inputValue.trim() ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: sending || !inputValue.trim() ? 'none' : '0 4px 15px rgba(102, 126, 234, 0.4)',
          }}
        >
          <FaPaperPlane />
          {sending ? 'Sending...' : 'Send'}
        </motion.button>
      </motion.div>

      {/* Note Editor Modal */}
      <AnimatePresence>
        {showNoteEditor && (
          <NoteEditor
            note={{
              title: `Note from ${file?.filename || 'Chat'}`,
              content: messageToSave?.content || '',
            }}
            onSave={handleNoteSave}
            onClose={() => {
              setShowNoteEditor(false);
              setMessageToSave(null);
            }}
          />
        )}

        {/* File Viewer Modal */}
        {viewingFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setViewingFile(null)}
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
              zIndex: 2000,
              padding: '20px',
            }}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'white',
                borderRadius: '20px',
                padding: '30px',
                maxWidth: '900px',
                width: '100%',
                maxHeight: '85vh',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              }}
            >
              {/* Header */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
                paddingBottom: '20px',
                borderBottom: '2px solid #f0f0f0',
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h2 style={{
                    fontSize: '20px',
                    fontWeight: '700',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    margin: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {viewingFile.filename}
                  </h2>
                  <p style={{
                    fontSize: '13px',
                    color: '#666',
                    margin: '4px 0 0 0',
                  }}>
                    File content preview
                  </p>
                </div>
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setViewingFile(null)}
                  style={{
                    background: 'rgba(102, 126, 234, 0.1)',
                    border: 'none',
                    width: '40px',
                    height: '40px',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#667eea',
                    fontSize: '20px',
                    marginLeft: '16px',
                    flexShrink: 0,
                  }}
                >
                  <FaTimes />
                </motion.button>
              </div>

              {/* Content */}
              <div style={{
                flex: 1,
                overflow: 'auto',
                background: '#f8f9ff',
                borderRadius: '12px',
                padding: '24px',
                border: '1px solid #e0e0e0',
              }}>
                <pre style={{
                  fontFamily: 'monospace',
                  fontSize: '13px',
                  lineHeight: '1.6',
                  color: '#333',
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  wordWrap: 'break-word',
                }}>
                  {viewingFile.content}
                </pre>
              </div>

              {/* Footer */}
              <div style={{
                marginTop: '20px',
                paddingTop: '20px',
                borderTop: '2px solid #f0f0f0',
                textAlign: 'center',
              }}>
                <button
                  onClick={() => setViewingFile(null)}
                  style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    border: 'none',
                    padding: '12px 32px',
                    borderRadius: '10px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
                  }}
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FileChat;