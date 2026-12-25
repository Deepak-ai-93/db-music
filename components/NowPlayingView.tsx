'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  Heart,
  Shuffle,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Repeat,
  Repeat1,
  ListMusic,
  Speaker,
  Volume2,
  VolumeX,
  Check,
  ListPlus,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { PlaybackSpeed, Playlist, RepeatMode, Track } from '@/lib/types';
import { OUTPUT_DEVICES } from '@/lib/seed-data';
import { Artwork } from './Artwork';
import { EqualizerBars } from './EqualizerBars';
import { cn, formatTime } from '@/lib/utils';

interface NowPlayingViewProps {
  open: boolean;
  track: Track | null;
  playlists: Playlist[];
  isPlaying: boolean;
  currentTimeSec: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  playbackSpeed: PlaybackSpeed;
  volume: number;
  muted: boolean;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onToggleFavorite: (trackId: string) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onCycleSpeed: () => void;
  onChangeVolume: (vol: number) => void;
  onToggleMute: () => void;
  onOpenQueue: () => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
}

export function NowPlayingView({
  open,
  track,
  playlists,
  isPlaying,
  currentTimeSec,
  shuffle,
  repeatMode,
  playbackSpeed,
  volume,
  muted,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleFavorite,
  onToggleShuffle,
  onCycleRepeat,
  onCycleSpeed,
  onChangeVolume,
  onToggleMute,
  onOpenQueue,
  onAddToPlaylist,
}: NowPlayingViewProps) {
  const [outputOpen, setOutputOpen] = useState(false);
  const [selectedDeviceId, setSelectedDeviceId] = useState(OUTPUT_DEVICES[0].id);
  const [playlistMenuOpen, setPlaylistMenuOpen] = useState(false);

  const duration = track?.durationSec || 1;
  const pct = Math.min(100, Math.max(0, (currentTimeSec / duration) * 100));

  return (
    <AnimatePresence>
      {open && track && (
        <motion.div
          initial={{ y: '100%', opacity: 0.9 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0.9 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 bg-surface-container-lowest text-on-surface flex flex-col justify-between overflow-hidden"
        >
          {/* Atmospheric Radial Ambient Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 w-[420px] h-[420px] sm:w-[540px] sm:h-[540px] rounded-full bg-primary-container/25 blur-[110px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-36 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-primary/15 blur-[90px]"
          />

          <div className="relative z-10 w-full max-w-lg lg:max-w-4xl mx-auto flex-1 flex flex-col justify-between px-6 pt-5 pb-8 sm:py-8">
            {/* Top Bar */}
            <header className="flex items-center justify-between gap-4">
              <button
                type="button"
                aria-label="Collapse Now Playing"
                onClick={() => {
                  setOutputOpen(false);
                  setPlaylistMenuOpen(false);
                  onClose();
                }}
                className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer"
              >
                <ChevronDown className="w-6 h-6" />
              </button>

              <p className="text-[11px] font-medium text-on-surface-variant tracking-wide">
                Now Playing · {track.format} · {track.source === 'local' ? 'Local File' : 'Lossless Library'}
              </p>

              <div className="relative">
                <button
                  type="button"
                  aria-label="Add to playlist"
                  onClick={() => setPlaylistMenuOpen((v) => !v)}
                  className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer"
                >
                  <ListPlus className="w-5 h-5" />
                </button>
                <AnimatePresence>
                  {playlistMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96, y: -4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: -4 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 top-12 w-56 rounded-xl bg-surface-container-high border border-outline-variant/60 shadow-2xl p-1.5 z-30"
                    >
                      <p className="px-3 py-1.5 text-xs font-medium text-on-surface-variant">
                        Add to playlist
                      </p>
                      <div className="my-1 border-t border-outline-variant/40" />
                      {playlists.map((pl) => {
                        const included = pl.trackIds.includes(track.id);
                        return (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() => {
                              onAddToPlaylist(pl.id, track.id);
                              setPlaylistMenuOpen(false);
                            }}
                            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm text-on-surface hover:bg-surface-bright/70 transition-colors cursor-pointer"
                          >
                            <span className="truncate">{pl.name}</span>
                            {included && <Check className="w-4 h-4 text-primary-container shrink-0" />}
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </header>

            {/* Centered Artwork & Controls (Stacks on mobile, balanced 2-col on desktop) */}
            <div className="my-auto py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-6 flex justify-center">
                <motion.div
                  animate={{ scale: isPlaying ? 1 : 0.95 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="relative w-full aspect-square max-w-[330px] lg:max-w-[390px] rounded-2xl overflow-hidden bg-surface-container border border-outline-variant/40 shadow-2xl"
                >
                  <Artwork
                    src={track.coverUrl}
                    alt={track.title}
                    variant={track.coverVariant}
                    className="w-full h-full"
                  />
                </motion.div>
              </div>

              <div className="lg:col-span-6 flex flex-col gap-5">
                {/* Title, Artist, Favorite */}
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h1 className="font-display font-bold text-2xl sm:text-3xl text-on-surface truncate">
                      {track.title}
                    </h1>
                    <p className="text-base text-on-surface-variant truncate mt-0.5">
                      {track.artist} · {track.album}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={track.favorite ? 'Remove favorite' : 'Favorite track'}
                    aria-pressed={track.favorite}
                    onClick={() => onToggleFavorite(track.id)}
                    className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-surface-container-high active:scale-90 transition-all shrink-0 cursor-pointer"
                  >
                    <Heart
                      className={cn(
                        'w-6 h-6',
                        track.favorite
                          ? 'text-primary-container fill-primary-container'
                          : 'text-on-surface-variant'
                      )}
                    />
                  </button>
                </div>

                {/* Live Audio Visualizer Bars */}
                <EqualizerBars
                  isPlaying={isPlaying}
                  count={24}
                  className="h-6 opacity-85"
                />

                {/* Scrubber */}
                <div className="flex flex-col gap-2">
                  <input
                    type="range"
                    min={0}
                    max={duration}
                    step={0.5}
                    value={currentTimeSec}
                    aria-label="Seek position"
                    onChange={(e) => onSeek(Number(e.target.value))}
                    className="musiq-slider w-full"
                    style={{
                      background: `linear-gradient(to right, #ff7a24 0%, #ff7a24 ${pct}%, #353534 ${pct}%, #353534 100%)`,
                      height: '5px',
                      borderRadius: '9999px',
                    }}
                  />
                  <div className="flex items-center justify-between text-xs font-mono text-on-surface-variant tabular-nums">
                    <span>{formatTime(currentTimeSec)}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                </div>

                {/* Transport Controls */}
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    aria-label="Toggle shuffle"
                    aria-pressed={shuffle}
                    onClick={onToggleShuffle}
                    className={cn(
                      'w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer',
                      shuffle ? 'text-primary-container' : 'text-on-surface-variant'
                    )}
                  >
                    <Shuffle className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    aria-label="Previous track"
                    onClick={onPrev}
                    className="w-12 h-12 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer"
                  >
                    <SkipBack className="w-7 h-7 fill-current" />
                  </button>

                  <button
                    type="button"
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    onClick={onTogglePlay}
                    className="w-16 h-16 rounded-full bg-on-surface text-surface-container-lowest flex items-center justify-center shadow-lg hover:bg-primary-fixed active:scale-95 transition-all cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="w-7 h-7 fill-current" />
                    ) : (
                      <Play className="w-7 h-7 fill-current ml-1" />
                    )}
                  </button>

                  <button
                    type="button"
                    aria-label="Next track"
                    onClick={onNext}
                    className="w-12 h-12 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer"
                  >
                    <SkipForward className="w-7 h-7 fill-current" />
                  </button>

                  <button
                    type="button"
                    aria-label={`Repeat mode: ${repeatMode}`}
                    aria-pressed={repeatMode !== 'off'}
                    onClick={onCycleRepeat}
                    className={cn(
                      'w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer',
                      repeatMode !== 'off' ? 'text-primary-container' : 'text-on-surface-variant'
                    )}
                  >
                    {repeatMode === 'one' ? (
                      <Repeat1 className="w-5 h-5" />
                    ) : (
                      <Repeat className="w-5 h-5" />
                    )}
                  </button>
                </div>

                {/* Bottom Action Row */}
                <div className="relative flex items-center justify-between pt-2">
                  <button
                    type="button"
                    aria-label="Open Queue"
                    onClick={() => {
                      onClose();
                      onOpenQueue();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer"
                  >
                    <ListMusic className="w-5 h-5" />
                    <span className="text-xs font-medium hidden sm:inline">Queue</span>
                  </button>

                  <button
                    type="button"
                    aria-label="Playback speed"
                    onClick={onCycleSpeed}
                    className="px-4 py-1.5 rounded-full bg-surface-container border border-outline-variant/50 text-xs font-mono font-medium text-on-surface hover:bg-surface-container-high active:scale-95 transition-all tabular-nums cursor-pointer"
                  >
                    {playbackSpeed.toFixed(playbackSpeed % 1 === 0 ? 1 : 2)}x
                  </button>

                  <button
                    type="button"
                    aria-label="Volume and output device"
                    onClick={() => setOutputOpen((v) => !v)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-2 rounded-full hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer',
                      outputOpen ? 'text-primary-container' : 'text-on-surface-variant hover:text-on-surface'
                    )}
                  >
                    <Speaker className="w-5 h-5" />
                  </button>

                  <AnimatePresence>
                    {outputOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }}
                        transition={{ duration: 0.16 }}
                        className="absolute right-0 bottom-12 w-72 rounded-2xl bg-surface-container-high border border-outline-variant/60 shadow-2xl p-4 space-y-4 z-30"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs text-on-surface-variant">
                            <span className="font-medium">Volume</span>
                            <span className="font-mono tabular-nums">
                              {muted ? '0%' : `${Math.round(volume * 100)}%`}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              aria-label={muted ? 'Unmute' : 'Mute'}
                              onClick={onToggleMute}
                              className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                            >
                              {muted || volume === 0 ? (
                                <VolumeX className="w-4 h-4" />
                              ) : (
                                <Volume2 className="w-4 h-4" />
                              )}
                            </button>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.01}
                              value={muted ? 0 : volume}
                              aria-label="Volume level"
                              onChange={(e) => onChangeVolume(Number(e.target.value))}
                              className="musiq-slider flex-1"
                              style={{
                                background: `linear-gradient(to right, #ff7a24 0%, #ff7a24 ${(muted ? 0 : volume) * 100}%, #353534 ${(muted ? 0 : volume) * 100}%, #353534 100%)`,
                                height: '4px',
                                borderRadius: '9999px',
                              }}
                            />
                          </div>
                        </div>

                        <div className="border-t border-outline-variant/40 pt-3 space-y-1">
                          <p className="text-[11px] font-medium text-on-surface-variant px-2 pb-1">
                            Audio Output
                          </p>
                          {OUTPUT_DEVICES.map((dev) => {
                            const selected = dev.id === selectedDeviceId;
                            return (
                              <button
                                key={dev.id}
                                type="button"
                                onClick={() => setSelectedDeviceId(dev.id)}
                                className={cn(
                                  'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer',
                                  selected
                                    ? 'bg-primary-container/15 text-primary-container'
                                    : 'text-on-surface hover:bg-surface-bright/60'
                                )}
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-medium truncate">{dev.label}</p>
                                  <p className="text-[11px] text-on-surface-variant truncate">
                                    {dev.detail}
                                  </p>
                                </div>
                                {selected && <Check className="w-4 h-4 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <div className="h-2" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
