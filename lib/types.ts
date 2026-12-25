export type NavTab = 'home' | 'search' | 'library' | 'playlists';

export type LibraryFilter = 'all' | 'albums' | 'artists' | 'favorites' | 'playlists';

export type SearchFilter = 'all' | 'tracks' | 'albums' | 'artists';

export type RepeatMode = 'off' | 'all' | 'one';

export type PlaybackSpeed = 0.75 | 1 | 1.25 | 1.5;

export type AudioSourceType = 'synth' | 'local';

export interface SynthProfile {
  rootHz: number;
  bpm: number;
  chords: number[][]; // semitone offsets relative to rootHz
  filterHz: number;
  shimmer: boolean;
  bassLevel: number;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  coverUrl: string;
  coverVariant?: 'amber' | 'obsidian' | 'mercury' | 'brass' | 'eclipse' | 'aluminum';
  format: string;
  qualityLabel: string;
  favorite: boolean;
  source: AudioSourceType;
  fileName?: string;
  fileSize?: number;
  addedAt: number;
  playedAt?: number;
  synthProfile?: SynthProfile;
  isFeatured?: boolean;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  coverMode: 'collage' | 'single';
  singleCoverUrl?: string;
  createdAt: number;
}

export type ImportStatus = 'processing' | 'done' | 'duplicate' | 'error';

export interface ImportItem {
  id: string;
  fileName: string;
  status: ImportStatus;
  progress: number;
  message: string;
  trackId?: string;
  format: string;
  timestamp: number;
}

export interface PlaybackOutputDevice {
  id: string;
  label: string;
  detail: string;
}
