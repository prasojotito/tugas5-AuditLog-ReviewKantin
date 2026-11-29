import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { canEditStall } from '../utils/permissions';
import { categoryEmoji, stallGradient } from '../utils/stallVisual';
import type { Stall } from '../types';

export function StallCard({ stall }: { stall: Stall }) {
  const { user } = useAuth();
  const editable = canEditStall(user, stall);

  return (
    <div className="stall-card-reveal">
      <motion.article
        className="stall-card"
        whileHover={{ y: -5 }}
        whileTap={{ scale: 0.985 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
      >
        <Link
          to={`/stalls/${stall.id}`}
          className="stall-media"
          style={{ background: stallGradient(stall.id) }}
          aria-label={`Lihat detail ${stall.name}`}
        >
          <div className="stall-media-overlay" />
          {stall.isPopular && (
            <span className="chip chip-popular">
              <span aria-hidden="true">🔥</span> Populer
            </span>
          )}
          {stall.category && <span className="chip chip-category">{stall.category}</span>}
          <motion.span
            className="stall-emoji"
            aria-hidden="true"
            whileHover={{ scale: 1.1, rotate: -4 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
          >
            {categoryEmoji(stall.category)}
          </motion.span>
        </Link>

        <div className="stall-body">
          <div className="stall-location-line">
            <span aria-hidden="true">📍</span>
            <span>{stall.location || 'Kantin Kampus'}</span>
          </div>

          <h3 className="stall-name">
            <Link to={`/stalls/${stall.id}`}>{stall.name}</Link>
          </h3>

          <p className="stall-meta">
            {stall.description?.trim() ||
              [stall.category, stall.location].filter(Boolean).join(' · ') ||
              'Sajian kuliner hangat favorit mahasiswa kampus.'}
          </p>

          <div className="stall-foot">
            <span className={stall.reviewCount > 0 ? 'rating' : 'rating rating-none'}>
              {stall.reviewCount > 0 ? (
                <>
                  <span className="rating-star" aria-hidden="true">
                    ★
                  </span>{' '}
                  <span>{stall.avgRating.toFixed(1)}</span>
                  <span className="muted"> · {stall.reviewCount} ulasan</span>
                </>
              ) : (
                'Belum ada rating'
              )}
            </span>
            {editable ? (
              <Link to={`/stalls/${stall.id}/edit`} className="link-small">
                Ubah →
              </Link>
            ) : (
              <Link to={`/stalls/${stall.id}`} className="link-small">
                Detail →
              </Link>
            )}
          </div>
        </div>
      </motion.article>
    </div>
  );
}
