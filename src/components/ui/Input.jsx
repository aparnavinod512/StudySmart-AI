import React from 'react';
import { motion } from 'framer-motion';
import '../../styles/Input.css';

const Input = ({ icon: Icon, error, ...props }) => {
  return (
    <motion.div
      className="input-wrapper"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className={`input-container ${error ? 'input-error' : ''}`}>
        <input {...props} className="custom-input" />
        {Icon && <Icon className="input-icon" />}
      </div>
      {error && (
        <motion.span
          className="error-message"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {error}
        </motion.span>
      )}
    </motion.div>
  );
};

export default Input;
