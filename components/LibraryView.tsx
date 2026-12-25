'use client';

import React, { useMemo, useState } from 'react';
import {
  Plus,
  LayoutGrid,
  List,
  Play,
  Pause,
  Shuffle,
  ArrowLeft,
  Trash2,
  Heart,
  X,
  Upload,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { LibraryFilter, Playlist, Track } from '@/lib/types';
import { Artwork, PlaylistCover } from './Artwork';
import { TrackMenu } from './TrackMenu';
import { cn, formatTime, formatTotalDuration } from '@/lib/utils';

interface LibraryViewProps {
  tracks: Track[];
  playlists: Playlist[];
  activeFilter: LibraryFilter;
  onChangeFilter: (filter: LibraryFilter) => void;
  selectedPlaylistId: string | null;
  onSelectPlaylist: (id: string | null) => void;
  currentTrackId: string | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, queueIds?: string[]) => void;
  onTogglePlay: () => void;
  onToggleFavorite: (trackId: string) => void;
  onPlayNext: (track: Track) => void;
  onAddToQueue: (track: Track) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onRemoveFromPlaylist: (playlistId: string, trackId: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onDeleteTrack: (trackId: string) => void;
  onOpenCreatePlaylist: () => void;
  onOpenImport: () => void;
}

const FILTER_TABS: { id: LibraryFilter; label: string }[] = [
  { id: 'all', label: 'All Songs' },
  { id: 'albums', label: 'Albums' },
  { id: 'artists', label: 'Artists' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'playlists', label: 'Playlists' },
];

export function LibraryView({
  tracks,
  playlists,
  activeFilter,
  onChangeFilter,
  selectedPlaylistId,
  onSelectPlaylist,
  currentTrackId,
  isPlaying,
  onPlayTrack,
  onTogglePlay,
  onToggleFavorite,
  onPlayNext,
  onAddToQueue,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onDeletePlaylist,
  onDeleteTrack,
  onOpenCreatePlaylist,
  onOpenImport,
}: LibraryViewProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const tracksById = useMemo(
    () => new Map(tracks.map((t) => [t.id, t])),
    [tracks]
  );

  const selectedPlaylist = selectedPlaylistId
    ? playlists.find((p) => p.id === selectedPlaylistId) ?? null
    : null;

  const albums = useMemo(() => {
    const map = new Map<string, { name: string; artist: string; coverUrl: string; tracks: Track[] }>();
    tracks.forEach((t) => {
      const key = `${t.album}__${t.artist}`;
      const existing = map.get(key);
      if (existing) {
        existing.tracks.push(t);
      } else {
        map.set(key, { name: t.album, artist: t.artist, coverUrl: t.coverUrl, tracks: [t] });
      }
    });
    return Array.from(map.values());
  }, [tracks]);

  const artists = useMemo(() => {
    const map = new Map<string, { name: string; coverUrl: string; tracks: Track[] }>();
    tracks.forEach((t) => {
      const existing = map.get(t.artist);
      if (existing) {
        existing.tracks.push(t);
      } else {
        map.set(t.artist, { name: t.artist, coverUrl: t.coverUrl, tracks: [t] });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.tracks.length - a.tracks.length);
  }, [tracks]);

  const recentlyAdded = useMemo(
    () => [...tracks].sort((a, b) => b.addedAt - a.addedAt).slice(0, 6),
    [tracks]
  );

  const favoriteTracks = useMemo(() => tracks.filter((t) => t.favorite), [tracks]);

  const getPlaylistDuration = (pl: Playlist) =>
    pl.trackIds.reduce((sum, id) => sum + (tracksById.get(id)?.durationSec ?? 0), 0);

  // Playlist Detail Sub-View
  if (selectedPlaylist) {
    const plTracks = selectedPlaylist.trackIds
      .map((id) => tracksById.get(id))
      .filter((t): t is Track => Boolean(t));
    const totalSec = plTracks.reduce((acc, t) => acc + t.durationSec, 0);

    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-6"
      >
        <button
          type="button"
          onClick={() => onSelectPlaylist(null)}
          className="inline-flex items-center gap-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Playlists</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end gap-6">
          <div className="w-44 sm:w-52 shrink-0">
            <PlaylistCover playlist={selectedPlaylist} tracksById={tracksById} />
          </div>
          <div className="space-y-3 min-w-0 flex-1">
            <p className="text-xs font-medium text-primary">Playlist · Local Collection</p>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-on-surface tracking-tight text-balance">
              {selectedPlaylist.name}
            </h1>
            {selectedPlaylist.description && (
              <p className="text-sm text-on-surface-variant max-w-xl">
                {selectedPlaylist.description}
              </p>
            )}
            <p className="text-xs text-on-surface-variant tabular-nums">
              {plTracks.length} {plTracks.length === 1 ? 'track' : 'tracks'} ·{' '}
              {formatTotalDuration(totalSec)}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={plTracks.length === 0}
                onClick={() =>
                  plTracks[0] &&
                  onPlayTrack(
                    plTracks[0],
                    plTracks.map((t) => t.id)
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary-container text-on-primary-container text-sm font-semibold hover:brightness-110 disabled:opacity-40 active:scale-95 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play</span>
              </button>
              <button
                type="button"
                disabled={plTracks.length === 0}
                onClick={() => {
                  if (plTracks.length === 0) return;
                  const shuffled = [...plTracks].sort(() => Math.random() - 0.5);
                  onPlayTrack(
                    shuffled[0],
                    shuffled.map((t) => t.id)
                  );
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container-high text-on-surface text-sm font-medium hover:bg-surface-bright disabled:opacity-40 active:scale-95 transition-all cursor-pointer"
              >
                <Shuffle className="w-4 h-4 text-primary" />
                <span>Shuffle</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeletePlaylist(selectedPlaylist.id);
                  onSelectPlaylist(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/25 text-xs font-medium transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-1">
          {plTracks.length === 0 ? (
            <div className="rounded-xl bg-surface-container-low border border-outline-variant/30 p-8 text-center">
              <p className="text-sm text-on-surface-variant">
                This playlist is empty. Add songs from any track menu in your library.
              </p>
            </div>
          ) : (
            plTracks.map((track) => {
              const active = currentTrackId === track.id;
              return (
                <div
                  key={track.id}
                  onClick={() =>
                    active
                      ? onTogglePlay()
                      : onPlayTrack(
                          track,
                          plTracks.map((t) => t.id)
                        )
                  }
                  className={cn(
                    'group flex items-center gap-3 p-2.5 rounded-xl transition-colors cursor-pointer',
                    active
                      ? 'bg-surface-container-high/80'
                      : 'hover:bg-surface-container-high/60'
                  )}
                >
                  <Artwork
                    src={track.coverUrl}
                    alt={track.title}
                    variant={track.coverVariant}
                    className="w-11 h-11 rounded-lg shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'text-sm font-semibold truncate',
                        active ? 'text-primary-container' : 'text-on-surface'
                      )}
                    >
                      {track.title}
                    </p>
                    <p className="text-xs text-on-surface-variant truncate">
                      {track.artist} · {track.album}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-on-surface-variant tabular-nums shrink-0">
                    {formatTime(track.durationSec)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${track.title} from playlist`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFromPlaylist(selectedPlaylist.id, track.id);
                    }}
                    className="p-2 rounded-full text-on-surface-variant hover:text-error hover:bg-surface-bright/50 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Header & Filter Tabs */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-on-surface tracking-tight">
            {activeFilter === 'playlists' ? 'Playlists' : 'Library'}
          </h1>
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary-fixed transition-colors whitespace-nowrap shrink-0 cursor-pointer md:hidden"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Audio</span>
          </button>
        </div>

        <div
          aria-label="Library filters"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5"
        >
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeFilter(tab.id)}
                className={cn(
                  'shrink-0 px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer active:scale-95',
                  active
                    ? 'bg-primary-container text-on-primary-container font-semibold'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Action Row: Create Playlist + Grid/List Toggle */}
      {(activeFilter === 'playlists' || activeFilter === 'albums') && (
        <section className="flex items-center justify-between gap-3">
          {activeFilter === 'playlists' ? (
            <button
              type="button"
              onClick={onOpenCreatePlaylist}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container-high text-on-surface text-sm font-medium hover:bg-surface-bright active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-primary-container" />
              <span>Create Playlist</span>
            </button>
          ) : (
            <span className="text-xs text-on-surface-variant tabular-nums">
              {albums.length} albums
            </span>
          )}

          <div className="flex items-center p-1 rounded-full bg-surface-container-low shrink-0">
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setViewMode('grid')}
              className={cn(
                'p-1.5 rounded-full transition-colors cursor-pointer',
                viewMode === 'grid'
                  ? 'bg-surface-container-high text-on-surface'
                  : 'text-on-surface-variant hover:text-on-surface'
              )}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="List view"
              onClick={() => setViewMode('list')}
              className={cn(
                'p-1.5 rounded-full transition-colors cursor-pointer',
                viewMode === 'list'
                  ? 'bg-surface-container-high text-on-surface'
                  : 'text-on-surface-variant hover:text-on-surface'
              )}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* PLAYLISTS VIEW */}
      {activeFilter === 'playlists' && (
        <>
          <section aria-label="Custom Playlists">
            <div
              className={cn(
                'grid gap-4',
                viewMode === 'grid'
                  ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                  : 'grid-cols-1'
              )}
            >
              {playlists.map((pl) => (
                <article
                  key={pl.id}
                  onClick={() => onSelectPlaylist(pl.id)}
                  className={cn(
                    'group bg-surface-container rounded-xl hover:bg-surface-container-high transition-colors active:scale-[0.99] cursor-pointer',
                    viewMode === 'grid' ? 'p-2.5' : 'p-2.5 flex items-center gap-4'
                  )}
                >
                  <div
                    className={cn(
                      viewMode === 'grid' ? 'mb-2.5' : 'w-16 h-16 shrink-0'
                    )}
                  >
                    <PlaylistCover playlist={pl} tracksById={tracksById} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-semibold text-on-surface truncate">
                      {pl.name}
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums truncate">
                      {pl.trackIds.length} tracks ·{' '}
                      {formatTotalDuration(getPlaylistDuration(pl))}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Recently Added Track List */}
          <section aria-label="Recently Added" className="pt-2 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display font-semibold text-lg text-on-surface">
                Recently Added
              </h2>
              <span className="text-xs text-on-surface-variant whitespace-nowrap shrink-0">
                FLAC · 24-bit
              </span>
            </div>
            <TrackRows
              list={recentlyAdded}
              playlists={playlists}
              currentTrackId={currentTrackId}
              isPlaying={isPlaying}
              onPlayTrack={onPlayTrack}
              onTogglePlay={onTogglePlay}
              onToggleFavorite={onToggleFavorite}
              onPlayNext={onPlayNext}
              onAddToQueue={onAddToQueue}
              onAddToPlaylist={onAddToPlaylist}
              onDeleteTrack={onDeleteTrack}
            />
          </section>
        </>
      )}

      {/* ALL SONGS VIEW */}
      {activeFilter === 'all' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-on-surface-variant tabular-nums">
              {tracks.length} tracks in offline library
            </p>
          </div>
          <TrackRows
            list={tracks}
            playlists={playlists}
            currentTrackId={currentTrackId}
            isPlaying={isPlaying}
            onPlayTrack={onPlayTrack}
            onTogglePlay={onTogglePlay}
            onToggleFavorite={onToggleFavorite}
            onPlayNext={onPlayNext}
            onAddToQueue={onAddToQueue}
            onAddToPlaylist={onAddToPlaylist}
            onDeleteTrack={onDeleteTrack}
          />
        </section>
      )}

      {/* FAVORITES VIEW */}
      {activeFilter === 'favorites' && (
        <section className="space-y-3">
          <p className="text-xs text-on-surface-variant tabular-nums">
            {favoriteTracks.length} favorited tracks
          </p>
          {favoriteTracks.length === 0 ? (
            <div className="rounded-xl bg-surface-container-low border border-outline-variant/30 p-8 text-center">
              <p className="text-sm text-on-surface-variant">
                No favorites yet. Mark any song with the heart button to collect it here.
              </p>
            </div>
          ) : (
            <TrackRows
              list={favoriteTracks}
              playlists={playlists}
              currentTrackId={currentTrackId}
              isPlaying={isPlaying}
              onPlayTrack={onPlayTrack}
              onTogglePlay={onTogglePlay}
              onToggleFavorite={onToggleFavorite}
              onPlayNext={onPlayNext}
              onAddToQueue={onAddToQueue}
              onAddToPlaylist={onAddToPlaylist}
              onDeleteTrack={onDeleteTrack}
            />
          )}
        </section>
      )}

      {/* ALBUMS VIEW */}
      {activeFilter === 'albums' && (
        <section
          className={cn(
            'grid gap-4',
            viewMode === 'grid'
              ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
              : 'grid-cols-1'
          )}
        >
          {albums.map((alb) => (
            <article
              key={`${alb.name}-${alb.artist}`}
              onClick={() =>
                alb.tracks[0] &&
                onPlayTrack(
                  alb.tracks[0],
                  alb.tracks.map((t) => t.id)
                )
              }
              className={cn(
                'group bg-surface-container rounded-xl hover:bg-surface-container-high transition-colors cursor-pointer',
                viewMode === 'grid' ? 'p-2.5' : 'p-2.5 flex items-center gap-4'
              )}
            >
              <Artwork
                src={alb.coverUrl}
                alt={alb.name}
                className={cn(
                  'rounded-lg shrink-0',
                  viewMode === 'grid' ? 'aspect-square w-full mb-2.5' : 'w-16 h-16'
                )}
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold text-on-surface truncate">
                  {alb.name}
                </h2>
                <p className="text-xs text-on-surface-variant truncate mt-0.5 tabular-nums">
                  {alb.artist} · {alb.tracks.length}{' '}
                  {alb.tracks.length === 1 ? 'track' : 'tracks'}
                </p>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* ARTISTS VIEW */}
      {activeFilter === 'artists' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {artists.map((artist) => (
            <button
              key={artist.name}
              type="button"
              onClick={() =>
                artist.tracks[0] &&
                onPlayTrack(
                  artist.tracks[0],
                  artist.tracks.map((t) => t.id)
                )
              }
              className="flex items-center gap-3.5 p-3 rounded-xl bg-surface-container hover:bg-surface-container-high transition-colors text-left cursor-pointer"
            >
              <Artwork
                src={artist.coverUrl}
                alt={artist.name}
                className="w-14 h-14 rounded-full shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-on-surface truncate">
                  {artist.name}
                </p>
                <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                  {artist.tracks.length} {artist.tracks.length === 1 ? 'track' : 'tracks'}
                </p>
              </div>
              <Play className="w-4 h-4 text-primary-container shrink-0" />
            </button>
          ))}
        </section>
      )}
    </motion.div>
  );
}

interface TrackRowsProps {
  list: Track[];
  playlists: Playlist[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, queueIds?: string[]) => void;
  onTogglePlay: () => void;
  onToggleFavorite: (trackId: string) => void;
  onPlayNext: (track: Track) => void;
  onAddToQueue: (track: Track) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onDeleteTrack: (trackId: string) => void;
}

function TrackRows({
  list,
  playlists,
  currentTrackId,
  isPlaying,
  onPlayTrack,
  onTogglePlay,
  onToggleFavorite,
  onPlayNext,
  onAddToQueue,
  onAddToPlaylist,
  onDeleteTrack,
}: TrackRowsProps) {
  return (
    <div className="space-y-1">
      {list.map((track) => {
        const active = currentTrackId === track.id;
        return (
          <div
            key={track.id}
            onClick={() =>
              active
                ? onTogglePlay()
                : onPlayTrack(
                    track,
                    list.map((t) => t.id)
                  )
            }
            className={cn(
              'group flex items-center gap-3 p-2.5 rounded-xl transition-colors cursor-pointer',
              active
                ? 'bg-surface-container-high/80'
                : 'bg-surface-container-low/60 hover:bg-surface-container-high'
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
            <div className="min-w-0 flex-1">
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
            <span className="text-xs font-mono text-on-surface-variant tabular-nums hidden sm:inline shrink-0">
              {track.format}
            </span>
            <button
              type="button"
              aria-label={track.favorite ? `Unfavorite ${track.title}` : `Favorite ${track.title}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(track.id);
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-bright/50 shrink-0 cursor-pointer"
            >
              <Heart
                className={cn(
                  'w-4 h-4',
                  track.favorite
                    ? 'text-primary-container fill-primary-container'
                    : 'text-on-surface-variant'
                )}
              />
            </button>
            <span className="text-xs font-mono text-on-surface-variant tabular-nums shrink-0 w-10 text-right">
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
        );
      })}
    </div>
  );
}
