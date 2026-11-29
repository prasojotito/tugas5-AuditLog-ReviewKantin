import { motion } from 'motion/react';
import { categoryEmoji } from '../utils/stallVisual';

interface Props {
  categories: string[];
  active: string;
  onSelect: (category: string) => void;
}

export function CategoryTiles({ categories, active, onSelect }: Props) {
  if (categories.length === 0) return null;

  const items = [
    { key: '', label: 'Semua Menu', icon: '🍽️' },
    ...categories.map((c) => ({ key: c, label: c, icon: categoryEmoji(c) })),
  ];

  return (
    <div className="category-section" aria-label="Filter kategori kuliner">
      <div className="category-row">
        {items.map((item) => {
          const isActive = active === item.key;
          return (
            <motion.button
              key={item.key || '__all__'}
              type="button"
              className={`category-tile ${isActive ? 'active' : ''}`}
              onClick={() => onSelect(item.key)}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            >
              {isActive && (
                <motion.span
                  layoutId="active-category-pill"
                  className="category-tile-highlight"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span className="category-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="category-label">{item.label}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
