export interface StorageInfo {
  supported: boolean;
  usage: number;
  quota: number;
  usagePercent: number;
  persistent: boolean;
}

export interface AudioLibraryStats {
  count: number;
  bytes: number;
}

export async function getStorageInfo(): Promise<StorageInfo> {
  if (typeof window === 'undefined' || !navigator.storage?.estimate) {
    return { supported: false, usage: 0, quota: 0, usagePercent: 0, persistent: false };
  }

  let usage = 0;
  let quota = 0;
  let persistent = false;

  try {
    const estimate = await navigator.storage.estimate();
    usage = estimate.usage ?? 0;
    quota = estimate.quota ?? 0;
  } catch {
    // Browser withheld storage estimates.
  }

  try {
    persistent = (await navigator.storage.persisted?.()) ?? false;
  } catch {
    persistent = false;
  }

  return {
    supported: true,
    usage,
    quota,
    usagePercent: quota > 0 ? Math.min(100, (usage / quota) * 100) : 0,
    persistent,
  };
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof window === 'undefined' || !navigator.storage?.persist) return false;
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, index);
  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
}