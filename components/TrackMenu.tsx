'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  MoreVertical,
  Play,
  ListEnd,
  ListPlus,
  Heart,
  Trash2,
  Check,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Playlist, Track } from '@/lib/types';
import { cn } from '@/lib/utils';

interface TrackMenuProps {
  track: Track;
  playlists: Playlist[];
  onPlayNow: (track: Track) => void;
  onPlayNext: (track: Track) => void;
  onAddToQueue: (track: Track) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onDeleteTrack?: (trackId: string) => void;
  className?: string;
}

export function TrackMenu({
  track,
  playlists,
  onPlayNow,
  onPlayNext,
  onAddToQueue,
  onToggleFavorite,
  onAddToPlaylist,
  onDeleteTrack,
  className,
}: TrackMenuProps) {
  const [open, setOpen] = useState(false);
  const [showPlaylists, setShowPlaylists] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setShowPlaylists(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setShowPlaylists(false);
      }
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn('relative shrink-0', className)}>
      <button
        type="button"
        aria-label={`More actions for ${track.title}`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
          setShowPlaylists(false);
        }}
        className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-bright/60 transition-colors active:scale-95"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 top-10 z-50 w-56 rounded-xl bg-surface-container-high border border-outline-variant/60 shadow-2xl p-1.5 text-sm"
          >
            {!showPlaylists ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onPlayNow(track);
                    setOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-on-surface hover:bg-surface-bright/70 transition-colors text-left"
                >
                  <Play className="w-4 h-4 text-primary-container" />
                  <span>Play now</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPlayNext(track);
                    setOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-on-surface hover:bg-surface-bright/70 transition-colors text-left"
                >
                  <ListEnd className="w-4 h-4 text-on-surface-variant" />
                  <span>Play next</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddToQueue(track);
                    setOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-on-surface hover:bg-surface-bright/70 transition-colors text-left"
                >
                  <ListPlus className="w-4 h-4 text-on-surface-variant" />
                  <span>Add to queue</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleFavorite(track.id);
                    setOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-on-surface hover:bg-surface-bright/70 transition-colors text-left"
                >
                  <Heart
                    className={cn(
                      'w-4 h-4',
                      track.favorite
                        ? 'text-primary-container fill-primary-container'
                        : 'text-on-surface-variant'
                    )}
                  />
                  <span>{track.favorite ? 'Remove favorite' : 'Add to favorites'}</span>
                </button>
                <div className="my-1 border-t border-outline-variant/40" />
                <button
                  type="button"
                  onClick={() => setShowPlaylists(true)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-on-surface hover:bg-surface-bright/70 transition-colors text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <ListPlus className="w-4 h-4 text-on-surface-variant" />
                    <span>Add to playlist</span>
                  </span>
                  <span className="text-xs text-on-surface-variant">{playlists.length}</span>
                </button>
                {track.source === 'local' && onDeleteTrack && (
                  <>
                    <div className="my-1 border-t border-outline-variant/40" />
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteTrack(track.id);
                        setOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-error hover:bg-error-container/30 transition-colors text-left"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Remove from library</span>
                    </button>
                  </>
                )}
              </>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={() => setShowPlaylists(false)}
                  className="w-full px-3 py-1.5 text-xs font-medium text-primary hover:text-primary-fixed text-left"
                >
                  Back
                </button>
                <div className="my-1 border-t border-outline-variant/40" />
                {playlists.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-on-surface-variant">No playlists yet.</p>
                ) : (
                  <div className="max-h-48 overflow-y-auto space-y-0.5">
                    {playlists.map((pl) => {
                      const alreadyIn = pl.trackIds.includes(track.id);
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => {
                            onAddToPlaylist(pl.id, track.id);
                            setOpen(false);
                            setShowPlaylists(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-on-surface hover:bg-surface-bright/70 transition-colors text-left"
                        >
                          <span className="truncate">{pl.name}</span>
                          {alreadyIn && <Check className="w-3.5 h-3.5 text-primary-container shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
