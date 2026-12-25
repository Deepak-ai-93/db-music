'use client';

import React from 'react';
import {
  Home,
  Search,
  Library,
  ListMusic,
  Plus,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Heart,
  Maximize2,
} from 'lucide-react';
import type { NavTab, PlaybackSpeed, Playlist, RepeatMode, Track } from '@/lib/types';
import { COVERS } from '@/lib/seed-data';
import { Artwork } from './Artwork';
import { cn, formatTime } from '@/lib/utils';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  playlists: Playlist[];
  selectedPlaylistId: string | null;
  onOpenPlaylist: (id: string) => void;
  onOpenImport: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'search', label: 'Search', Icon: Search },
  { id: 'library', label: 'Library', Icon: Library },
  { id: 'playlists', label: 'Playlists', Icon: ListMusic },
];

export function DesktopSidebar({
  activeTab,
  onSelectTab,
  playlists,
  selectedPlaylistId,
  onOpenPlaylist,
  onOpenImport,
}: SidebarProps) {
  return (
    <aside className="hidden md:flex md:flex-col md:w-60 lg:w-64 shrink-0 bg-surface-container-lowest border-r border-outline-variant/25 h-screen sticky top-0 pb-24">
      <div className="px-5 pt-6 pb-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="font-display font-extrabold text-xl tracking-tight text-on-surface cursor-pointer whitespace-nowrap"
        >
          MUSIQ
        </button>
        <div className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-outline-variant/50 shrink-0">
          <Artwork src={COVERS.avatar} alt="Listener profile" className="w-full h-full" />
        </div>
      </div>

      <nav aria-label="Main navigation" className="px-3 space-y-1">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id && !selectedPlaylistId;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={cn(
                'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer',
                active
                  ? 'bg-primary-container/15 text-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-3 pt-5">
        <button
          type="button"
          onClick={onOpenImport}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-primary-container text-on-primary-container text-sm font-semibold hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Import Music</span>
        </button>
      </div>

      <div className="mt-7 px-5 pb-2">
        <p className="text-[11px] font-medium text-on-surface-variant/80">
          Your Playlists
        </p>
      </div>
      <div className="flex-1 overflow-y-auto no-scrollbar px-3 space-y-0.5">
        {playlists.map((pl) => {
          const active = selectedPlaylistId === pl.id;
          return (
            <button
              key={pl.id}
              type="button"
              onClick={() => onOpenPlaylist(pl.id)}
              className={cn(
                'w-full text-left px-3.5 py-2 rounded-lg text-sm truncate transition-colors cursor-pointer',
                active
                  ? 'bg-surface-container-high text-on-surface font-medium'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
              )}
            >
              {pl.name}
            </button>
          );
        })}
      </div>
    </aside>
  );
}

interface MobileHeaderProps {
  onSelectHome: () => void;
  onOpenImport: () => void;
}

export function MobileTopBar({ onSelectHome, onOpenImport }: MobileHeaderProps) {
  return (
    <header className="md:hidden sticky top-0 z-30 bg-surface/85 backdrop-blur-xl border-b border-outline-variant/20 pt-[env(safe-area-inset-top,0px)]">
      <div className="flex items-center justify-between px-4 h-14">
        <button
          type="button"
          onClick={onSelectHome}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-outline-variant/50 shrink-0">
            <Artwork src={COVERS.avatar} alt="Listener profile" className="w-full h-full" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-on-surface whitespace-nowrap">
            MUSIQ
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenImport}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-container-high text-on-surface text-xs font-medium hover:bg-surface-bright active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-primary-container" />
          <span>Import Music</span>
        </button>
      </div>
    </header>
  );
}

interface PlayerBarProps {
  track: Track | null;
  isPlaying: boolean;
  currentTimeSec: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  playbackSpeed: PlaybackSpeed;
  volume: number;
  muted: boolean;
  onExpand: () => void;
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
}

export function PersistentPlayerBar({
  track,
  isPlaying,
  currentTimeSec,
  shuffle,
  repeatMode,
  playbackSpeed,
  volume,
  muted,
  onExpand,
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
}: PlayerBarProps) {
  if (!track) return null;
  const duration = track.durationSec || 1;
  const pct = Math.min(100, Math.max(0, (currentTimeSec / duration) * 100));

  return (
    <>
      {/* Mobile floating glassmorphic Mini-Player */}
      <div className="md:hidden fixed bottom-[calc(64px+env(safe-area-inset-bottom,0px))] left-3 right-3 z-40 rounded-xl bg-surface-container/90 backdrop-blur-xl border border-outline-variant/40 overflow-hidden shadow-xl">
        <div
          onClick={onExpand}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onExpand();
            }
          }}
          className="flex items-center justify-between gap-3 px-3 py-2 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Artwork
              src={track.coverUrl}
              alt={track.title}
              variant={track.coverVariant}
              className="w-10 h-10 rounded-lg shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-on-surface truncate">
                {track.title}
              </p>
              <p className="text-xs text-on-surface-variant truncate">
                {track.artist}
              </p>
            </div>
          </div>

          <div
            className="flex items-center gap-1 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label={isPlaying ? 'Pause' : 'Play'}
              onClick={onTogglePlay}
              className="w-9 h-9 rounded-full bg-inverse-surface text-inverse-on-surface flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              aria-label="Next track"
              onClick={onNext}
              className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface active:scale-95 transition-transform cursor-pointer"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>
          </div>
        </div>
        <div className="w-full h-[2px] bg-surface-variant/60">
          <div
            className="h-full bg-primary-container transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Desktop Studio Bottom Bar */}
      <footer className="hidden md:flex fixed bottom-0 left-0 right-0 z-40 h-20 bg-surface-container-low/95 backdrop-blur-xl border-t border-outline-variant/35 px-5 lg:px-6 items-center justify-between gap-6">
        {/* Track Info */}
        <div className="flex items-center gap-3.5 min-w-0 w-72 shrink-0">
          <button
            type="button"
            onClick={onExpand}
            className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 group cursor-pointer"
            aria-label="Open Now Playing view"
          >
            <Artwork
              src={track.coverUrl}
              alt={track.title}
              variant={track.coverVariant}
              className="w-full h-full"
            />
            <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <Maximize2 className="w-4 h-4 text-on-surface" />
            </div>
          </button>
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={onExpand}
              className="block text-sm font-semibold text-on-surface hover:text-primary transition-colors truncate max-w-full cursor-pointer text-left"
            >
              {track.title}
            </button>
            <p className="text-xs text-on-surface-variant truncate">{track.artist}</p>
          </div>
          <button
            type="button"
            aria-label={track.favorite ? 'Remove favorite' : 'Favorite track'}
            onClick={() => onToggleFavorite(track.id)}
            className="p-2 rounded-full hover:bg-surface-container-high shrink-0 cursor-pointer"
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
        </div>

        {/* Centered Transport + Scrubber */}
        <div className="flex-1 max-w-xl flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Toggle shuffle"
              onClick={onToggleShuffle}
              className={cn(
                'p-1.5 rounded-full hover:bg-surface-container-high transition-colors cursor-pointer',
                shuffle ? 'text-primary-container' : 'text-on-surface-variant'
              )}
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Previous track"
              onClick={onPrev}
              className="p-1.5 rounded-full text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>
            <button
              type="button"
              aria-label={isPlaying ? 'Pause' : 'Play'}
              onClick={onTogglePlay}
              className="w-9 h-9 rounded-full bg-on-surface text-surface-container-lowest flex items-center justify-center hover:bg-primary-fixed active:scale-95 transition-all cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              aria-label="Next track"
              onClick={onNext}
              className="p-1.5 rounded-full text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>
            <button
              type="button"
              aria-label={`Repeat mode: ${repeatMode}`}
              onClick={onCycleRepeat}
              className={cn(
                'p-1.5 rounded-full hover:bg-surface-container-high transition-colors cursor-pointer',
                repeatMode !== 'off' ? 'text-primary-container' : 'text-on-surface-variant'
              )}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="w-full flex items-center gap-2.5">
            <span className="text-[11px] font-mono text-on-surface-variant tabular-nums w-9 text-right">
              {formatTime(currentTimeSec)}
            </span>
            <input
              type="range"
              min={0}
              max={duration}
              step={0.5}
              value={currentTimeSec}
              aria-label="Seek position"
              onChange={(e) => onSeek(Number(e.target.value))}
              className="musiq-slider flex-1"
              style={{
                background: `linear-gradient(to right, #ff7a24 0%, #ff7a24 ${pct}%, #353534 ${pct}%, #353534 100%)`,
                height: '4px',
                borderRadius: '9999px',
              }}
            />
            <span className="text-[11px] font-mono text-on-surface-variant tabular-nums w-9">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Right Controls: Speed, Queue, Volume, Expand */}
        <div className="flex items-center justify-end gap-2.5 w-72 shrink-0">
          <button
            type="button"
            onClick={onCycleSpeed}
            aria-label="Playback speed"
            className="px-2.5 py-1 rounded-full bg-surface-container-high text-[11px] font-mono text-on-surface hover:bg-surface-bright tabular-nums cursor-pointer"
          >
            {playbackSpeed.toFixed(playbackSpeed % 1 === 0 ? 1 : 2)}x
          </button>
          <button
            type="button"
            onClick={onOpenQueue}
            aria-label="Open queue"
            className="p-2 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
          >
            <ListMusic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="p-2 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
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
            aria-label="Volume"
            onChange={(e) => onChangeVolume(Number(e.target.value))}
            className="musiq-slider w-24"
            style={{
              background: `linear-gradient(to right, #ff7a24 0%, #ff7a24 ${(muted ? 0 : volume) * 100}%, #353534 ${(muted ? 0 : volume) * 100}%, #353534 100%)`,
              height: '4px',
              borderRadius: '9999px',
            }}
          />
        </div>
      </footer>
    </>
  );
}

interface MobileBottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

export function MobileBottomNav({ activeTab, onSelectTab }: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Primary Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface-container/90 backdrop-blur-xl border-t border-outline-variant/25 pb-[env(safe-area-inset-bottom,0px)]"
    >
      <div className="grid grid-cols-4 items-center px-2 h-16">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelectTab(id)}
              className="flex flex-col items-center justify-center py-1 cursor-pointer active:scale-95 transition-transform"
            >
              <div
                className={cn(
                  'px-4 py-1 rounded-full transition-colors',
                  active
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant'
                )}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span
                className={cn(
                  'text-[10px] mt-0.5 font-medium',
                  active ? 'text-primary-container' : 'text-on-surface-variant'
                )}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
