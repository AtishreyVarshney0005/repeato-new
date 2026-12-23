import { useEffect, useRef, useState } from 'react';

export default function DeferredVideo({ src, loadOnMobile = false, autoPlay = false, ...props }) {
  const videoRef = useRef(null);
  const isInViewportRef = useRef(false);
  const syncPlaybackRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    if (!loadOnMobile && window.matchMedia('(max-width: 767px)').matches) return undefined;
    if (!('IntersectionObserver' in window)) {
      isInViewportRef.current = true;
      setShouldLoad(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShouldLoad(true);
      }
      isInViewportRef.current = entry.isIntersecting;
      syncPlaybackRef.current?.();
    }, { rootMargin: '300px 0px' });

    observer.observe(video);
    return () => observer.disconnect();
  }, [loadOnMobile]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldLoad || !autoPlay) return undefined;

    const syncPlayback = () => {
      if (isInViewportRef.current && !document.hidden) {
        video.play().catch((error) => {
          if (!['AbortError', 'NotAllowedError'].includes(error.name)) {
            console.error('Unable to play deferred video.', error);
          }
        });
      } else {
        video.pause();
      }
    };

    syncPlaybackRef.current = syncPlayback;
    document.addEventListener('visibilitychange', syncPlayback);
    syncPlayback();
    return () => {
      syncPlaybackRef.current = null;
      document.removeEventListener('visibilitychange', syncPlayback);
      video.pause();
    };
  }, [autoPlay, shouldLoad]);

  return <video {...props} ref={videoRef} src={shouldLoad ? src : undefined} autoPlay={autoPlay} preload={shouldLoad ? 'metadata' : 'none'} />;
}
