import { useEffect, useRef, useState } from 'react';

export default function DeferredVideo({ src, loadOnMobile = false, ...props }) {
  const videoRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    if (!loadOnMobile && window.matchMedia('(max-width: 767px)').matches) return undefined;
    if (!('IntersectionObserver' in window)) {
      setShouldLoad(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShouldLoad(true);
        observer.disconnect();
      }
    }, { rootMargin: '300px 0px' });

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return <video {...props} ref={videoRef} src={shouldLoad ? src : undefined} preload={shouldLoad ? 'metadata' : 'none'} />;
}
