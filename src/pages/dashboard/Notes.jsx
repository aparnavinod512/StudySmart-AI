import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaPlus, FaSearch, FaThumbtack, FaTrashAlt, FaCopy, FaEdit } from 'react-icons/fa';
import noteService from '../../api/noteService';
import NoteEditor from '../../components/NoteEditor';

const Notes = () => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showEditor, setShowEditor] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [filterColor, setFilterColor] = useState(null);

  useEffect(() => {
    loadNotes();
  }, [searchQuery, filterColor]);

  const loadNotes = async () => {
    try {
      setLoading(true);
      const filters = {
        search: searchQuery || undefined,
        color: filterColor || undefined,
      };
      const data = await noteService.getNotes(filters);
      setNotes(data.notes || []);
    } catch (error) {
      console.error('Error loading notes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNote = () => {
    setEditingNote(null);
    setShowEditor(true);
  };

  const handleEditNote = (note) => {
    setEditingNote(note);
    setShowEditor(true);
  };

  const handleSaveNote = async (noteData) => {
    try {
      if (editingNote) {
        await noteService.updateNote(editingNote._id, noteData);
      } else {
        await noteService.createNote(noteData);
      }
      setShowEditor(false);
      setEditingNote(null);
      loadNotes();
    } catch (error) {
      console.error('Error saving note:', error);
      throw error;
    }
  };

  const handleDeleteNote = async (noteId) => {
    if (!window.confirm('Are you sure you want to delete this note?')) return;

    try {
      await noteService.deleteNote(noteId);
      loadNotes();
    } catch (error) {
      console.error('Error deleting note:', error);
      alert('Failed to delete note');
    }
  };

  const handleTogglePin = async (noteId) => {
    try {
      const response = await noteService.togglePin(noteId);
      console.log('Pin toggled:', response);
      loadNotes();
    } catch (error) {
      console.error('Error toggling pin:', error);
      alert('Failed to toggle pin: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleDuplicateNote = async (noteId) => {
    try {
      await noteService.duplicateNote(noteId);
      loadNotes();
    } catch (error) {
      console.error('Error duplicating note:', error);
    }
  };

  const getColorStyles = (color) => {
    const colors = {
      purple: { bg: 'rgba(167, 139, 250, 0.1)', border: 'rgba(167, 139, 250, 0.3)', gradient: '#a78bfa' },
      pink: { bg: 'rgba(244, 114, 182, 0.1)', border: 'rgba(244, 114, 182, 0.3)', gradient: '#f472b6' },
      amber: { bg: 'rgba(251, 191, 36, 0.1)', border: 'rgba(251, 191, 36, 0.3)', gradient: '#fbbf24' },
      blue: { bg: 'rgba(59, 130, 246, 0.1)', border: 'rgba(59, 130, 246, 0.3)', gradient: '#3b82f6' },
      green: { bg: 'rgba(34, 197, 94, 0.1)', border: 'rgba(34, 197, 94, 0.3)', gradient: '#22c55e' },
      gray: { bg: 'rgba(156, 163, 175, 0.1)', border: 'rgba(156, 163, 175, 0.3)', gradient: '#9ca3af' },
    };
    return colors[color] || colors.purple;
  };

  const pinnedNotes = notes.filter(n => n.isPinned);
  const unpinnedNotes = notes.filter(n => !n.isPinned);

  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Stats Dashboard */}
      <StatsCards notes={notes} pinnedNotes={pinnedNotes} onCreateNote={handleCreateNote} />

      {/* Search and Filters */}
      <SearchBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filterColor={filterColor}
        setFilterColor={setFilterColor}
        getColorStyles={getColorStyles}
      />

      {/* Notes Grid */}
      {loading ? (
        <LoadingState />
      ) : notes.length === 0 ? (
        <EmptyState onCreateNote={handleCreateNote} />
      ) : (
        <NotesGrid
          pinnedNotes={pinnedNotes}
          unpinnedNotes={unpinnedNotes}
          onEdit={handleEditNote}
          onDelete={handleDeleteNote}
          onTogglePin={handleTogglePin}
          onDuplicate={handleDuplicateNote}
        />
      )}

      {/* Note Editor Modal */}
      <AnimatePresence>
        {showEditor && (
          <NoteEditor
            note={editingNote}
            onSave={handleSaveNote}
            onClose={() => {
              setShowEditor(false);
              setEditingNote(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Stats Cards Component
const StatsCards = ({ notes, pinnedNotes, onCreateNote }) => (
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
    {/* Total Notes Card */}
    <StatCard
      title="Total Notes"
      value={notes.length}
      icon="📝"
      gradient="linear-gradient(135deg, #a78bfa 0%, #f472b6 100%)"
      bgGradient="linear-gradient(135deg, rgba(167, 139, 250, 0.1) 0%, rgba(244, 114, 182, 0.1) 100%)"
      borderColor="rgba(167, 139, 250, 0.2)"
      shadowColor="rgba(167, 139, 250, 0.3)"
      delay={0.1}
    />

    {/* Pinned Notes Card */}
    <StatCard
      title="Pinned Notes"
      value={pinnedNotes.length}
      icon="📌"
      gradient="linear-gradient(135deg, #f472b6 0%, #fbbf24 100%)"
      bgGradient="linear-gradient(135deg, rgba(244, 114, 182, 0.1) 0%, rgba(251, 191, 36, 0.1) 100%)"
      borderColor="rgba(244, 114, 182, 0.2)"
      shadowColor="rgba(244, 114, 182, 0.3)"
      delay={0.2}
    />

    {/* Create Note Card */}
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
      whileTap={{ scale: 0.95 }}
      onClick={onCreateNote}
      style={{
        background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.1) 0%, rgba(167, 139, 250, 0.1) 100%)',
        padding: '24px',
        borderRadius: '20px',
        border: '1px solid rgba(251, 191, 36, 0.2)',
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
          background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.2) 0%, transparent 100%)',
          opacity: 0,
        }}
        whileHover={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      />
      <div style={{ position: 'relative', zIndex: 1 }}>
        <motion.div
          style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '500' }}
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 3, repeat: Infinity, delay: 1 }}
        >
          Quick Create
        </motion.div>
        <motion.div
          style={{ fontSize: '16px', fontWeight: '600', color: '#fbbf24' }}
          animate={{ x: [0, 5, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          New Note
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
          rotate: [0, 90, 0],
          scale: [1, 1.2, 1]
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      >
        ➕
      </motion.div>
    </motion.div>
  </motion.div>
);

// Stat Card Component
const StatCard = ({ title, value, icon, gradient, bgGradient, borderColor, shadowColor, delay }) => (
  <motion.div
    initial={{ opacity: 0, x: -50 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay, type: 'spring', stiffness: 100 }}
    whileHover={{
      scale: 1.05,
      y: -8,
      boxShadow: `0 20px 40px ${shadowColor}`,
      transition: { duration: 0.2 }
    }}
    style={{
      background: bgGradient,
      padding: '24px',
      borderRadius: '20px',
      border: `1px solid ${borderColor}`,
      boxShadow: 'var(--shadow-md)',
      position: 'relative',
      overflow: 'hidden',
    }}
  >
    <motion.div
      style={{
        position: 'absolute',
        inset: 0,
        background: `${bgGradient}`,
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
        {title}
      </motion.div>
      <motion.div
        style={{
          fontSize: '36px',
          fontWeight: '700',
          background: gradient,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        {value}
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
      {icon}
    </motion.div>
  </motion.div>
);

// Search Bar Component
const SearchBar = ({ searchQuery, setSearchQuery, filterColor, setFilterColor, getColorStyles }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.4 }}
    style={{
      background: 'var(--card-gradient)',
      borderRadius: '20px',
      padding: '20px 24px',
      marginBottom: '24px',
      boxShadow: 'var(--shadow-md)',
      border: '1px solid var(--border-primary)',
      display: 'flex',
      gap: '16px',
      alignItems: 'center',
      flexWrap: 'wrap',
    }}
  >
    <div style={{ flex: 1, minWidth: '250px', position: 'relative' }}>
      <FaSearch style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
      <input
        type="text"
        placeholder="Search notes..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        style={{
          width: '100%',
          padding: '12px 16px 12px 44px',
          border: '1px solid var(--border-primary)',
          borderRadius: '12px',
          background: 'var(--input-bg)',
          color: 'var(--text-primary)',
          fontSize: '14px',
          outline: 'none',
        }}
      />
    </div>

    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
      <span style={{ fontSize: '12px', color: 'var(--text-secondary)', marginRight: '4px' }}>Colors:</span>
      {['purple', 'pink', 'amber', 'blue', 'green', 'gray'].map((color) => {
        const colorStyle = getColorStyles(color);
        return (
          <motion.button
            key={color}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setFilterColor(filterColor === color ? null : color)}
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              border: filterColor === color ? `3px solid ${colorStyle.gradient}` : '2px solid var(--border-primary)',
              background: colorStyle.bg,
              cursor: 'pointer',
            }}
          />
        );
      })}
    </div>
  </motion.div>
);

// Loading State Component
const LoadingState = () => (
  <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-secondary)' }}>
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
      style={{ display: 'inline-block', fontSize: '48px' }}
    >
      ⚙️
    </motion.div>
    <p style={{ marginTop: '20px', fontSize: '16px' }}>Loading your notes...</p>
  </div>
);

