import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { FaSun, FaMoon } from 'react-icons/fa';
import '../../styles/ThemeSwitcher.css';

const ThemeSwitcher = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <motion.button
      className="theme-switcher"
      onClick={toggleTheme}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      <motion.div
        className="theme-switcher-track"
        animate={{
          backgroundColor: theme === 'light' ? '#cbd5e1' : '#334155'
        }}
        transition={{ duration: 0.3 }}
      >
        <motion.div
          className="theme-switcher-thumb"
          animate={{
            x: theme === 'light' ? 0 : 26
          }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        >
          {theme === 'light' ? (
            <FaSun className="theme-icon sun" />
          ) : (
            <FaMoon className="theme-icon moon" />
          )}
        </motion.div>
      </motion.div>
    </motion.button>
  );
};

export default ThemeSwitcher;
