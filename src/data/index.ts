import { RecallCard, TrackCurriculum, TrackId, WorldDefinition } from '../types/game';
import { GRAPH_TRACK } from './tracks/graphTrack';
import { MONGO_TRACK } from './tracks/mongoTrack';
import { NOSQL_TRACK } from './tracks/nosqlTrack';
import { REDIS_TRACK } from './tracks/redisTrack';
import { SEARCH_TRACK } from './tracks/searchTrack';
import { SQL_TRACK } from './tracks/sqlTrack';

export const TRACK_CURRICULA: Record<TrackId, TrackCurriculum> = {
  sql: SQL_TRACK,
  redis: REDIS_TRACK,
  mongodb: MONGO_TRACK,
  nosql: NOSQL_TRACK,
  graph: GRAPH_TRACK,
  search: SEARCH_TRACK,
};

export const ALL_CURRICULA: TrackCurriculum[] = [
  SQL_TRACK,
  REDIS_TRACK,
  MONGO_TRACK,
  NOSQL_TRACK,
  GRAPH_TRACK,
  SEARCH_TRACK,
];

export const ALL_WORLDS: WorldDefinition[] = ALL_CURRICULA.flatMap((c) => c.worlds);

export const ALL_RECALL_CARDS: RecallCard[] = ALL_WORLDS.flatMap((w) => w.recallCards);

export function getTrackCurriculum(trackId: TrackId): TrackCurriculum {
  return TRACK_CURRICULA[trackId];
}