// Empty State Component
const EmptyState = ({ onCreateNote }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    style={{
      textAlign: 'center',
      padding: '80px 20px',
      background: 'linear-gradient(135deg, rgba(167, 139, 250, 0.1) 0%, rgba(244, 114, 182, 0.1) 100%)',
      borderRadius: '24px',
      border: '2px dashed var(--border-secondary)',
    }}
  >
    <div style={{ fontSize: '80px', marginBottom: '20px' }}>📝</div>
    <h3 style={{ fontSize: '24px', color: 'var(--text-primary)', margin: '16px 0' }}>No notes yet</h3>
    <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginBottom: '32px' }}>
      Start by creating your first note!
    </p>

    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onCreateNote}
      style={{
        background: 'linear-gradient(135deg, #a78bfa 0%, #f472b6 100%)',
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
        boxShadow: '0 4px 20px rgba(167, 139, 250, 0.4)',
      }}
    >
      <FaPlus style={{ fontSize: '18px' }} />
      Create Your First Note
    </motion.button>
  </motion.div>
);

// Notes Grid Component
const NotesGrid = ({ pinnedNotes, unpinnedNotes, onEdit, onDelete, onTogglePin, onDuplicate }) => (
  <>
    {pinnedNotes.length > 0 && (
      <div style={{ marginBottom: '32px' }}>
        <h3 style={{
          fontSize: '18px',
          fontWeight: '600',
          color: 'var(--text-primary)',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <FaThumbtack style={{ color: '#f472b6' }} />
          Pinned Notes
        </h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '20px',
        }}>
          {pinnedNotes.map((note, index) => (
            <NoteCard
              key={note._id}
              note={note}
              index={index}
              onEdit={onEdit}
              onDelete={onDelete}
              onTogglePin={onTogglePin}
              onDuplicate={onDuplicate}
            />
          ))}
        </div>
      </div>
    )}

    {unpinnedNotes.length > 0 && (
      <div>
        {pinnedNotes.length > 0 && (
          <h3 style={{
            fontSize: '18px',
            fontWeight: '600',
            color: 'var(--text-primary)',
            marginBottom: '16px',
          }}>
            All Notes
          </h3>
        )}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '20px',
        }}>
          {unpinnedNotes.map((note, index) => (
            <NoteCard
              key={note._id}
              note={note}
              index={index}
              onEdit={onEdit}
              onDelete={onDelete}
              onTogglePin={onTogglePin}
              onDuplicate={onDuplicate}
            />
          ))}
        </div>
      </div>
    )}
  </>
);

