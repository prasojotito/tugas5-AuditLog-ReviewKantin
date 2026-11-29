import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, motion } from 'motion/react';
import { stallsApi } from '../api/stalls';
import { parseApiError, type ParsedError } from '../api/errors';
import { StallCard } from '../components/StallCard';
import { StallCardSkeleton } from '../components/StallCardSkeleton';
import { CulinaryLoader } from '../components/CulinaryLoader';
import { CategoryTiles } from '../components/CategoryTiles';
import { Pagination } from '../components/Pagination';
import type { Pagination as PaginationMeta, Stall } from '../types';

gsap.registerPlugin(ScrollTrigger);

const PAGE_SIZE = 8;

interface StallsFetchState {
  key: string;
  stalls: Stall[];
  meta: PaginationMeta | null;
  error: ParsedError | null;
}

export function HomePage() {
  const location = useLocation();
  const flash = (location.state as { message?: string } | null)?.message;
  const pageContainerRef = useRef<HTMLDivElement | null>(null);

  // Pencarian, kategori, dan halaman disimpan di URL.
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const category = params.get('kategori') ?? '';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [searchDraft, setSearchDraft] = useState<{ syncedUrlSearch: string; value: string }>({
    syncedUrlSearch: search,
    value: search,
  });
  const searchInput =
    searchDraft.syncedUrlSearch === search ? searchDraft.value : search;

  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${search}|${category}|${page}|${reloadKey}`;

  const [fetchState, setFetchState] = useState<StallsFetchState | null>(null);
  const [everyStall, setEveryStall] = useState<Stall[]>([]);

  useEffect(() => {
    stallsApi
      .list({ limit: 100 })
      .then(({ data }) => setEveryStall(data))
      .catch(() => {
        /* bagian pelengkap, kegagalannya tidak perlu ditampilkan */
      });
  }, [reloadKey]);

  useEffect(() => {
    let cancelled = false;

    stallsApi
      .list({
        search: search || undefined,
        category: category || undefined,
        page,
        limit: PAGE_SIZE,
      })
      .then((res) => {
        if (cancelled) return;
        setFetchState({
          key: requestKey,
          stalls: res.data,
          meta: res.meta,
          error: null,
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setFetchState({
            key: requestKey,
            stalls: [],
            meta: null,
            error: parseApiError(err),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [search, category, page, reloadKey, requestKey]);

  const loading = fetchState?.key !== requestKey;
  const stalls = loading ? [] : (fetchState?.stalls ?? []);
  const meta = loading ? null : (fetchState?.meta ?? null);
  const error = loading ? null : (fetchState?.error ?? null);

  const categories = Array.from(
    new Set(everyStall.map((s) => s.category).filter((c): c is string => Boolean(c))),
  ).sort();
  const popular = everyStall.filter((s) => s.isPopular);

  const isFiltering = search !== '' || category !== '';
  const showPopular = !isFiltering && page === 1 && popular.length > 0;

  // GSAP ScrollTrigger: kartu katalog muncul satu per satu secara mulus saat di-scroll
  useGSAP(
    () => {
      if (loading || stalls.length === 0) return;

      const cards = gsap.utils.toArray<HTMLElement>('.stall-card-reveal');
      if (cards.length === 0) return;

      gsap.set(cards, { opacity: 0, y: 28, force3D: true });

      const triggers = ScrollTrigger.batch(cards, {
        start: 'top 94%',
        once: true,
        fastScrollEnd: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.72,
            stagger: 0.065,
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
    { scope: pageContainerRef, dependencies: [loading, stalls, showPopular] },
  );

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === null || value === '') next.delete(key);
      else next.set(key, value);
    });
    setParams(next);
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    update({ q: searchInput.trim(), page: null });
  };

  const handleCategory = (value: string) => update({ kategori: value, page: null });

  const handlePage = (p: number) => {
    update({ page: p === 1 ? null : String(p) });
  };

  const handleReset = () => {
    setSearchDraft({ syncedUrlSearch: '', value: '' });
    setParams(new URLSearchParams());
  };

  return (
    <div ref={pageContainerRef} className="home-page">
      <motion.section
        className="hero"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="hero-badge-row">
          <span className="hero-kicker">✦ Eksplorasi Rasa Kampus</span>
          <span className="hero-kicker-dot" aria-hidden="true">
            •
          </span>
          <span className="hero-kicker-sub">Hangat · Jujur · Terkurasi Mahasiswa</span>
        </div>
        <h1>Mau makan apa di kantin hari ini?</h1>
        <p>
          Temukan warung favorit di sekitar fakultas, intip daftar menu, dan baca ulasan jujur dari
          komunitas mahasiswa.
        </p>
        <form className="hero-search" onSubmit={handleSearch} role="search">
          <span className="hero-search-icon" aria-hidden="true">
            🔍
          </span>
          <input
            type="search"
            placeholder="Cari nama warung, soto, kwetiau, bakso..."
            value={searchInput}
            onChange={(e) =>
              setSearchDraft({ syncedUrlSearch: search, value: e.target.value })
            }
            aria-label="Cari warung"
          />
          <motion.button
            type="submit"
            className="btn btn-primary"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            Cari Rasa
          </motion.button>
        </form>
      </motion.section>

      <AnimatePresence>
        {flash && (
          <motion.div
            className="alert alert-success"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {flash}
          </motion.div>
        )}
      </AnimatePresence>

      <CategoryTiles categories={categories} active={category} onSelect={handleCategory} />

      {showPopular && (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="section-eyebrow">Pilihan Terfavorit</span>
              <h2>Warung Populer Minggu Ini</h2>
            </div>
          </div>
          <div className="h-scroll">
            {popular.map((s) => (
              <StallCard key={`pop-${s.id}`} stall={s} />
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <div>
            <span className="section-eyebrow">Katalog Kantin</span>
            <h2>
              {isFiltering ? 'Hasil Pencarian' : 'Semua Warung'}
              {meta && !loading && <span className="muted count"> · {meta.total} warung</span>}
            </h2>
          </div>
          <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
            <Link to="/stalls/new" className="btn btn-primary btn-sm">
              + Tambah Warung
            </Link>
          </motion.div>
        </div>

        {isFiltering && (
          <p className="filter-info muted">
            {search && (
              <>
                Kata kunci: <strong>“{search}”</strong>{' '}
              </>
            )}
            {category && (
              <>
                Kategori: <strong>{category}</strong>{' '}
              </>
            )}
            <button type="button" className="link-btn" onClick={handleReset}>
              Hapus filter
            </button>
          </p>
        )}

        <AnimatePresence mode="wait">
          {loading && (
            <motion.div
              key="catalog-loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <CulinaryLoader
                label="Menyiapkan daftar warung hangat..."
                sublabel="Mengambil katalog kuliner & rating terbaru dari kantin kampus"
              />
              <div className="stall-grid">
                {Array.from({ length: PAGE_SIZE }, (_, i) => (
                  <StallCardSkeleton key={i} index={i} />
                ))}
              </div>
            </motion.div>
          )}

          {!loading && error && (
            <motion.div
              key="catalog-error"
              className="alert alert-error"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <p>
                <strong>Gagal memuat data.</strong> {error.message}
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

          {!loading && !error && stalls.length === 0 && (
            <motion.div
              key="catalog-empty"
              className="card state-box"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
            >
              <div className="state-emoji" aria-hidden="true">
                🍲
              </div>
              <h3>Belum ada warung yang ditemukan</h3>
              <p className="muted">
                {isFiltering
                  ? 'Tidak ada warung yang cocok dengan kata kunci atau kategori yang dipilih.'
                  : 'Belum ada data warung di kantin saat ini.'}
              </p>
              {isFiltering && (
                <button type="button" className="btn btn-outline" onClick={handleReset}>
                  Reset Pencarian
                </button>
              )}
            </motion.div>
          )}

          {!loading && !error && stalls.length > 0 && (
            <motion.div
              key={`catalog-grid-${requestKey}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <div className="stall-grid">
                {stalls.map((s) => (
                  <StallCard key={s.id} stall={s} />
                ))}
              </div>
              {meta && <Pagination meta={meta} onPageChange={handlePage} />}
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
