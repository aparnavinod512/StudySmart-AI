import React from 'react';
import { motion } from 'framer-motion';
import '../../styles/Button.css';

const Button = ({ children, loading, variant = 'primary', ...props }) => {
  return (
    <motion.button
      className={`custom-button button-${variant}`}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.2 }}
      disabled={loading}
      {...props}
    >
      {loading ? (
        <div className="button-loader">
          <motion.div
            className="spinner"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />
        </div>
      ) : (
        children
      )}
    </motion.button>
  );
};

export default Button;