// Note Card Component
const NoteCard = ({ note, index, onEdit, onDelete, onTogglePin, onDuplicate }) => {
  const getColorStyles = (color) => {
    const colors = {
      purple: { bg: 'rgba(167, 139, 250, 0.1)', border: 'rgba(167, 139, 250, 0.3)', shadow: 'rgba(167, 139, 250, 0.3)' },
      pink: { bg: 'rgba(244, 114, 182, 0.1)', border: 'rgba(244, 114, 182, 0.3)', shadow: 'rgba(244, 114, 182, 0.3)' },
      amber: { bg: 'rgba(251, 191, 36, 0.1)', border: 'rgba(251, 191, 36, 0.3)', shadow: 'rgba(251, 191, 36, 0.3)' },
      blue: { bg: 'rgba(59, 130, 246, 0.1)', border: 'rgba(59, 130, 246, 0.3)', shadow: 'rgba(59, 130, 246, 0.3)' },
      green: { bg: 'rgba(34, 197, 94, 0.1)', border: 'rgba(34, 197, 94, 0.3)', shadow: 'rgba(34, 197, 94, 0.3)' },
      gray: { bg: 'rgba(156, 163, 175, 0.1)', border: 'rgba(156, 163, 175, 0.3)', shadow: 'rgba(156, 163, 175, 0.3)' },
    };
    return colors[note.color] || colors.purple;
  };

  const colorStyle = getColorStyles(note.color);

  const tileVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.9 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        delay: index * 0.05,
        type: "spring",
        stiffness: 100,
        damping: 12
      }
    }
  };

  return (
    <motion.div
      variants={tileVariants}
      initial="hidden"
      animate="visible"
      whileHover={{
        scale: 1.05,
        y: -10,
        boxShadow: `0 20px 40px ${colorStyle.shadow}`,
        transition: { duration: 0.2 }
      }}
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
        <h3 onClick={() => onEdit(note)} style={{
          fontSize: '16px',
          fontWeight: '600',
          color: 'var(--text-primary)',
          margin: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          flex: 1,
          cursor: 'pointer',
        }}>
          {note.title}
        </h3>

        <motion.button
          whileHover={{ scale: 1.2 }}
          whileTap={{ scale: 0.9 }}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onTogglePin(note._id);
          }}
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            fontSize: '16px',
            color: note.isPinned ? '#f472b6' : 'var(--text-tertiary)',
            padding: '4px',
            position: 'relative',
            zIndex: 10,
          }}
        >
          <FaThumbtack />
        </motion.button>
      </div>

      <div
        onClick={() => onEdit(note)}
        style={{
          fontSize: '14px',
          color: 'var(--text-secondary)',
          lineHeight: '1.6',
          marginBottom: '16px',
          maxHeight: '100px',
          overflow: 'hidden',
          display: '-webkit-box',
          WebkitLineClamp: 4,
          WebkitBoxOrient: 'vertical',
        }}
        dangerouslySetInnerHTML={{ __html: note.content }}
      />

      {note.tags && note.tags.length > 0 && (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
          {note.tags.slice(0, 3).map((tag, i) => (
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
          {note.tags.length > 3 && (
            <span style={{
              fontSize: '11px',
              padding: '4px 8px',
              color: 'var(--text-tertiary)',
            }}>
              +{note.tags.length - 3}
            </span>
          )}
        </div>
      )}

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTop: '1px solid var(--border-primary)',
        paddingTop: '12px',
      }}>
        <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
          {new Date(note.updatedAt).toLocaleDateString()}
        </span>

        <div style={{ display: 'flex', gap: '8px' }}>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={(e) => {
              e.stopPropagation();
              onEdit(note);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              color: 'var(--text-tertiary)',
              padding: '4px',
            }}
          >
            <FaEdit />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate(note._id);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              color: 'var(--text-tertiary)',
              padding: '4px',
            }}
          >
            <FaCopy />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(note._id);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              color: '#ef4444',
              padding: '4px',
            }}
          >
            <FaTrashAlt />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

export default Notes;
