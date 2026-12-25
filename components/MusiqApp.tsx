'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  ImportItem,
  LibraryFilter,
  NavTab,
  PlaybackSpeed,
  Playlist,
  RepeatMode,
  Track,
} from '@/lib/types';
import {
  COVERS,
  INITIAL_IMPORT_HISTORY,
  INITIAL_PLAYLISTS,
  INITIAL_QUEUE_IDS,
  INITIAL_TRACKS,
} from '@/lib/seed-data';
import { audioEngine } from '@/lib/audio-engine';
import { deleteAudioBlob, saveAudioBlob } from '@/lib/audio-db';
import { requestPersistentStorage } from '@/lib/storage';
import {
  getAudioExtension,
  parseAudioFileName,
  readAudioFileDuration,
} from '@/lib/utils';
import {
  DesktopSidebar,
  MobileBottomNav,
  MobileTopBar,
  PersistentPlayerBar,
} from './PlayerChrome';
import { HomeView } from './HomeView';
import { SearchQueueView } from './SearchQueueView';
import { LibraryView } from './LibraryView';
import { ImportModal } from './ImportModal';
import { NowPlayingView } from './NowPlayingView';
import { CreatePlaylistModal } from './CreatePlaylistModal';

const STORAGE_KEY = 'musiq_state_v1';
const SPEEDS: PlaybackSpeed[] = [1, 1.25, 1.5, 0.75];
const LOCAL_COVERS = [
  COVERS.midnightResonance,
  COVERS.analogDreams,
  COVERS.solaris,
  COVERS.submerged,
  COVERS.velvetStatic,
];

interface PersistedState {
  tracks: Track[];
  playlists: Playlist[];
  queueIds: string[];
  currentTrackId: string | null;
  importHistory: ImportItem[];
  volume: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  playbackSpeed: PlaybackSpeed;
}

