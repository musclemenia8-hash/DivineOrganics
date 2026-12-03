import { useEffect, useRef, useState } from 'react';

interface NetworkInformationLike {
  effectiveType?: string;
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

/**
 * Determines whether the visitor should receive the lightweight mobile / slow-internet
 * H.264 stream (480p ~340–600 KB) instead of the 720p desktop stream (~1.1–2.2 MB).
 */
export function shouldUseLightweightVideo(): boolean {
  if (typeof window === 'undefined') return false;

  const isNarrowViewport = window.matchMedia?.('(max-width: 767px)').matches ?? false;
  const nav = navigator as Navigator & { connection?: NetworkInformationLike };
  const conn = nav.connection;

  if (conn?.saveData) return true;
  if (
    conn?.effectiveType &&
    ['slow-2g', '2g', '3g'].includes(conn.effectiveType.toLowerCase())
  ) {
    return true;
  }

  return isNarrowViewport;
}

/**
 * Resolves the optimal MP4 URL for the current device and network speed.
 * Automatically derives the `_mobile.mp4` sibling when an optimized `_web.mp4` asset is passed
 * and no explicit mobileUrl override is provided.
 */
export function resolveAdaptiveVideoUrl(url?: string, mobileUrl?: string): string {
  if (!url) return '';
  if (!shouldUseLightweightVideo()) return url;

  if (mobileUrl && mobileUrl.trim()) {
    return mobileUrl.trim();
  }

  if (url.startsWith('/assets/optimized/') && url.endsWith('_web.mp4')) {
    return url.replace(/_web\.mp4$/, '_mobile.mp4');
  }

  return url;
}

/**
 * React hook returning whether to prefer the lightweight mobile/slow-connection stream.
 * Responds dynamically to viewport resize and Network Information changes.
 */
export function useLightweightVideo(): boolean {
  const [lightweight, setLightweight] = useState<boolean>(() => shouldUseLightweightVideo());

  useEffect(() => {
    const update = () => setLightweight(shouldUseLightweightVideo());
    const mq = window.matchMedia?.('(max-width: 767px)');
    mq?.addEventListener?.('change', update);

    const nav = navigator as Navigator & { connection?: NetworkInformationLike };
    nav.connection?.addEventListener?.('change', update);

    return () => {
      mq?.removeEventListener?.('change', update);
      nav.connection?.removeEventListener?.('change', update);
    };
  }, []);

  return lightweight;
}

/**
 * Lazy-load hook for below-the-fold videos: stays false until the container scrolls
 * within `rootMargin` of the viewport so offscreen videos never download on homepage load.
 */
export function useInViewOnce(rootMargin = '220px') {
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (inView) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [inView, rootMargin]);

  return { ref, inView };
}
