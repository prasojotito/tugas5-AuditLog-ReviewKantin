import { motion } from 'motion/react';

export function StallCardSkeleton({ index = 0 }: { index?: number }) {
  return (
    <motion.div
      className="stall-card skeleton-card"
      aria-hidden="true"
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        duration: 0.45,
        delay: index * 0.07,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <div className="stall-media skeleton">
        <span className="skeleton-pill-badge" />
        <motion.span
          className="skeleton-circle-icon"
          animate={{ scale: [0.95, 1.04, 0.95], opacity: [0.45, 0.75, 0.45] }}
          transition={{ duration: 2.2, repeat: Infinity, delay: index * 0.1, ease: 'easeInOut' }}
        />
      </div>
      <div className="stall-body">
        <div className="skeleton line tall w70" />
        <div className="skeleton line w90" />
        <div className="skeleton-foot-row">
          <div className="skeleton line w40" />
          <div className="skeleton line w30" />
        </div>
      </div>
    </motion.div>
  );
}
