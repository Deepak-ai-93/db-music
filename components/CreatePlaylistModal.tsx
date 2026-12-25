'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface CreatePlaylistModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, description: string) => void;
}

export function CreatePlaylistModal({
  open,
  onClose,
  onCreate,
}: CreatePlaylistModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed, description.trim());
    setName('');
    setDescription('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-surface-container border border-outline-variant/50 shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display font-bold text-xl text-on-surface">
                New Playlist
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={onClose}
                className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="playlist-name"
                  className="block text-xs font-medium text-on-surface-variant"
                >
                  Playlist Name
                </label>
                <input
                  id="playlist-name"
                  type="text"
                  autoFocus
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Midnight Studio Sessions"
                  className="w-full rounded-xl bg-surface-container-low border border-outline-variant/50 focus:border-primary-container focus:outline-none px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/50"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="playlist-desc"
                  className="block text-xs font-medium text-on-surface-variant"
                >
                  Description
                </label>
                <textarea
                  id="playlist-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional note about the mood or listening context"
                  className="w-full rounded-xl bg-surface-container-low border border-outline-variant/50 focus:border-primary-container focus:outline-none px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/50 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-full text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-primary-container text-on-primary-container text-sm font-semibold hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                >
                  Create
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
