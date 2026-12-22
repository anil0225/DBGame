import React from 'react';
import ReactDOM from 'react-dom/client';
import '../index.css';
import { TrackApp } from '../components/TrackApp';
import { TrackId } from '../types/game';

export function mountTrackApp(trackId: TrackId) {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <TrackApp trackId={trackId} />
    </React.StrictMode>
  );
}
