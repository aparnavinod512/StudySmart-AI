import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaPlus, FaRobot, FaUser, FaPaperPlane, FaTrashAlt, FaComments, FaStickyNote, FaBookmark } from 'react-icons/fa';
import generalChatService from '../../api/generalChatService';
import noteService from '../../api/noteService';
import bookmarkService from '../../api/bookmarkService';
import NoteEditor from '../../components/NoteEditor';

const Chat = () => {
  const [chats, setChats] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState('');
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [messageToSave, setMessageToSave] = useState(null);
  const [bookmarkedChats, setBookmarkedChats] = useState(new Set());
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    loadChats(true);
    loadBookmarks();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingMessage]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadChats = async (shouldLoadFirstChat = false) => {
    try {
      setLoading(true);
      const allChats = await generalChatService.getAllChats();
      setChats(allChats);

      // Load the most recent chat if exists and no current chat is active
      if (shouldLoadFirstChat && allChats.length > 0 && allChats[0].messageCount > 0 && !currentChatId) {
        loadChat(allChats[0].chatId);
      }
    } catch (error) {
      console.error('Error loading chats:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadChat = async (chatId) => {
    try {
      const chatDetails = await generalChatService.getChat(chatId);
      setCurrentChatId(chatDetails.chatId);

      const loadedMessages = chatDetails.messages.map(msg => ({
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp || new Date(),
      }));

      setMessages(loadedMessages);
    } catch (error) {
      console.error('Error loading chat:', error);
      alert('Failed to load chat: ' + (error.response?.data?.message || error.message));
    }
  };

  const createNewChat = async () => {
    try {
      const newChat = await generalChatService.startChat('New Chat');
      setCurrentChatId(newChat.chatId);
      setMessages([]);

      // Reload chats to show the new one (don't auto-load first chat)
      loadChats(false);
    } catch (error) {
      console.error('Error creating chat:', error);
      alert('Failed to create chat: ' + (error.response?.data?.message || error.message));
    }
  };

  const sendMessage = async () => {
    if (!inputValue.trim() || sending) return;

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
      // Create new chat if no current chat and get chatId
      let chatIdToUse = currentChatId;
      if (!chatIdToUse) {
        const newChat = await generalChatService.startChat('New Chat');
        chatIdToUse = newChat.chatId;
        setCurrentChatId(chatIdToUse);
      }

      let fullResponse = '';

      await generalChatService.messageStream(
        chatIdToUse,
        userMessage,
        // onToken
        (token, fullText) => {
          setStreamingMessage(fullText);
        },
        // onComplete
        (fullText, chatTitle) => {
          fullResponse = fullText;
          setStreamingMessage('');
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: fullText,
            timestamp: new Date(),
          }]);
          setSending(false);

          // Update the chat list manually without reloading from server
          setChats(prevChats => {
            const updatedChats = prevChats.map(chat => {
              if (chat.chatId === chatIdToUse) {
                return {
                  ...chat,
                  title: chatTitle || chat.title,
                  lastMessage: fullText.substring(0, 100) + (fullText.length > 100 ? '...' : ''),
                  updatedAt: new Date().toISOString(),
                  messageCount: chat.messageCount + 2, // user + assistant
                };
              }
              return chat;
            });

            // If this is a new chat not in the list, add it
            if (!prevChats.find(c => c.chatId === chatIdToUse)) {
              updatedChats.unshift({
                chatId: chatIdToUse,
                title: chatTitle || 'New Chat',
                lastMessage: fullText.substring(0, 100) + (fullText.length > 100 ? '...' : ''),
                updatedAt: new Date().toISOString(),
                createdAt: new Date().toISOString(),
                messageCount: 2,
              });
            } else {
              // Sort by updatedAt
              updatedChats.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
            }

            return updatedChats;
          });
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

  const deleteChat = async (chatId, e) => {
    e.stopPropagation();

    if (!window.confirm('Are you sure you want to delete this chat?')) return;

    try {
      await generalChatService.deleteChat(chatId);

      // If deleted chat was the current one, clear it
      if (currentChatId === chatId) {
        setCurrentChatId(null);
        setMessages([]);
      }

      // Reload chats (don't auto-load first chat)
      loadChats(false);
    } catch (error) {
      console.error('Error deleting chat:', error);
      alert('Failed to delete chat: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleSaveToNote = (message) => {
    setMessageToSave(message);
    setShowNoteEditor(true);
  };

  const handleNoteSave = async (noteData) => {
    try {
      // Add linked conversation information
      const noteToSave = {
        ...noteData,
        linkedConversations: [{
          conversationId: currentChatId,
          type: 'general',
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

  const loadBookmarks = async () => {
    try {
      const data = await bookmarkService.getBookmarks({ type: 'generalChat' });
      const chatIds = new Set(data.bookmarks.map(b => b.chatId));
      setBookmarkedChats(chatIds);
    } catch (error) {
      console.error('Error loading bookmarks:', error);
    }
  };

  const toggleBookmark = async (chat, e) => {
    e.stopPropagation();

    try {
      const isBookmarked = bookmarkedChats.has(chat.chatId);

      if (isBookmarked) {
        const data = await bookmarkService.getBookmarks({ type: 'generalChat' });
        const bookmark = data.bookmarks.find(b => b.chatId === chat.chatId);
        if (bookmark) {
          await bookmarkService.deleteBookmark(bookmark._id);
          setBookmarkedChats(prev => {
            const newSet = new Set(prev);
            newSet.delete(chat.chatId);
            return newSet;
          });
        }
      } else {
        await bookmarkService.createBookmark({
          type: 'generalChat',
          chatId: chat.chatId,
          chatTitle: chat.title,
        });
        setBookmarkedChats(prev => new Set([...prev, chat.chatId]));
      }
    } catch (error) {
      console.error('Error toggling bookmark:', error);
      alert('Failed to toggle bookmark: ' + (error.response?.data?.message || error.message));
    }
  };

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
      display: 'grid',
      gridTemplateColumns: '300px 1fr',
      gap: '20px',
      height: '100%',
      maxWidth: '1400px',
      margin: '0 auto',
      padding: '20px',
    }}>
      {/* Chat History Sidebar */}
      <div style={{
        background: 'var(--bg-primary)',
        borderRadius: '20px',
        padding: '20px',
        boxShadow: 'var(--shadow-md)',
        border: '1px solid var(--border-primary)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        maxHeight: 'calc(100vh - 200px)',
        overflow: 'hidden',
      }}>
        {/* New Chat Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={createNewChat}
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            padding: '14px 20px',
            borderRadius: '12px',
            fontSize: '15px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            justifyContent: 'center',
            boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
          }}
        >
          <FaPlus />
          New Chat
        </motion.button>

        {/* Chat List */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}>
          {chats.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              color: 'var(--text-tertiary)',
              fontSize: '14px',
            }}>
              <FaComments style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.3 }} />
              <p>No chats yet.<br />Start a new conversation!</p>
            </div>
          ) : (
            <AnimatePresence>
              {chats.map((chat, index) => (
                <motion.div
                  key={chat.chatId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => loadChat(chat.chatId)}
                  style={{
                    background: currentChatId === chat.chatId
                      ? 'var(--bg-secondary)'
                      : 'var(--card-bg)',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    border: currentChatId === chat.chatId
                      ? '2px solid var(--accent-primary)'
                      : '1px solid var(--border-primary)',
                    transition: 'all 0.2s ease',
                    position: 'relative',
                  }}
                  whileHover={{
                    scale: 1.02,
                    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.2)',
                  }}
                >
                  <div style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: 'var(--text-primary)',
                    marginBottom: '4px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {chat.title}
                  </div>
                  <div style={{
                    fontSize: '12px',
                    color: 'var(--text-secondary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    marginBottom: '4px',
                  }}>
                    {chat.lastMessage}
                  </div>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                      {formatDate(chat.updatedAt)}
                    </span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <motion.button
                        whileHover={{ scale: 1.2 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={(e) => toggleBookmark(chat, e)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: bookmarkedChats.has(chat.chatId) ? '#3498db' : '#95a5a6',
                          cursor: 'pointer',
                          fontSize: '14px',
                          padding: '4px',
                        }}
                        title={bookmarkedChats.has(chat.chatId) ? 'Remove bookmark' : 'Bookmark chat'}
                      >
                        <FaBookmark />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.2 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={(e) => deleteChat(chat.chatId, e)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#e74c3c',
                          cursor: 'pointer',
                          fontSize: '14px',
                          padding: '4px',
                        }}
                      >
                        <FaTrashAlt />
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--card-gradient)',
        borderRadius: '20px',
        padding: '24px',
        boxShadow: 'var(--shadow-md)',
        border: '1px solid var(--border-primary)',
        maxHeight: 'calc(100vh - 200px)',
      }}>
        {/* Messages Container */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          marginBottom: '20px',
          display: 'flex',
          flexDirection: 'column',
        }}>
          {messages.length === 0 && !currentChatId ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: 'var(--text-secondary)',
              textAlign: 'center',
            }}>
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
              >
                <FaRobot style={{ fontSize: '80px', color: '#667eea', marginBottom: '20px' }} />
                <p style={{ fontSize: '18px', color: 'var(--text-secondary)', marginTop: '20px' }}>
                  Ask me anything! I'm here to help.
                </p>
              </motion.div>
            </div>
          ) : (
            <>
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
                        {message.content}
                      </div>
                      {message.role === 'assistant' && !message.error && (
                        <div style={{
                          display: 'flex',
                          justifyContent: 'flex-end',
                          marginTop: '8px',
                        }}>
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
            </>
          )}
        </div>

        {/* Input Area */}
        <div style={{
          background: 'var(--card-bg)',
          borderRadius: '16px',
          padding: '12px 16px',
          border: '1px solid rgba(102, 126, 234, 0.2)',
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
        }}>
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={sending}
            placeholder="Type your message..."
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
              padding: '12px 20px',
              borderRadius: '10px',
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
            Send
          </motion.button>
        </div>
      </div>

      {/* Note Editor Modal */}
      <AnimatePresence>
        {showNoteEditor && (
          <NoteEditor
            note={{
              title: 'Note from General Chat',
              content: messageToSave?.content || '',
            }}
            onSave={handleNoteSave}
            onClose={() => {
              setShowNoteEditor(false);
              setMessageToSave(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Chat;
