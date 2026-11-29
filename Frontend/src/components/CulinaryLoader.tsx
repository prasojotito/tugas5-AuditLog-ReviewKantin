import { motion } from 'motion/react';

interface CulinaryLoaderProps {
  label?: string;
  sublabel?: string;
  compact?: boolean;
}

export function CulinaryLoader({
  label = 'Menyiapkan daftar warung hangat...',
  sublabel = 'Meracik aroma rempah & ulasan terbaru dari kantin kampus',
  compact = false,
}: CulinaryLoaderProps) {
  const steamPaths = [
    'M22 26 C19 20, 25 14, 21 8',
    'M32 24 C29 17, 35 11, 31 5',
    'M42 26 C39 20, 45 14, 41 8',
  ];

  return (
    <motion.div
      className={`culinary-loader ${compact ? 'culinary-loader-compact' : ''}`}
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      <div className="culinary-bowl-wrap" aria-hidden="true">
        <svg
          className="culinary-bowl-svg"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Uap hangat yang melambai organik */}
          {steamPaths.map((d, idx) => (
            <motion.path
              key={idx}
              d={d}
              stroke="var(--primary)"
              strokeWidth="2.4"
              strokeLinecap="round"
              initial={{ pathLength: 0.2, opacity: 0, y: 4 }}
              animate={{
                pathLength: [0.25, 1, 0.35],
                opacity: [0.2, 0.85, 0.15],
                y: [3, -3, 3],
              }}
              transition={{
                duration: 2.1,
                repeat: Infinity,
                delay: idx * 0.32,
                ease: 'easeInOut',
              }}
            />
          ))}

          {/* Sumpit & aksen rempah */}
          <motion.line
            x1="14"
            y1="30"
            x2="52"
            y2="25"
            stroke="var(--accent)"
            strokeWidth="2.2"
            strokeLinecap="round"
            animate={{ rotate: [-1.5, 1.5, -1.5] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Mangkuk keramik hangat */}
          <motion.path
            d="M11 33 H53 C53 45.5 43.8 53 32 53 C20.2 53 11 45.5 11 33 Z"
            fill="url(#bowlGrad)"
            stroke="var(--primary-dark)"
            strokeWidth="2.2"
            strokeLinejoin="round"
            animate={{ scale: [1, 1.025, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <path
            d="M8.5 33 H55.5"
            stroke="var(--primary-dark)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M23 55.5 H41"
            stroke="var(--primary-dark)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          <defs>
            <linearGradient id="bowlGrad" x1="11" y1="33" x2="53" y2="53" gradientUnits="userSpaceOnUse">
              <stop stopColor="#E59F27" />
              <stop offset="0.55" stopColor="#C84B31" />
              <stop offset="1" stopColor="#9E351E" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="culinary-loader-copy">
        <p className="culinary-loader-title">{label}</p>
        {!compact && <p className="culinary-loader-sub">{sublabel}</p>}
      </div>
    </motion.div>
  );
}
