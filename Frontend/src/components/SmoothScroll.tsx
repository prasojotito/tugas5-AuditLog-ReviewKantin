import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const { pathname, search } = useLocation();

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    // lerp rendah (0.072) menghasilkan inersia scroll yang jauh lebih halus & buttery
    // dibanding durasi statis pada mouse wheel bertahap maupun trackpad.
    const lenis = new Lenis({
      lerp: 0.072,
      smoothWheel: true,
      wheelMultiplier: 0.88,
      touchMultiplier: 1.2,
      syncTouch: false,
      autoRaf: false,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tickerCallback = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tickerCallback);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Scroll halus ke atas saat berpindah rute atau halaman pagination
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, {
        immediate: false,
        lerp: 0.09,
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    const timer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [pathname, search]);

  return <>{children}</>;
}
