const EMOJI: Record<string, string> = {
  kwetiau: '🍜',
  mie: '🍜',
  mi: '🍜',
  nasi: '🍛',
  bakso: '🥣',
  minuman: '🧋',
  western: '🥩',
  sate: '🍢',
  soto: '🍲',
  ayam: '🍗',
  kopi: '☕',
  jajanan: '🥟',
};

export const categoryEmoji = (category?: string | null): string =>
  (category && EMOJI[category.toLowerCase()]) || '🍽️';

// Warm Nusantara Culinary Editorial gradients (Terracotta, Kunyit, Pandan, Rempah, Kopi)
const GRADIENTS = [
  'linear-gradient(135deg, #F6D5C9 0%, #E79A7D 52%, #C84B31 100%)',
  'linear-gradient(135deg, #FCEAC5 0%, #F0BC5E 52%, #D4841C 100%)',
  'linear-gradient(135deg, #D9EFE4 0%, #74B49B 52%, #2D6A4F 100%)',
  'linear-gradient(135deg, #F4DEC8 0%, #D99B66 52%, #8C4A27 100%)',
  'linear-gradient(135deg, #F9DCE0 0%, #E58C8A 52%, #B23A48 100%)',
  'linear-gradient(135deg, #EAE0D5 0%, #B89B7D 52%, #6F4E37 100%)',
];

export const stallGradient = (id: number): string => GRADIENTS[id % GRADIENTS.length];