export function MusiqApp() {
  const [tracks, setTracks] = useState<Track[]>(INITIAL_TRACKS);
  const [playlists, setPlaylists] = useState<Playlist[]>(INITIAL_PLAYLISTS);
  const [queueIds, setQueueIds] = useState<string[]>(INITIAL_QUEUE_IDS);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(
    INITIAL_TRACKS[0]?.id ?? null
  );
  const [importHistory, setImportHistory] = useState<ImportItem[]>(
    INITIAL_IMPORT_HISTORY
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [volume, setVolume] = useState(0.78);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>('all');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);

  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const handleNextRef = useRef<() => void>(() => {});
  const handlePrevRef = useRef<() => void>(() => {});

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Hydrate persisted state cleanly on client
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          if (Array.isArray(parsed.tracks) && parsed.tracks.length > 0) {
            setTracks(parsed.tracks);
          }
          if (Array.isArray(parsed.playlists)) {
            setPlaylists(parsed.playlists);
          }
          if (Array.isArray(parsed.queueIds) && parsed.queueIds.length > 0) {
            setQueueIds(parsed.queueIds);
          }
          if (typeof parsed.currentTrackId === 'string') {
            setCurrentTrackId(parsed.currentTrackId);
          }
          if (Array.isArray(parsed.importHistory)) {
            setImportHistory(
              parsed.importHistory.filter((item) => item.status !== 'processing')
            );
          }
          if (typeof parsed.volume === 'number') {
            setVolume(parsed.volume);
          }
          if (typeof parsed.shuffle === 'boolean') {
            setShuffle(parsed.shuffle);
          }
          if (
            parsed.repeatMode === 'off' ||
            parsed.repeatMode === 'all' ||
            parsed.repeatMode === 'one'
          ) {
            setRepeatMode(parsed.repeatMode);
          }
          if (
            parsed.playbackSpeed === 0.75 ||
            parsed.playbackSpeed === 1 ||
            parsed.playbackSpeed === 1.25 ||
            parsed.playbackSpeed === 1.5
          ) {
            setPlaybackSpeed(parsed.playbackSpeed);
          }
        }
      } catch {
        // Ignore corrupt localStorage
      } finally {
        if (!cancelled) setHydrated(true);
      }
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    const payload: PersistedState = {
      tracks,
      playlists,
      queueIds,
      currentTrackId,
      importHistory: importHistory.slice(0, 20),
      volume,
      shuffle,
      repeatMode,
      playbackSpeed,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Quota or privacy mode
    }
  }, [
    hydrated,
    tracks,
    playlists,
    queueIds,
    currentTrackId,
    importHistory,
    volume,
    shuffle,
    repeatMode,
    playbackSpeed,
  ]);

  const tracksById = useMemo(
    () => new Map(tracks.map((t) => [t.id, t])),
    [tracks]
  );

  const currentTrack = useMemo(
    () => (currentTrackId ? tracksById.get(currentTrackId) ?? tracks[0] ?? null : tracks[0] ?? null),
    [currentTrackId, tracksById, tracks]
  );

  // Wire audio engine volume & playback rate
  useEffect(() => {
    audioEngine.setVolume(muted ? 0 : volume);
  }, [volume, muted]);

  useEffect(() => {
    audioEngine.setPlaybackRate(playbackSpeed);
  }, [playbackSpeed]);

  const playTrack = useCallback(
    async (track: Track, newQueueIds?: string[]) => {
      if (newQueueIds && newQueueIds.length > 0) {
        setQueueIds(newQueueIds);
      } else {
        setQueueIds((prev) =>
          prev.includes(track.id) ? prev : [track.id, ...prev]
        );
      }
      setCurrentTrackId(track.id);
      setCurrentTimeSec(0);
      setIsPlaying(true);
      setTracks((prev) =>
        prev.map((t) => (t.id === track.id ? { ...t, playedAt: Date.now() } : t))
      );
      await audioEngine.loadAndPlay(track, 0);
    },
    []
  );

  const handleTogglePlay = useCallback(async () => {
    if (!currentTrack) return;
    if (isPlaying) {
      audioEngine.pause();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      await audioEngine.resume(currentTrack, currentTimeSec);
    }
  }, [currentTrack, isPlaying, currentTimeSec]);

  const handleNext = useCallback(() => {
    if (tracks.length === 0) return;
    const pool = queueIds
      .map((id) => tracksById.get(id))
      .filter((t): t is Track => Boolean(t));
    const list = pool.length > 0 ? pool : tracks;
    if (!currentTrack) {
      void playTrack(list[0], list.map((t) => t.id));
      return;
    }

    if (repeatMode === 'one') {
      void playTrack(currentTrack);
      return;
    }

    if (shuffle && list.length > 1) {
      const candidates = list.filter((t) => t.id !== currentTrack.id);
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      if (next) void playTrack(next);
      return;
    }

    const idx = list.findIndex((t) => t.id === currentTrack.id);
    const nextIdx = idx + 1;
    if (nextIdx < list.length) {
      void playTrack(list[nextIdx]);
    } else if (repeatMode === 'all') {
      void playTrack(list[0]);
    } else {
      audioEngine.pause();
      setIsPlaying(false);
      setCurrentTimeSec(0);
    }
  }, [tracks, queueIds, tracksById, currentTrack, repeatMode, shuffle, playTrack]);

  useEffect(() => {
    handleNextRef.current = handleNext;
  }, [handleNext]);

  const handlePrev = useCallback(() => {
    if (!currentTrack) return;
    if (currentTimeSec > 4) {
      audioEngine.seek(0);
      setCurrentTimeSec(0);
      return;
    }
    const pool = queueIds
      .map((id) => tracksById.get(id))
      .filter((t): t is Track => Boolean(t));
    const list = pool.length > 0 ? pool : tracks;
    const idx = list.findIndex((t) => t.id === currentTrack.id);
    const prevIdx = idx > 0 ? idx - 1 : list.length - 1;
    if (list[prevIdx]) {
      void playTrack(list[prevIdx]);
    }
  }, [currentTrack, currentTimeSec, queueIds, tracksById, tracks, playTrack]);

  useEffect(() => {
    handlePrevRef.current = handlePrev;
  }, [handlePrev]);

  // Connect audioEngine callbacks once
  useEffect(() => {
    audioEngine.setCallbacks(
      (sec) => setCurrentTimeSec(sec),
      () => handleNextRef.current()
    );
    audioEngine.setErrorHandler((message) => showToast(message));
    audioEngine.setMediaSessionCallbacks({
      onNext: () => handleNextRef.current(),
      onPrev: () => handlePrevRef.current(),
    });
    return () => audioEngine.dispose();
  }, [showToast]);

  // Spacebar play/pause shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'BUTTON' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      void handleTogglePlay();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay]);

  const handleSeek = useCallback((sec: number) => {
    audioEngine.seek(sec);
    setCurrentTimeSec(sec);
  }, []);

  const handleToggleFavorite = useCallback(
    (trackId: string) => {
      setTracks((prev) =>
        prev.map((t) => (t.id === trackId ? { ...t, favorite: !t.favorite } : t))
      );
    },
    []
  );

  const handlePlayNext = useCallback(
    (track: Track) => {
      setQueueIds((prev) => {
        const filtered = prev.filter((id) => id !== track.id);
        const curIdx = currentTrackId ? filtered.indexOf(currentTrackId) : -1;
        if (curIdx === -1) return [track.id, ...filtered];
        const next = [...filtered];
        next.splice(curIdx + 1, 0, track.id);
        return next;
      });
      showToast(`"${track.title}" will play next`);
    },
    [currentTrackId, showToast]
  );

  const handleAddToQueue = useCallback(
    (track: Track) => {
      setQueueIds((prev) =>
        prev.includes(track.id) ? prev : [...prev, track.id]
      );
      showToast(`Added "${track.title}" to queue`);
    },
    [showToast]
  );

  const handleRemoveFromQueue = useCallback((trackId: string) => {
    setQueueIds((prev) => prev.filter((id) => id !== trackId));
  }, []);

  const handleReorderQueue = useCallback((fromIdx: number, toIdx: number) => {
    setQueueIds((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      if (!moved) return prev;
      next.splice(toIdx, 0, moved);
      return next;
    });
  }, []);

  const handleClearUpcoming = useCallback(() => {
    setQueueIds((prev) =>
      currentTrackId ? prev.filter((id) => id === currentTrackId) : []
    );
    showToast('Cleared upcoming queue');
  }, [currentTrackId, showToast]);

  const handleAddToPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      const target = playlists.find((p) => p.id === playlistId);
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (pl.trackIds.includes(trackId)) return pl;
          return { ...pl, trackIds: [...pl.trackIds, trackId] };
        })
      );
      if (target) showToast(`Added to ${target.name}`);
    },
    [playlists, showToast]
  );

  const handleRemoveFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId
            ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }
            : pl
        )
      );
    },
    []
  );

  const handleCreatePlaylist = useCallback(
    (name: string, description: string) => {
      const newPl: Playlist = {
        id: `pl-${Date.now()}`,
        name,
        description,
        trackIds: currentTrackId ? [currentTrackId] : [],
        coverMode: 'collage',
        createdAt: Date.now(),
      };
      setPlaylists((prev) => [newPl, ...prev]);
      setActiveTab('playlists');
      setLibraryFilter('playlists');
      setSelectedPlaylistId(newPl.id);
      showToast(`Created "${name}"`);
    },
    [currentTrackId, showToast]
  );

  const handleDeletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
      showToast('Playlist removed');
    },
    [showToast]
  );

  const handleDeleteTrack = useCallback(
    (trackId: string) => {
      const target = tracksById.get(trackId);
      if (!target || target.source !== 'local') return;
      void deleteAudioBlob(trackId);
      setTracks((prev) => prev.filter((t) => t.id !== trackId));
      setQueueIds((prev) => prev.filter((id) => id !== trackId));
      setPlaylists((prev) =>
        prev.map((pl) => ({
          ...pl,
          trackIds: pl.trackIds.filter((id) => id !== trackId),
        }))
      );
      if (currentTrackId === trackId) {
        audioEngine.pause();
        setIsPlaying(false);
        setCurrentTrackId(tracks.find((t) => t.id !== trackId)?.id ?? null);
      }
      showToast(`Removed "${target.title}"`);
    },
    [tracksById, currentTrackId, tracks, showToast]
  );

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      void requestPersistentStorage();
      for (const file of files) {
        const format = getAudioExtension(file.name);
        const itemId = `imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        // Duplicate detection by fileName + fileSize
        const isDuplicate = tracks.some(
          (t) =>
            t.fileName &&
            t.fileName.toLowerCase() === file.name.toLowerCase() &&
            (!t.fileSize || t.fileSize === file.size)
        );

        if (isDuplicate) {
          setImportHistory((prev) => [
            {
              id: itemId,
              fileName: file.name,
              status: 'duplicate',
              progress: 100,
              message: 'Duplicate detected · Skipped',
              format,
              timestamp: Date.now(),
            },
            ...prev,
          ]);
          continue;
        }

        // Insert active processing item
        setImportHistory((prev) => [
          {
            id: itemId,
            fileName: file.name,
            status: 'processing',
            progress: 24,
            message: 'Reading audio metadata...',
            format,
            timestamp: Date.now(),
          },
          ...prev,
        ]);

        try {
          const parsed = parseAudioFileName(file.name);
          const durationSec = await readAudioFileDuration(file);

          setImportHistory((prev) =>
            prev.map((it) =>
              it.id === itemId
                ? { ...it, progress: 68, message: 'Storing offline copy...' }
                : it
            )
          );

          const trackId = `trk-local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          await saveAudioBlob(trackId, file);

          const newTrack: Track = {
            id: trackId,
            title: parsed.title,
            artist: parsed.artist,
            album: parsed.album,
            durationSec,
            coverUrl: LOCAL_COVERS[tracks.length % LOCAL_COVERS.length],
            coverVariant: 'amber',
            format,
            qualityLabel: `${format} · Offline Local`,
            favorite: false,
            source: 'local',
            fileName: file.name,
            fileSize: file.size,
            addedAt: Date.now(),
          };

          setTracks((prev) => [newTrack, ...prev]);
          setQueueIds((prev) => [trackId, ...prev]);
          setImportHistory((prev) =>
            prev.map((it) =>
              it.id === itemId
                ? {
                    ...it,
                    status: 'done',
                    progress: 100,
                    message: `${format} · ${(file.size / (1024 * 1024)).toFixed(1)} MB · Added to Library`,
                    trackId,
                  }
                : it
            )
          );
          showToast(`Imported "${newTrack.title}"`);
        } catch (error) {
          const message =
            error instanceof DOMException &&
            (error.name === 'QuotaExceededError' ||
              error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
              ? 'Device storage is full — remove a track or free up space'
              : 'Could not read this audio file';
          setImportHistory((prev) =>
            prev.map((it) =>
              it.id === itemId
                ? {
                    ...it,
                    status: 'error',
                    progress: 0,
                    message,
                  }
                : it
            )
          );
        }
      }
    },
    [tracks, showToast]
  );

  const handleSelectTab = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    setSelectedPlaylistId(null);
    if (tab === 'playlists') {
      setLibraryFilter('playlists');
    } else if (tab === 'library') {
      setLibraryFilter('all');
    }
  }, []);

  const handleShuffleFavorites = useCallback(() => {
    const favs = tracks.filter((t) => t.favorite);
    if (favs.length === 0) return;
    const shuffled = [...favs].sort(() => Math.random() - 0.5);
    void playTrack(
      shuffled[0],
      shuffled.map((t) => t.id)
    );
  }, [tracks, playTrack]);

  const handleCycleRepeat = useCallback(() => {
    setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'));
  }, []);

  const handleCycleSpeed = useCallback(() => {
    setPlaybackSpeed((curr) => {
      const idx = SPEEDS.indexOf(curr);
      return SPEEDS[(idx + 1) % SPEEDS.length];
    });
  }, []);

  const handleChangeVolume = useCallback((vol: number) => {
    setVolume(vol);
    if (vol > 0) setMuted(false);
  }, []);

  return (
    <div className="min-h-dvh bg-surface text-on-surface flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <DesktopSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        playlists={playlists}
        selectedPlaylistId={selectedPlaylistId}
        onOpenPlaylist={(id) => {
          setActiveTab('playlists');
          setLibraryFilter('playlists');
          setSelectedPlaylistId(id);
        }}
        onOpenImport={() => setImportOpen(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <MobileTopBar
          onSelectHome={() => handleSelectTab('home')}
          onOpenImport={() => setImportOpen(true)}
        />

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-5 md:pt-8 pb-40 md:pb-28">
          {activeTab === 'home' && (
            <HomeView
              tracks={tracks}
              playlists={playlists}
              currentTrackId={currentTrack?.id ?? null}
              isPlaying={isPlaying}
              onPlayTrack={playTrack}
              onTogglePlay={handleTogglePlay}
              onToggleFavorite={handleToggleFavorite}
              onPlayNext={handlePlayNext}
              onAddToQueue={handleAddToQueue}
              onAddToPlaylist={handleAddToPlaylist}
              onDeleteTrack={handleDeleteTrack}
              onSeeAllLibrary={() => {
                setActiveTab('library');
                setLibraryFilter('all');
              }}
              onShuffleFavorites={handleShuffleFavorites}
            />
          )}

          {activeTab === 'search' && (
            <SearchQueueView
              tracks={tracks}
              playlists={playlists}
              queueIds={queueIds}
              currentTrackId={currentTrack?.id ?? null}
              isPlaying={isPlaying}
              onPlayTrack={playTrack}
              onTogglePlay={handleTogglePlay}
              onToggleFavorite={handleToggleFavorite}
              onPlayNext={handlePlayNext}
              onAddToQueue={handleAddToQueue}
              onAddToPlaylist={handleAddToPlaylist}
              onDeleteTrack={handleDeleteTrack}
              onRemoveFromQueue={handleRemoveFromQueue}
              onReorderQueue={handleReorderQueue}
              onClearUpcoming={handleClearUpcoming}
            />
          )}

          {(activeTab === 'library' || activeTab === 'playlists') && (
            <LibraryView
              tracks={tracks}
              playlists={playlists}
              activeFilter={libraryFilter}
              onChangeFilter={(f) => {
                setLibraryFilter(f);
                setActiveTab(f === 'playlists' ? 'playlists' : 'library');
              }}
              selectedPlaylistId={selectedPlaylistId}
              onSelectPlaylist={setSelectedPlaylistId}
              currentTrackId={currentTrack?.id ?? null}
              isPlaying={isPlaying}
              onPlayTrack={playTrack}
              onTogglePlay={handleTogglePlay}
              onToggleFavorite={handleToggleFavorite}
              onPlayNext={handlePlayNext}
              onAddToQueue={handleAddToQueue}
              onAddToPlaylist={handleAddToPlaylist}
              onRemoveFromPlaylist={handleRemoveFromPlaylist}
              onDeletePlaylist={handleDeletePlaylist}
              onDeleteTrack={handleDeleteTrack}
              onOpenCreatePlaylist={() => setCreatePlaylistOpen(true)}
              onOpenImport={() => setImportOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Persistent Player Chrome */}
      <PersistentPlayerBar
        track={currentTrack}
        isPlaying={isPlaying}
        currentTimeSec={currentTimeSec}
        shuffle={shuffle}
        repeatMode={repeatMode}
        playbackSpeed={playbackSpeed}
        volume={volume}
        muted={muted}
        onExpand={() => setNowPlayingOpen(true)}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={handleSeek}
        onToggleFavorite={handleToggleFavorite}
        onToggleShuffle={() => setShuffle((s) => !s)}
        onCycleRepeat={handleCycleRepeat}
        onCycleSpeed={handleCycleSpeed}
        onChangeVolume={handleChangeVolume}
        onToggleMute={() => setMuted((m) => !m)}
        onOpenQueue={() => handleSelectTab('search')}
      />

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      {/* Full-Screen Now Playing */}
      <NowPlayingView
        open={nowPlayingOpen}
        track={currentTrack}
        playlists={playlists}
        isPlaying={isPlaying}
        currentTimeSec={currentTimeSec}
        shuffle={shuffle}
        repeatMode={repeatMode}
        playbackSpeed={playbackSpeed}
        volume={volume}
        muted={muted}
        onClose={() => setNowPlayingOpen(false)}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={handleSeek}
        onToggleFavorite={handleToggleFavorite}
        onToggleShuffle={() => setShuffle((s) => !s)}
        onCycleRepeat={handleCycleRepeat}
        onCycleSpeed={handleCycleSpeed}
        onChangeVolume={handleChangeVolume}
        onToggleMute={() => setMuted((m) => !m)}
        onOpenQueue={() => handleSelectTab('search')}
        onAddToPlaylist={handleAddToPlaylist}
      />

      {/* Import Local Audio Modal */}
      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        importHistory={importHistory}
        onFilesSelected={handleFilesSelected}
        onPlayImportedTrack={(trackId) => {
          const found = tracksById.get(trackId);
          if (found) void playTrack(found);
        }}
      />

      {/* Create Playlist Modal */}
      <CreatePlaylistModal
        open={createPlaylistOpen}
        onClose={() => setCreatePlaylistOpen(false)}
        onCreate={handleCreatePlaylist}
      />

      {/* Subtle Action Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-36 md:bottom-24 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full bg-surface-container-highest border border-outline-variant/60 text-xs font-medium text-on-surface shadow-2xl whitespace-nowrap"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
