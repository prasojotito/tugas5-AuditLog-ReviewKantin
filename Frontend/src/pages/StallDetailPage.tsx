import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, motion } from 'motion/react';
import { stallsApi } from '../api/stalls';
import { parseApiError, type ParsedError } from '../api/errors';
import { useAuth } from '../context/AuthContext';
import { canDeleteStall, canEditStall } from '../utils/permissions';
import { categoryEmoji, stallGradient } from '../utils/stallVisual';
import { CulinaryLoader } from '../components/CulinaryLoader';
import type { MenuItem, Review, Stall } from '../types';

gsap.registerPlugin(ScrollTrigger);

function formatRupiah(price: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(price);
}

export function StallDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const flash = (location.state as { message?: string } | null)?.message;
  const detailContainerRef = useRef<HTMLDivElement | null>(null);

  const [stallState, setStallState] = useState<{
    key: string;
    status: 'success' | 'error';
    stall: Stall | null;
    error: ParsedError | null;
  } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<ParsedError | null>(null);

  const [menuState, setMenuState] = useState<{
    stallId: string;
    status: 'success' | 'error';
    data: MenuItem[];
  } | null>(null);

  const [reviewState, setReviewState] = useState<{
    stallId: string;
    requestKey: number;
    status: 'success' | 'error';
    data: Review[];
    error: ParsedError | null;
  } | null>(null);
  const [reviewsReloadKey, setReviewsReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    stallsApi
      .get(Number(id))
      .then((data) => {
        if (!cancelled) {
          setStallState({
            key: `${id ?? ''}:${reloadKey}`,
            status: 'success',
            stall: data,
            error: null,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStallState({
            key: `${id ?? ''}:${reloadKey}`,
            status: 'error',
            stall: null,
            error: parseApiError(err),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  useEffect(() => {
    let cancelled = false;

    stallsApi
      .menus(Number(id))
      .then((data) => {
        if (!cancelled) {
          setMenuState({
            stallId: id ?? '',
            status: 'success',
            data,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMenuState({
            stallId: id ?? '',
            status: 'error',
            data: [],
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const stallLoading = stallState?.key !== `${id ?? ''}:${reloadKey}`;
  const error = stallLoading || stallState?.status !== 'error' ? null : stallState.error;
  const stall = stallLoading || stallState?.status !== 'success' ? null : stallState.stall;

  const menusLoading = menuState?.stallId !== (id ?? '');
  const menus = menusLoading ? [] : menuState.data;

  useEffect(() => {
    let cancelled = false;

    stallsApi
      .reviews(Number(id))
      .then((data) => {
        if (!cancelled) {
          setReviewState({
            stallId: id ?? '',
            requestKey: reviewsReloadKey,
            status: 'success',
            data,
            error: null,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setReviewState({
            stallId: id ?? '',
            requestKey: reviewsReloadKey,
            status: 'error',
            data: [],
            error: parseApiError(err),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, reviewsReloadKey]);

  const reviewsLoading =
    reviewState?.stallId !== (id ?? '') || reviewState?.requestKey !== reviewsReloadKey;
  const reviewsError = reviewsLoading || reviewState?.status !== 'error' ? null : reviewState.error;
  const reviews = reviewsLoading || reviewState?.status !== 'success' ? [] : reviewState.data;

  // GSAP ScrollTrigger staggered reveal pada daftar kartu Menu & Ulasan
  useGSAP(
    () => {
      if (stallLoading || !stall) return;

      const items = gsap.utils.toArray<HTMLElement>('.menu-item-card, .review-item');
      if (items.length === 0) return;

      gsap.set(items, { opacity: 0, y: 22, force3D: true });

      const triggers = ScrollTrigger.batch(items, {
        start: 'top 94%',
        once: true,
        fastScrollEnd: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.68,
            stagger: 0.06,
            ease: 'expo.out',
            force3D: true,
            overwrite: 'auto',
            clearProps: 'transform,willChange',
          });
        },
      });

      ScrollTrigger.refresh();

      return () => {
        triggers.forEach((t) => t.kill());
      };
    },
    { scope: detailContainerRef, dependencies: [stallLoading, stall, menus, reviews] },
  );

  const handleDelete = async () => {
    if (!stall) return;
    if (!window.confirm(`Hapus warung "${stall.name}"? Tindakan ini tidak dapat dibatalkan.`)) return;

    setDeleting(true);
    setDeleteError(null);
    try {
      await stallsApi.remove(stall.id);
      navigate('/', { state: { message: `Warung "${stall.name}" berhasil dihapus.` } });
    } catch (err) {
      setDeleteError(parseApiError(err));
      setDeleting(false);
    }
  };

  return (
    <div ref={detailContainerRef} className="stall-detail-page">
      <p className="back-link-row">
        <Link to="/" className="back-pill-link">
          ← Kembali ke katalog warung
        </Link>
      </p>

      {flash && <div className="alert alert-success">{flash}</div>}
      {deleteError && (
        <div className="alert alert-error">
          <strong>Gagal menghapus.</strong> {deleteError.message}
        </div>
      )}

      <AnimatePresence mode="wait">
        {stallLoading && (
          <motion.div
            key="detail-loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <CulinaryLoader
              label="Menyiapkan sajian & ulasan warung..."
              sublabel="Memuat detail warung, daftar menu, dan ulasan pelanggan"
            />
            <div className="detail" aria-hidden="true">
              <div className="detail-media skeleton" />
              <div className="detail-body">
                <div className="skeleton line tall w70" />
                <div className="skeleton line w40" />
                <div className="skeleton line w90" />
                <div className="skeleton line w90" />
              </div>
            </div>
          </motion.div>
        )}

        {!stallLoading && error?.status === 404 && (
          <motion.div
            key="detail-not-found"
            className="card state-box"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="state-emoji" aria-hidden="true">
              😕
            </div>
            <h2>Warung tidak ditemukan</h2>
            <p className="muted">Warung yang Anda cari mungkin telah dihapus atau berpindah lokasi.</p>
            <Link to="/" className="btn btn-outline">
              Lihat semua warung
            </Link>
          </motion.div>
        )}

        {!stallLoading && error && error.status !== 404 && (
          <motion.div
            key="detail-error"
            className="alert alert-error"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p>
              <strong>Gagal memuat detail.</strong> {error.message}
            </p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Coba lagi
            </button>
          </motion.div>
        )}

        {!stallLoading && !error && stall && (
          <motion.article
            key={`stall-detail-${stall.id}`}
            className="detail"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="detail-media" style={{ background: stallGradient(stall.id) }}>
              <div className="detail-media-overlay" />
              <motion.span
                className="detail-emoji"
                aria-hidden="true"
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              >
                {categoryEmoji(stall.category)}
              </motion.span>
            </div>

            <div className="detail-body">
              <div className="detail-title">
                <h1>{stall.name}</h1>
                {stall.isPopular && <span className="chip chip-popular">🔥 Populer</span>}
              </div>

              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Lokasi Kantin</span>
                  <strong>📍 {stall.location || '-'}</strong>
                </div>
                <div className="info-item">
                  <span className="info-label">Kategori Sajian</span>
                  <strong>{stall.category || '-'}</strong>
                </div>
                <div className="info-item">
                  <span className="info-label">Rating Rata-rata</span>
                  <strong className="rating">
                    {stall.reviewCount > 0 ? (
                      <>
                        <span className="rating-star">★</span> {stall.avgRating.toFixed(1)} / 5.0
                      </>
                    ) : (
                      'Belum ada rating'
                    )}
                  </strong>
                </div>
                <div className="info-item">
                  <span className="info-label">Total Ulasan</span>
                  <strong>{stall.reviewCount} ulasan</strong>
                </div>
              </div>

              <div className="detail-desc">
                <h2>Cerita &amp; Ciri Khas Warung</h2>
                <p>{stall.description || 'Belum ada deskripsi khusus untuk warung ini.'}</p>
              </div>

              {/* Daftar Menu (MENU_ITEMS) */}
              <section className="menus-section" aria-labelledby="menus-title">
                <div className="reviews-heading">
                  <div>
                    <h2 id="menus-title">Daftar Menu Sajian</h2>
                    <p className="muted">
                      {menusLoading
                        ? 'Memuat daftar menu...'
                        : `${menus.length} menu tercatat di warung ini`}
                    </p>
                  </div>
                </div>

                {!menusLoading && menus.length === 0 && (
                  <p className="reviews-empty">Belum ada daftar menu yang ditambahkan.</p>
                )}

                {!menusLoading && menus.length > 0 && (
                  <div className="menu-grid">
                    {menus.map((item) => (
                      <motion.div
                        key={item.id}
                        className="menu-item-card"
                        whileHover={{ y: -4 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                      >
                        <div className="menu-item-top">
                          <strong className="menu-item-name">{item.name}</strong>
                          <span
                            className={
                              item.isAvailable
                                ? 'menu-status menu-status-available'
                                : 'menu-status menu-status-soldout'
                            }
                          >
                            {item.isAvailable ? 'Tersedia' : 'Habis'}
                          </span>
                        </div>
                        <div className="menu-item-price">{formatRupiah(item.price)}</div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </section>

              {/* Daftar Ulasan (REVIEWS) */}
              <section className="reviews-section" aria-labelledby="reviews-title">
                <div className="reviews-heading">
                  <div>
                    <h2 id="reviews-title">Ulasan Pelanggan</h2>
                    <p className="muted">
                      {stall.reviewCount} ulasan
                      {stall.reviewCount > 0 && ` · Rating ${stall.avgRating.toFixed(1)} dari 5`}
                    </p>
                  </div>
                </div>

                {reviewsLoading && (
                  <CulinaryLoader
                    compact
                    label="Memuat ulasan pelanggan..."
                  />
                )}

                {!reviewsLoading && reviewsError && (
                  <div className="alert alert-error">
                    <p>Ulasan gagal dimuat. {reviewsError.message}</p>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setReviewsReloadKey((key) => key + 1)}
                    >
                      Coba lagi
                    </button>
                  </div>
                )}

                {!reviewsLoading && !reviewsError && reviews.length === 0 && (
                  <p className="reviews-empty">Belum ada ulasan untuk warung ini.</p>
                )}

                {!reviewsLoading && !reviewsError && reviews.length > 0 && (
                  <div className="review-list">
                    {reviews.map((review) => (
                      <article className="review-item" key={review.id}>
                        <div className="review-avatar" aria-hidden="true">
                          {review.user.name.trim().charAt(0).toUpperCase()}
                        </div>
                        <div className="review-content">
                          <div className="review-topline">
                            <strong>{review.user.name}</strong>
                            <span
                              className="review-rating"
                              aria-label={`Rating ${review.rating} dari 5`}
                            >
                              {'★'.repeat(review.rating)}
                              <span className="review-rating-empty">
                                {'★'.repeat(5 - review.rating)}
                              </span>
                              <span className="review-rating-number"> {review.rating}.0</span>
                            </span>
                          </div>
                          {review.comment ? (
                            <p className="review-comment">{review.comment}</p>
                          ) : (
                            <p className="review-comment muted">Tidak ada komentar.</p>
                          )}
                          <div className="review-meta">
                            {review.createdAt && (
                              <time dateTime={review.createdAt}>
                                {new Date(review.createdAt).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric',
                                })}
                              </time>
                            )}
                            {review.likeCount > 0 && <span>♥ {review.likeCount} suka</span>}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {(canEditStall(user, stall) || canDeleteStall(user)) && (
                <div className="actions">
                  {canEditStall(user, stall) && (
                    <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                      <Link to={`/stalls/${stall.id}/edit`} className="btn btn-primary">
                        Ubah Warung
                      </Link>
                    </motion.div>
                  )}
                  {canDeleteStall(user) && (
                    <motion.button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => void handleDelete()}
                      disabled={deleting}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      {deleting ? 'Menghapus...' : 'Hapus Warung'}
                    </motion.button>
                  )}
                </div>
              )}
            </div>
          </motion.article>
        )}
      </AnimatePresence>
    </div>
  );
}
