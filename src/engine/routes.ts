import { TrackId } from '../types/game';

/**
 * Resolves clean relative multi-page URLs that work seamlessly on:
 * - Vite dev server (http://localhost:5173/ and http://localhost:5173/sql/)
 * - Vite preview
 * - GitHub Pages project subpaths (https://<user>.github.io/DBGame/ and /DBGame/sql/)
 * - Custom root domains (https://dbgame.dev/ and /sql/)
 */
export function getHubUrl(fromTrack?: TrackId): string {
  return fromTrack ? '../' : './';
}

export function getTrackUrl(targetTrack: TrackId, currentTrack?: TrackId): string {
  if (currentTrack === targetTrack) {
    return './';
  }
  return currentTrack ? `../${targetTrack}/` : `./${targetTrack}/`;
}

export function getShareableTrackPath(trackId: TrackId): string {
  if (typeof window === 'undefined') return `/${trackId}/`;
  const url = new URL(getTrackUrl(trackId, detectCurrentTrack()), window.location.href);
  return url.href;
}

export function detectCurrentTrack(): TrackId | undefined {
  if (typeof window === 'undefined') return undefined;
  const segments = window.location.pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1];
  const valid: TrackId[] = ['sql', 'redis', 'mongodb', 'nosql', 'graph', 'search'];
  if (valid.includes(last as TrackId)) return last as TrackId;
  const secondLast = segments[segments.length - 2];
  if (last === 'index.html' && valid.includes(secondLast as TrackId)) {
    return secondLast as TrackId;
  }
  return undefined;
}
