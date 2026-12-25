'use client';

import React, { useEffect } from 'react';

export function PwaProvider() {
  useEffect(() => {
    if (!('serviceWorker' in navigator) || typeof window === 'undefined') return;

    const register = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .catch(() => {
          // Offline/PWA unavailability is non-fatal; the player still works.
        });
    };

    if (document.readyState === 'complete') {
      register();
    } else {
      window.addEventListener('load', register, { once: true });
    }

    return () => {
      window.removeEventListener('load', register);
    };
  }, []);

  return null;
}