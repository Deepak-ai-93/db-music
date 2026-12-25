'use client';

import React from 'react';
import { Heart, Play, Pause, Shuffle } from 'lucide-react';
import { motion } from 'motion/react';
import type { Playlist, Track } from '@/lib/types';
import { Artwork } from './Artwork';
import { TrackMenu } from './TrackMenu';
import { cn, formatTime } from '@/lib/utils';

interface HomeViewProps {
  tracks: Track[];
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
  onSeeAllLibrary: () => void;
  onShuffleFavorites: () => void;
}

export function HomeView({
  tracks,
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
  onSeeAllLibrary,
  onShuffleFavorites,
}: HomeViewProps) {
  const featured = tracks.find((t) => t.isFeatured) ?? tracks[0];
  const isFeaturedActive = featured && currentTrackId === featured.id;

  const recentlyPlayed = React.useMemo(() => {
    const pickedIds = [
      'trk-analog-dreams',
      'trk-velvet-static',
      'trk-submerged',
      'trk-carbon-echo',
    ];
    const picked = pickedIds
      .map((id) => tracks.find((t) => t.id === id))
      .filter((t): t is Track => Boolean(t));
    if (picked.length >= 4) return picked;
    return tracks.slice(0, 4);
  }, [tracks]);

  const favoriteTracks = React.useMemo(
    () => tracks.filter((t) => t.favorite),
    [tracks]
  );

  const handlePlayAllFeatured = () => {
    if (!featured) return;
    if (isFeaturedActive) {
      onTogglePlay();
    } else {
      onPlayTrack(
        featured,
        tracks.map((t) => t.id)
      );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8 lg:space-y-10"
    >
      {/* Hero Greeting */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1
            className="font-display font-bold tracking-tight text-on-surface leading-[1.12] text-balance"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3.25rem)' }}
          >
            Your music.
            <br />
            <span className="text-on-surface-variant">Your world.</span>
          </h1>
        </div>
        <p className="text-sm text-on-surface-variant whitespace-nowrap shrink-0 tabular-nums">
          {tracks.length} tracks · {favoriteTracks.length} favorites
        </p>
      </section>

      {/* Featured Album Card with Adaptive #FF7A24 Ambient Glow */}
      {featured && (
        <section className="relative">
          <div
            aria-hidden="true"
            className="absolute -inset-2 rounded-2xl bg-primary-container/20 blur-3xl pointer-events-none"
          />
          <div className="relative bg-surface-container/90 backdrop-blur-xl border border-outline-variant/40 rounded-2xl p-4 sm:p-6 overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center gap-5 md:gap-8">
              <div
                onClick={handlePlayAllFeatured}
                className="relative aspect-square w-full md:w-64 lg:w-72 shrink-0 rounded-xl overflow-hidden cursor-pointer group"
              >
                <Artwork
                  src={featured.coverUrl}
                  alt={featured.title}
                  variant={featured.coverVariant}
                  className="w-full h-full"
                  imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <p className="text-xs font-medium tracking-wide text-primary">
                    Featured Album · {featured.format} · 24-bit Lossless
                  </p>
                  <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-on-surface tracking-tight text-balance">
                    {featured.title}
                  </h2>
                  <p className="text-base text-on-surface-variant">
                    {featured.artist} · {formatTime(featured.durationSec)}
                  </p>
                  <p className="text-sm text-on-surface-variant/85 max-w-xl leading-relaxed hidden md:block">
                    Warm obsidian synth textures and analog tape resonance mastered for
                    unhurried late-night listening on studio hardware.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handlePlayAllFeatured}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary-container text-on-primary-container font-semibold text-sm hover:brightness-110 active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isFeaturedActive && isPlaying ? (
                      <>
                        <Pause className="w-4 h-4 fill-current" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        <span>Play All</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onShuffleFavorites}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container-high text-on-surface text-sm font-medium hover:bg-surface-bright active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Shuffle className="w-4 h-4 text-primary" />
                    <span>Shuffle Favorites</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Recently Played */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display font-semibold text-lg sm:text-xl text-on-surface">
            Recently Played
          </h3>
          <button
            type="button"
            onClick={onSeeAllLibrary}
            className="text-xs font-medium text-primary hover:text-primary-fixed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            See all
          </button>
        </div>

        <div className="flex md:grid md:grid-cols-4 gap-4 overflow-x-auto md:overflow-visible no-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0">
          {recentlyPlayed.map((track) => {
            const active = currentTrackId === track.id;
            return (
              <div
                key={track.id}
                onClick={() =>
                  active
                    ? onTogglePlay()
                    : onPlayTrack(
                        track,
                        recentlyPlayed.map((t) => t.id)
                      )
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    active
                      ? onTogglePlay()
                      : onPlayTrack(
                          track,
                          recentlyPlayed.map((t) => t.id)
                        );
                  }
                }}
                className="group w-40 md:w-auto shrink-0 bg-surface-container border border-outline-variant/25 rounded-xl p-2.5 sm:p-3 hover:bg-surface-container-high transition-colors cursor-pointer active:scale-[0.98]"
              >
                <div className="relative aspect-square w-full rounded-lg overflow-hidden mb-2.5">
                  <Artwork
                    src={track.coverUrl}
                    alt={track.title}
                    variant={track.coverVariant}
                    className="w-full h-full"
                    imgClassName="transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    className={cn(
                      'absolute right-2 bottom-2 w-9 h-9 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shadow-lg transition-all duration-150',
                      active
                        ? 'opacity-100 scale-100'
                        : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
                    )}
                  >
                    {active && isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </div>
                </div>
                <p
                  className={cn(
                    'text-sm font-semibold truncate',
                    active ? 'text-primary-container' : 'text-on-surface'
                  )}
                >
                  {track.title}
                </p>
                <p className="text-xs text-on-surface-variant truncate mt-0.5">
                  {track.artist}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Your Favorite Tracks */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display font-semibold text-lg sm:text-xl text-on-surface">
            Your Favorite Tracks
          </h3>
          <span className="text-xs text-on-surface-variant tabular-nums whitespace-nowrap shrink-0">
            {favoriteTracks.length} tracks
          </span>
        </div>

        {favoriteTracks.length === 0 ? (
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/30 p-8 text-center">
            <p className="text-sm text-on-surface-variant">
              Tap the heart icon on any track to keep your favorites close at hand.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {favoriteTracks.map((track) => {
              const active = currentTrackId === track.id;
              return (
                <div
                  key={track.id}
                  onClick={() =>
                    active
                      ? onTogglePlay()
                      : onPlayTrack(
                          track,
                          favoriteTracks.map((t) => t.id)
                        )
                  }
                  className={cn(
                    'group flex items-center justify-between gap-3 p-2.5 rounded-xl transition-colors cursor-pointer',
                    active
                      ? 'bg-surface-container-high/80'
                      : 'hover:bg-surface-container-high/60'
                  )}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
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
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <span className="text-xs font-mono text-on-surface-variant tabular-nums hidden sm:inline">
                      {track.format}
                    </span>
                    <span className="text-xs font-mono text-on-surface-variant tabular-nums w-10 text-right">
                      {formatTime(track.durationSec)}
                    </span>
                    <button
                      type="button"
                      aria-label={track.favorite ? `Unfavorite ${track.title}` : `Favorite ${track.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(track.id);
                      }}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-primary-container hover:bg-surface-bright/50 active:scale-90 transition-transform"
                    >
                      <Heart
                        className={cn(
                          'w-4 h-4',
                          track.favorite ? 'fill-primary-container' : 'text-on-surface-variant'
                        )}
                      />
                    </button>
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
    </motion.div>
  );
}
