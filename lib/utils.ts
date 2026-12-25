import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function formatTotalDuration(seconds: number): string {
  const totalMins = Math.max(1, Math.round(seconds / 60));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${mins}m`;
}

export const ACCEPTED_AUDIO_FORMATS = ['MP3', 'WAV', 'FLAC', 'M4A', 'AAC', 'OGG', 'OPUS'];
export const ACCEPTED_AUDIO_EXTENSIONS = '.mp3,.wav,.flac,.m4a,.aac,.ogg,.opus,audio/*';

export function getAudioExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  if (idx === -1) return 'AUDIO';
  return fileName.slice(idx + 1).toUpperCase().slice(0, 6);
}

export function parseAudioFileName(fileName: string): { title: string; artist: string; album: string } {
  const base = fileName.replace(/\.[^/.]+$/, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const dashSplit = base.split(/\s+[-–]\s+/);
  if (dashSplit.length >= 2) {
    return {
      artist: dashSplit[0].trim() || 'Local Artist',
      title: dashSplit.slice(1).join(' - ').trim() || base,
      album: 'Local Imports',
    };
  }
  return {
    title: base || 'Untitled Track',
    artist: 'Local Artist',
    album: 'Local Imports',
  };
}

export function readAudioFileDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const cleanup = () => {
      audio.src = '';
      URL.revokeObjectURL(url);
    };
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(210);
    }, 3000);
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? Math.round(audio.duration) : 210;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(210);
    };
    audio.src = url;
  });
}
