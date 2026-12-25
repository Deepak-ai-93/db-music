'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  X,
  GripVertical,
  Play,
  Pause,
  ListMusic,
  ArrowUp,
  ArrowDown,
  Trash2,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { Playlist, SearchFilter, Track } from '@/lib/types';
import { Artwork } from './Artwork';
import { TrackMenu } from './TrackMenu';
import { cn, formatTime } from '@/lib/utils';

interface SearchQueueViewProps {
  tracks: Track[];
  playlists: Playlist[];
  queueIds: string[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, queueIds?: string[]) => void;
  onTogglePlay: () => void;
  onToggleFavorite: (trackId: string) => void;
  onPlayNext: (track: Track) => void;
  onAddToQueue: (track: Track) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onDeleteTrack: (trackId: string) => void;
  onRemoveFromQueue: (trackId: string) => void;
  onReorderQueue: (fromIdx: number, toIdx: number) => void;
  onClearUpcoming: () => void;
}

const FILTER_OPTIONS: { id: SearchFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'tracks', label: 'Tracks' },
  { id: 'albums', label: 'Albums' },
  { id: 'artists', label: 'Artists' },
];

export function SearchQueueView({
  tracks,
  playlists,
  queueIds,
  currentTrackId,
  isPlaying,
  onPlayTrack,
  onTogglePlay,
  onToggleFavorite,
  onPlayNext,
  onAddToQueue,
  onAddToPlaylist,
  onDeleteTrack,
  onRemoveFromQueue,
  onReorderQueue,
  onClearUpcoming,
}: SearchQueueViewProps) {
  const [query, setQuery] = useState('Midnight');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const tracksById = useMemo(
    () => new Map(tracks.map((t) => [t.id, t])),
    [tracks]
  );

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter((t) => {
      if (filter === 'tracks') return t.title.toLowerCase().includes(q);
      if (filter === 'albums') return t.album.toLowerCase().includes(q);
      if (filter === 'artists') return t.artist.toLowerCase().includes(q);
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q) ||
        t.format.toLowerCase().includes(q)
      );
    });
  }, [tracks, query, filter]);

  const currentTrack = currentTrackId ? tracksById.get(currentTrackId) : null;
  const upcomingQueue = useMemo(() => {
    return queueIds
      .filter((id) => id !== currentTrackId)
      .map((id) => tracksById.get(id))
      .filter((t): t is Track => Boolean(t));
  }, [queueIds, currentTrackId, tracksById]);

  const handleDrop = (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      setDragOverIdx(null);
      return;
    }
    const sourceTrack = upcomingQueue[dragIdx];
    const targetTrack = upcomingQueue[targetIdx];
    if (sourceTrack && targetTrack) {
      const fromFull = queueIds.indexOf(sourceTrack.id);
      const toFull = queueIds.indexOf(targetTrack.id);
      if (fromFull !== -1 && toFull !== -1) {
        onReorderQueue(fromFull, toFull);
      }
    }
    setDragIdx(null);
    setDragOverIdx(null);
  };

  const handleStepMove = (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= upcomingQueue.length) return;
    const fromFull = queueIds.indexOf(upcomingQueue[idx].id);
    const toFull = queueIds.indexOf(upcomingQueue[nextIdx].id);
    if (fromFull !== -1 && toFull !== -1) {
      onReorderQueue(fromFull, toFull);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
    >
      {/* Search & Results Column */}
      <div className="lg:col-span-7 space-y-5">
        <div className="space-y-3">
          <div className="flex items-end justify-between gap-4">
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-on-surface tracking-tight">
              Search
            </h1>
            <span className="text-xs text-on-surface-variant whitespace-nowrap shrink-0">
              Lossless Library
            </span>
          </div>

          {/* Search Input */}
          <div className="relative flex items-center bg-surface-container rounded-xl border border-outline-variant/50 focus-within:border-primary-container transition-colors">
            <Search className="w-4 h-4 text-on-surface-variant ml-3.5 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tracks, albums, or artists..."
              aria-label="Search your library"
              className="w-full bg-transparent border-0 focus:outline-none text-on-surface placeholder:text-on-surface-variant/60 text-sm py-3 px-3"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                className="p-2 mr-1.5 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Interactive Filter Controls */}
          <div
            role="tablist"
            aria-label="Search filters"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(opt.id)}
                  className={cn(
                    'px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95',
                    active
                      ? 'bg-inverse-surface text-inverse-on-surface'
                      : 'bg-surface-container text-on-surface-variant border border-outline-variant/30 hover:bg-surface-container-high hover:text-on-surface'
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results */}
        <section className="space-y-3" aria-labelledby="top-results-heading">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="top-results-heading"
              className="font-display font-semibold text-lg text-on-surface"
            >
              {query.trim() ? 'Top Results' : 'All Library Tracks'}
            </h2>
            <span className="text-xs text-on-surface-variant tabular-nums whitespace-nowrap shrink-0">
              {filteredTracks.length} {filteredTracks.length === 1 ? 'match' : 'matches'}
            </span>
          </div>

          {filteredTracks.length === 0 ? (
            <div className="rounded-xl bg-surface-container-low border border-outline-variant/30 p-8 text-center space-y-2">
              <p className="text-sm font-medium text-on-surface">
                No matches for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-on-surface-variant">
                Try another title, artist, album, or clear the search bar.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
                className="mt-2 inline-flex px-4 py-2 rounded-full bg-surface-container-high text-xs font-medium text-on-surface hover:bg-surface-bright transition-colors"
              >
                Show all tracks
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              {filteredTracks.map((track) => {
                const active = currentTrackId === track.id;
                return (
                  <div
                    key={track.id}
                    onClick={() =>
                      active
                        ? onTogglePlay()
                        : onPlayTrack(
                            track,
                            filteredTracks.map((t) => t.id)
                          )
                    }
                    className={cn(
                      'group flex items-center gap-3 p-2.5 rounded-xl transition-colors cursor-pointer',
                      active
                        ? 'bg-surface-container-high/80'
                        : 'bg-surface-container-low hover:bg-surface-container-high'
                    )}
                  >
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0">
                      <Artwork
                        src={track.coverUrl}
                        alt={track.title}
                        variant={track.coverVariant}
                        className="w-full h-full"
                      />
                      <div
                        className={cn(
                          'absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity',
                          active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        )}
                      >
                        {active && isPlaying ? (
                          <Pause className="w-4 h-4 text-primary-container fill-primary-container" />
                        ) : (
                          <Play className="w-4 h-4 text-on-surface fill-on-surface ml-0.5" />
                        )}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <p
                        className={cn(
                          'text-sm font-semibold truncate',
                          active ? 'text-primary-container' : 'text-on-surface'
                        )}
                      >
                        {track.title}
                      </p>
                      <p className="text-xs text-on-surface-variant truncate mt-0.5">
                        {track.artist} · {track.album}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-mono text-on-surface-variant tabular-nums">
                        {formatTime(track.durationSec)}
                      </span>
                      <TrackMenu
                        track={track}
                        playlists={playlists}
                        onPlayNow={(t) => onPlayTrack(t)}
                        onPlayNext={onPlayNext}
                        onAddToQueue={onAddToQueue}
                        onToggleFavorite={onToggleFavorite}
                        onAddToPlaylist={onAddToPlaylist}
                        onDeleteTrack={onDeleteTrack}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Elevated Glassmorphic Playback Queue Panel */}
      <section
        aria-label="Up Next Playback Queue"
        className="lg:col-span-5 lg:sticky lg:top-6 rounded-2xl bg-surface-container/85 backdrop-blur-xl border border-outline-variant/40 overflow-hidden shadow-xl"
      >
        <div className="px-4 pt-4 pb-3 border-b border-outline-variant/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <ListMusic className="w-4 h-4 text-primary-container shrink-0" />
            <h2 className="text-sm font-semibold text-on-surface truncate">
              Up Next — Playback Queue
            </h2>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-on-surface-variant tabular-nums">
              {upcomingQueue.length + (currentTrack ? 1 : 0)} tracks
            </span>
            {upcomingQueue.length > 0 && (
              <button
                type="button"
                onClick={onClearUpcoming}
                aria-label="Clear upcoming queue"
                className="text-xs text-on-surface-variant hover:text-error transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="p-3 space-y-2 max-h-[520px] overflow-y-auto no-scrollbar">
          {/* Now Playing Highlight */}
          {currentTrack && (
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-primary-container/15 border border-primary-container/40">
              <Artwork
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                variant={currentTrack.coverVariant}
                className="w-11 h-11 rounded-lg shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-medium text-primary-container">
                  Now Playing
                </p>
                <p className="text-sm font-semibold text-on-surface truncate">
                  {currentTrack.title}
                </p>
                <p className="text-xs text-on-surface-variant truncate tabular-nums">
                  {currentTrack.artist} · {formatTime(currentTrack.durationSec)}
                </p>
              </div>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
            </div>
          )}

          {/* Draggable Upcoming Queue Items */}
          {upcomingQueue.length === 0 ? (
            <div className="py-8 px-4 text-center">
              <p className="text-xs text-on-surface-variant">
                Your upcoming queue is empty. Use any track menu to add songs next.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {upcomingQueue.map((track, idx) => (
                <div
                  key={`${track.id}-${idx}`}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverIdx(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIdx === idx) setDragOverIdx(null);
                  }}
                  onDrop={() => handleDrop(idx)}
                  onDragEnd={() => {
                    setDragIdx(null);
                    setDragOverIdx(null);
                  }}
                  className={cn(
                    'flex items-center gap-2 p-2 rounded-xl bg-surface-container-low/90 hover:bg-surface-container-high transition-colors border',
                    dragOverIdx === idx
                      ? 'border-primary-container/70'
                      : 'border-transparent',
                    dragIdx === idx && 'opacity-50'
                  )}
                >
                  <span
                    className="text-on-surface-variant/60 cursor-grab active:cursor-grabbing p-1 shrink-0"
                    title="Drag to reorder"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <button
                    type="button"
                    onClick={() => onPlayTrack(track, queueIds)}
                    className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <Artwork
                      src={track.coverUrl}
                      alt={track.title}
                      variant={track.coverVariant}
                      className="w-9 h-9 rounded-lg shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-on-surface truncate">
                        {track.title}
                      </p>
                      <p className="text-xs text-on-surface-variant truncate tabular-nums">
                        {track.artist} · {formatTime(track.durationSec)}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center shrink-0">
                    <button
                      type="button"
                      aria-label={`Move ${track.title} up`}
                      disabled={idx === 0}
                      onClick={() => handleStepMove(idx, -1)}
                      className="p-1 rounded-md text-on-surface-variant hover:text-on-surface disabled:opacity-25 hidden sm:inline-flex"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${track.title} down`}
                      disabled={idx === upcomingQueue.length - 1}
                      onClick={() => handleStepMove(idx, 1)}
                      className="p-1 rounded-md text-on-surface-variant hover:text-on-surface disabled:opacity-25 hidden sm:inline-flex"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${track.title} from queue`}
                      onClick={() => onRemoveFromQueue(track.id)}
                      className="p-1.5 rounded-full text-on-surface-variant hover:text-error hover:bg-surface-bright/50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </motion.div>
  );
}
