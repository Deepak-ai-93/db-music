'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  X,
  Upload,
  FolderOpen,
  FileAudio,
  CheckCircle2,
  Copy,
  AlertCircle,
  Music2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DeviceStoragePanel } from './DeviceStoragePanel';
import type { ImportItem } from '@/lib/types';
import {
  ACCEPTED_AUDIO_EXTENSIONS,
  ACCEPTED_AUDIO_FORMATS,
  cn,
} from '@/lib/utils';

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  importHistory: ImportItem[];
  onFilesSelected: (files: File[]) => void;
  onPlayImportedTrack: (trackId: string) => void;
}

export function ImportModal({
  open,
  onClose,
  importHistory,
  onFilesSelected,
  onPlayImportedTrack,
}: ImportModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      onFilesSelected(files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      onFilesSelected(files);
    }
    e.target.value = '';
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-surface/95 backdrop-blur-xl flex flex-col overflow-y-auto"
        >
          {/* Top Header */}
          <header className="sticky top-0 z-10 bg-surface/85 backdrop-blur-xl border-b border-outline-variant/25">
            <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
              <button
                type="button"
                aria-label="Back"
                onClick={onClose}
                className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <span className="font-display font-bold text-lg tracking-tight text-on-surface">
                MUSIQ
              </span>
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </header>

          {/* Main Content */}
          <motion.main
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8"
          >
            <section className="space-y-1.5">
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-on-surface tracking-tight">
                Import Local Audio
              </h1>
              <p className="text-sm text-on-surface-variant">
                Add tracks from your device to your offline library. Files remain stored locally in your browser.
              </p>
            </section>

            {/* Dashed Glassmorphic Dropzone */}
            <section
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={cn(
                'relative overflow-hidden rounded-2xl bg-surface-container/75 backdrop-blur-xl border-2 border-dashed p-8 sm:p-10 flex flex-col items-center text-center transition-colors',
                dragging
                  ? 'border-primary-container bg-primary-container/10'
                  : 'border-outline-variant'
              )}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full bg-primary-container/15 blur-3xl"
              />
              <div className="relative z-10 w-14 h-14 rounded-full bg-surface-container-high border border-outline-variant/60 flex items-center justify-center text-primary-container mb-4">
                <Upload className="w-6 h-6" />
              </div>
              <h2 className="relative z-10 text-base font-semibold text-on-surface mb-1">
                {dragging ? 'Release to import audio' : 'Drop audio files here'}
              </h2>
              <p className="relative z-10 text-sm text-on-surface-variant mb-6">
                High-resolution and lossless formats supported
              </p>

              <input
                ref={inputRef}
                type="file"
                multiple
                accept={ACCEPTED_AUDIO_EXTENSIONS}
                onChange={handleChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="relative z-10 w-full max-w-xs py-3 px-6 rounded-full bg-primary-container text-on-primary-container text-sm font-semibold flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                <FolderOpen className="w-4 h-4" />
                <span>Browse Device Files</span>
              </button>

              <p className="relative z-10 mt-6 text-[11px] font-mono tracking-wide text-on-surface-variant">
                {ACCEPTED_AUDIO_FORMATS.join(' · ')}
              </p>
            </section>

            {/* Device Storage & Install */}
            <DeviceStoragePanel refreshKey={importHistory.length} />

            {/* Recent Imports */}
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-lg text-on-surface">
                  Recent Imports
                </h2>
                <span className="text-xs text-on-surface-variant tabular-nums">
                  {importHistory.length}{' '}
                  {importHistory.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              <div className="space-y-2.5">
                {importHistory.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (item.status === 'done' && item.trackId) {
                        onPlayImportedTrack(item.trackId);
                        onClose();
                      }
                    }}
                    className={cn(
                      'rounded-xl bg-surface-container-low border border-outline-variant/40 p-3.5 space-y-2.5 transition-colors',
                      item.status === 'done' && item.trackId
                        ? 'hover:bg-surface-container-high cursor-pointer'
                        : ''
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center shrink-0">
                          {item.status === 'processing' && (
                            <FileAudio className="w-5 h-5 text-primary-container" />
                          )}
                          {item.status === 'done' && (
                            <Music2 className="w-5 h-5 text-on-surface-variant" />
                          )}
                          {item.status === 'duplicate' && (
                            <Copy className="w-4 h-4 text-primary" />
                          )}
                          {item.status === 'error' && (
                            <AlertCircle className="w-5 h-5 text-error" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-on-surface truncate">
                            {item.fileName}
                          </p>
                          <p
                            className={cn(
                              'text-xs truncate mt-0.5',
                              item.status === 'processing'
                                ? 'text-primary'
                                : item.status === 'error'
                                ? 'text-error'
                                : 'text-on-surface-variant'
                            )}
                          >
                            {item.message}
                          </p>
                        </div>
                      </div>

                      {item.status === 'processing' && (
                        <span className="text-xs font-mono text-on-surface tabular-nums shrink-0">
                          {Math.round(item.progress)}%
                        </span>
                      )}
                      {item.status === 'done' && (
                        <CheckCircle2 className="w-5 h-5 text-tertiary shrink-0" />
                      )}
                      {item.status === 'duplicate' && (
                        <span className="text-xs text-primary shrink-0">Skipped</span>
                      )}
                      {item.status === 'error' && (
                        <span className="text-xs text-error shrink-0">Failed</span>
                      )}
                    </div>

                    {item.status === 'processing' && (
                      <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary-container transition-all duration-200"
                          style={{ width: `${Math.min(100, Math.max(8, item.progress))}%` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </motion.main>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
