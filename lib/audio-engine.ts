import type { Track, PlaybackSpeed } from './types';
import { getAudioBlob } from './audio-db';

function semitonesToHz(baseHz: number, semitones: number): number {
  return baseHz * Math.pow(2, semitones / 12);
}

/**
 * Unified MUSIQ Audio Engine:
 * - Plays real user-imported local audio files via HTMLAudioElement + Web Audio AnalyserNode
 * - Plays warm ambient studio-synthesized compositions for built-in catalog tracks
 * - Provides real frequency spectrum bars, seeking, playback speed, and volume control
 */
class MusiqAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;

  // Local file element playback
  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private currentObjectUrl: string | null = null;

  // Ambient synth state
  private activeOscs: OscillatorNode[] = [];
  private activeGains: GainNode[] = [];
  private chordTimer: number | null = null;
  private shimmerTimer: number | null = null;
  private synthFilter: BiquadFilterNode | null = null;
  private chordIndex = 0;

  // Transport state
  private currentTrack: Track | null = null;
  private mode: 'synth' | 'local' | null = null;
  private isPlaying = false;
  private volume = 0.78;
  private playbackRate: PlaybackSpeed = 1;
  private synthPositionSec = 0;
  private lastTickMs = 0;
  private tickTimer: number | null = null;
  private onTimeUpdate: ((sec: number) => void) | null = null;
  private onEnded: (() => void) | null = null;
  private onError: ((message: string) => void) | null = null;
  private mediaSessionHandlers: {
    onNext: () => void;
    onPrev: () => void;
  } | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.82;
      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setCallbacks(onTimeUpdate: (sec: number) => void, onEnded: () => void) {
    this.onTimeUpdate = onTimeUpdate;
    this.onEnded = onEnded;
  }

  public setErrorHandler(handler: ((message: string) => void) | null) {
    this.onError = handler;
  }

  public setMediaSessionCallbacks(handlers: {
    onNext: () => void;
    onPrev: () => void;
  }) {
    this.mediaSessionHandlers = handlers;
    this.updateMediaSession();
  }

  public getPosition(): number {
    if (this.mode === 'local' && this.audioEl && Number.isFinite(this.audioEl.duration)) {
      return this.audioEl.currentTime;
    }
    return this.synthPositionSec;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
    if (this.audioEl) {
      this.audioEl.volume = 1; // Volume governed by masterGain
    }
  }

  public setPlaybackRate(rate: PlaybackSpeed) {
    this.playbackRate = rate;
    if (this.audioEl) {
      this.audioEl.playbackRate = rate;
    }
  }

  public async loadAndPlay(track: Track, startSec = 0) {
    this.stopCurrent();
    this.currentTrack = track;
    this.synthPositionSec = Math.max(0, Math.min(track.durationSec, startSec));
    this.updateMediaSession();

    if (track.source === 'local') {
      const blob = await getAudioBlob(track.id);
      if (!blob) {
        this.failPlayback('Audio data is missing. Import the file again.');
        return;
      }

      this.mode = 'local';
      const ctx = this.ensureContext();
      if (!this.audioEl) {
        this.audioEl = new Audio();
        this.audioEl.crossOrigin = 'anonymous';
        this.audioEl.addEventListener('timeupdate', () => {
          if (this.mode === 'local' && this.audioEl) {
            this.onTimeUpdate?.(this.audioEl.currentTime);
          }
        });
        this.audioEl.addEventListener('ended', () => {
          if (this.mode === 'local') {
            this.isPlaying = false;
            this.updateMediaSession();
            this.onEnded?.();
          }
        });
        if (ctx && this.masterGain) {
          this.mediaSource = ctx.createMediaElementSource(this.audioEl);
          this.mediaSource.connect(this.masterGain);
        }
      }
      if (this.currentObjectUrl) {
        URL.revokeObjectURL(this.currentObjectUrl);
      }
      this.currentObjectUrl = URL.createObjectURL(blob);
      this.audioEl.src = this.currentObjectUrl;
      this.audioEl.playbackRate = this.playbackRate;
      try {
        this.audioEl.currentTime = startSec;
      } catch {
        // Metadata may not be ready yet; playback starts from the current position.
      }
      try {
        await this.audioEl.play();
        this.isPlaying = true;
        this.updateMediaSession();
        return;
      } catch {
        this.failPlayback('This audio file could not be played in this browser.');
        return;
      }
    }

    // Studio Ambient Synth playback
    this.mode = 'synth';
    this.isPlaying = true;
    this.startSynth(track);
    this.startTicker();
    this.updateMediaSession();
  }

  public async resume(track: Track, currentSec: number) {
    if (!this.currentTrack || this.currentTrack.id !== track.id) {
      await this.loadAndPlay(track, currentSec);
      return;
    }

    if (this.mode === 'local' && this.audioEl) {
      this.ensureContext();
      this.audioEl.playbackRate = this.playbackRate;
      try {
        await this.audioEl.play();
        this.isPlaying = true;
        this.updateMediaSession();
        return;
      } catch {
        this.failPlayback('This audio file could not be played in this browser.');
        return;
      }
    }

    if (this.currentTrack.source === 'local') {
      await this.loadAndPlay(track, currentSec);
      return;
    }

    this.mode = 'synth';
    this.synthPositionSec = currentSec;
    this.isPlaying = true;
    this.startSynth(track);
    this.startTicker();
    this.updateMediaSession();
  }

  public pause() {
    this.isPlaying = false;
    if (this.audioEl && this.mode === 'local') {
      this.audioEl.pause();
    }
    this.stopSynthNodes();
    this.stopTicker();
    this.updateMediaSession();
  }

  public seek(sec: number) {
    if (!this.currentTrack) return;
    const clamped = Math.max(0, Math.min(this.currentTrack.durationSec, sec));
    this.synthPositionSec = clamped;
    if (this.mode === 'local' && this.audioEl && isFinite(this.audioEl.duration)) {
      this.audioEl.currentTime = Math.min(this.audioEl.duration, clamped);
    }
    this.onTimeUpdate?.(clamped);
  }

  public getFrequencyBars(count: number): number[] {
    if (!this.isPlaying) {
      return Array.from({ length: count }, () => 0.16);
    }
    if (this.analyser && this.freqData) {
      this.analyser.getByteFrequencyData(this.freqData);
      const bars: number[] = [];
      const maxBin = Math.min(this.freqData.length - 1, 28);
      for (let i = 0; i < count; i++) {
        const binIdx = Math.floor((i / count) * maxBin);
        const raw = this.freqData[binIdx] / 255;
        // Blend slightly with gentle organic floor so quiet ambient passages remain lively
        bars.push(Math.max(0.18, Math.min(1, raw * 1.45)));
      }
      return bars;
    }
    return Array.from({ length: count }, (_, i) => 0.28 + 0.4 * Math.abs(Math.sin(Date.now() * 0.003 + i * 0.7)));
  }

  private startTicker() {
    this.stopTicker();
    this.lastTickMs = performance.now();
    this.tickTimer = window.setInterval(() => {
      if (!this.isPlaying || this.mode !== 'synth' || !this.currentTrack) return;
      const now = performance.now();
      const dt = ((now - this.lastTickMs) / 1000) * this.playbackRate;
      this.lastTickMs = now;
      this.synthPositionSec += dt;
      if (this.synthPositionSec >= this.currentTrack.durationSec) {
        this.synthPositionSec = this.currentTrack.durationSec;
        this.onTimeUpdate?.(this.synthPositionSec);
        this.stopSynthNodes();
        this.stopTicker();
        this.isPlaying = false;
        this.onEnded?.();
        return;
      }
      this.onTimeUpdate?.(this.synthPositionSec);
    }, 200);
  }

  private stopTicker() {
    if (this.tickTimer !== null) {
      window.clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  private startSynth(track: Track) {
    this.stopSynthNodes();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const profile = track.synthProfile ?? {
      rootHz: 110,
      bpm: 74,
      chords: [
        [0, 7, 12, 15],
        [-4, 3, 7, 12],
        [-2, 5, 10, 14],
        [-5, 2, 7, 11],
      ],
      filterHz: 680,
      shimmer: true,
      bassLevel: 0.3,
    };

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = profile.filterHz;
    filter.Q.value = 1.4;
    filter.connect(this.masterGain);
    this.synthFilter = filter;

    const playChord = () => {
      if (!this.isPlaying || !this.ctx || !this.synthFilter) return;
      const chord = profile.chords[this.chordIndex % profile.chords.length];
      this.chordIndex++;
      const chordDurSec = Math.max(3.6, (60 / profile.bpm) * 6);
      const t = this.ctx.currentTime;

      // Subtle breathing filter sweep
      this.synthFilter.frequency.cancelScheduledValues(t);
      this.synthFilter.frequency.setValueAtTime(profile.filterHz * 0.72, t);
      this.synthFilter.frequency.linearRampToValueAtTime(profile.filterHz * 1.18, t + chordDurSec * 0.5);
      this.synthFilter.frequency.linearRampToValueAtTime(profile.filterHz * 0.78, t + chordDurSec);

      chord.forEach((semi, idx) => {
        if (!this.ctx || !this.synthFilter) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 0 ? 'sine' : idx % 2 === 0 ? 'triangle' : 'sine';
        const baseFreq = semitonesToHz(profile.rootHz, semi);
        osc.frequency.setValueAtTime(baseFreq, t);
        // Gentle analog detune warmth
        osc.detune.setValueAtTime((idx - 1.5) * 4.2, t);

        const targetPeak = idx === 0 ? profile.bassLevel * 0.24 : 0.065 / Math.sqrt(chord.length);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(targetPeak, t + chordDurSec * 0.28);
        gain.gain.exponentialRampToValueAtTime(targetPeak * 0.65, t + chordDurSec * 0.75);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + chordDurSec + 1.4);

        osc.connect(gain);
        gain.connect(this.synthFilter);
        osc.start(t);
        osc.stop(t + chordDurSec + 1.6);

        this.activeOscs.push(osc);
        this.activeGains.push(gain);
      });
    };

    playChord();
    const intervalMs = Math.max(3600, (60 / profile.bpm) * 6000);
    this.chordTimer = window.setInterval(playChord, intervalMs);

    if (profile.shimmer) {
      let noteIdx = 0;
      const playPluck = () => {
        if (!this.isPlaying || !this.ctx || !this.synthFilter) return;
        const chord = profile.chords[(Math.max(0, this.chordIndex - 1)) % profile.chords.length];
        const semi = chord[noteIdx % chord.length] + 12;
        noteIdx++;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(semitonesToHz(profile.rootHz, semi), t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.032, t + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
        osc.connect(gain);
        gain.connect(this.synthFilter);
        osc.start(t);
        osc.stop(t + 2.0);
        this.activeOscs.push(osc);
        this.activeGains.push(gain);
      };
      this.shimmerTimer = window.setInterval(playPluck, Math.max(650, (60 / profile.bpm) * 1500));
    }
  }

  private stopSynthNodes() {
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.shimmerTimer !== null) {
      window.clearInterval(this.shimmerTimer);
      this.shimmerTimer = null;
    }
    const now = this.ctx?.currentTime ?? 0;
    this.activeGains.forEach((g) => {
      try {
        g.gain.cancelScheduledValues(now);
        g.gain.setTargetAtTime(0.0001, now, 0.08);
      } catch {
        // ignore
      }
    });
    this.activeOscs.forEach((o) => {
      try {
        o.stop(now + 0.25);
      } catch {
        // ignore
      }
    });
    this.activeOscs = [];
    this.activeGains = [];
    this.synthFilter = null;
  }

  private failPlayback(message: string) {
    this.isPlaying = false;
    this.mode = null;
    this.stopSynthNodes();
    this.stopTicker();
    this.onError?.(message);
    this.updateMediaSession();
  }

  private updateMediaSession() {
    if (typeof window === 'undefined' || !('mediaSession' in navigator)) return;
    const track = this.currentTrack;
    if (!track) return;

    try {
      const artworkSrc = new URL(track.coverUrl, window.location.href).href;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album,
        artwork: [
          {
            src: artworkSrc,
            sizes: '512x512',
            type: 'image/jpeg',
          },
        ],
      });
      navigator.mediaSession.playbackState = this.isPlaying ? 'playing' : 'paused';

      const session = navigator.mediaSession;
      session.setActionHandler('play', () => {
        if (!this.currentTrack) return;
        this.isPlaying = true;
        if (this.mode === 'local' && this.audioEl) {
          void this.audioEl.play().catch(() => {
            this.isPlaying = false;
            this.updateMediaSession();
          });
        } else if (this.currentTrack.source === 'synth') {
          this.startSynth(this.currentTrack);
          this.startTicker();
        } else {
          void this.loadAndPlay(this.currentTrack, this.getPosition());
        }
        this.updateMediaSession();
      });
      session.setActionHandler('pause', () => {
        this.pause();
      });
      session.setActionHandler('seekbackward', (detail) => {
        const offset = typeof detail?.seekTime === 'number' ? detail.seekTime : 10;
        this.seek(Math.max(0, this.getPosition() - offset));
      });
      session.setActionHandler('seekforward', (detail) => {
        const offset = typeof detail?.seekTime === 'number' ? detail.seekTime : 10;
        this.seek(Math.min(this.currentTrack?.durationSec ?? 0, this.getPosition() + offset));
      });
      session.setActionHandler('seekto', (detail) => {
        if (typeof detail?.seekTime === 'number' && Number.isFinite(detail.seekTime)) {
          this.seek(detail.seekTime);
        }
      });
      session.setActionHandler('nexttrack', () => {
        this.mediaSessionHandlers?.onNext();
      });
      session.setActionHandler('previoustrack', () => {
        this.mediaSessionHandlers?.onPrev();
      });
    } catch {
      // Media Session is optional; ignore unsupported handlers.
    }
  }

  private stopCurrent() {
    this.isPlaying = false;
    this.stopSynthNodes();
    this.stopTicker();
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  public dispose() {
    this.stopCurrent();
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = null;
      } catch {
        // Ignore cleanup errors
      }
    }
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
  }
}

export const audioEngine = new MusiqAudioEngine();
