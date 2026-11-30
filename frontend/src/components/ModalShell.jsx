import React, { useEffect } from 'react';
import { motion } from 'motion/react';

const EASE_OUT = [0.23, 1, 0.32, 1];

export default function ModalShell({
  onClose,
  labelledBy,
  maxWidth = 860,
  role = 'dialog',
  children
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: EASE_OUT }}
      onClick={onClose}
    >
      <motion.div
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="modal-card"
        style={{ maxWidth, width: '95vw' }}
        initial={{ opacity: 0, scale: 0.96, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 4 }}
        transition={{ duration: 0.2, ease: EASE_OUT }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
