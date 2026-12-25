'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  HardDriveDownload,
  ShieldCheck,
  Smartphone,
  RefreshCw,
} from 'lucide-react';
import {
  formatBytes,
  getStorageInfo,
  requestPersistentStorage,
  type StorageInfo,
} from '@/lib/storage';
import { getAudioLibraryStats } from '@/lib/audio-db';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function DeviceStoragePanel({ refreshKey }: { refreshKey: number }) {
  const [storage, setStorage] = useState<StorageInfo | null>(null);
  const [library, setLibrary] = useState({ count: 0, bytes: 0 });
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [installed, setInstalled] = useState(false);

  const refresh = useCallback(async () => {
    const [nextStorage, nextLibrary] = await Promise.all([
      getStorageInfo(),
      getAudioLibraryStats(),
    ]);
    setStorage(nextStorage);
    setLibrary(nextLibrary);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh, refreshKey]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncDisplayMode = () => {
      setStandalone(
        window.matchMedia('(display-mode: standalone)').matches ||
          (navigator as Navigator & { standalone?: boolean }).standalone === true
      );
      setIsIOS(/iPad|iPhone|iPod/.test(navigator.userAgent));
    };

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);

    const timer = window.setTimeout(syncDisplayMode, 0);
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
    } catch {
      // The browser may cancel the prompt without exposing a choice.
    }
    setDeferredPrompt(null);
    await refresh();
  };

  const handlePersistent = async () => {
    const persistent = await requestPersistentStorage();
    setStorage((current) => (current ? { ...current, persistent } : current));
    await refresh();
  };

  const usagePercent = storage ? Math.min(100, storage.usagePercent) : 0;
  const canInstall = !standalone && !isIOS && Boolean(deferredPrompt);

  return (
    <section className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-primary-container/15 text-primary-container flex items-center justify-center shrink-0">
            <HardDriveDownload className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-on-surface">Offline &amp; device storage</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Music is stored in this browser on this device — no upload to a server.
            </p>
          </div>
        </div>
        {standalone || installed ? (
          <span className="inline-flex items-center gap-1 shrink-0 px-2 py-1 rounded-full bg-tertiary-container/20 text-tertiary text-[11px] font-medium">
            <Check className="w-3 h-3" />
            Installed
          </span>
        ) : (
          <Smartphone className="w-4 h-4 text-on-surface-variant shrink-0 mt-1" />
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="text-on-surface-variant">Device storage used</span>
          <span className="font-mono tabular-nums text-on-surface">
            {storage ? `${formatBytes(storage.usage)} of ${formatBytes(storage.quota)}` : 'Checking…'}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest">
          <div
            className="h-full rounded-full bg-primary-container transition-all duration-300"
            style={{ width: `${usagePercent}%` }}
          />
        </div>
        <p className="text-[11px] text-on-surface-variant tabular-nums">
          {library.count} local {library.count === 1 ? 'file' : 'files'} ·{' '}
          {formatBytes(library.bytes)} in MUSIQ&apos;s private storage
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!standalone && !isIOS && (
          canInstall ? (
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Install MUSIQ
            </button>
          ) : (
            <span className="text-[11px] text-on-surface-variant">
              Install from your browser menu → Install app
            </span>
          )
        )}

        {!storage?.persistent ? (
          <button
            type="button"
            onClick={handlePersistent}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-surface-container-high text-on-surface text-xs font-medium hover:bg-surface-bright active:scale-95 transition-all cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Keep music protected
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2 py-1 text-[11px] text-tertiary">
            <ShieldCheck className="w-3.5 h-3.5" />
            Protected from automatic eviction
          </span>
        )}

        <button
          type="button"
          onClick={() => void refresh()}
          aria-label="Refresh storage information"
          className="p-2 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <p className="text-[11px] leading-relaxed text-on-surface-variant">
        {isIOS
          ? 'On iPhone or iPad, use Share → Add to Home Screen to install MUSIQ. Keep this tab open until the home-screen icon appears.'
          : 'Installing adds MUSIQ to your home screen so it opens full-screen. Imported files remain in the browser\'s private storage; clearing site data deletes them.'}
      </p>
    </section>
  );
}