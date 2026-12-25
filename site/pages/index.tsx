import { useRouter } from '@void/react';
import { useEffect } from 'react';
import Home from '../src/home/Home.js';

export default function Index() {
  const router = useRouter();
  useEffect(() => {
    // Keep bookmarks from the hash-only guide working.
    function openBookmark() {
      if (
        location.pathname === '/' &&
        location.hash &&
        !location.hash.startsWith('#examples/') &&
        !document.getElementById(location.hash.slice(1))
      ) {
        void router.visit('/components' + location.search + location.hash, {
          replace: true,
          viewTransition: false,
        });
      }
    }
    openBookmark();
    window.addEventListener('hashchange', openBookmark);
    return () => window.removeEventListener('hashchange', openBookmark);
  }, [router]);
  return <Home />;
}
