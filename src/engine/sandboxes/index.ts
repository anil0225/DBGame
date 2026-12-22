import { SandboxExecutionResult, SandboxQueryMission, TrackId } from '../../types/game';
import { graphSandbox } from './graphSandbox';
import { mongoSandbox } from './mongoSandbox';
import { nosqlSandbox } from './nosqlSandbox';
import { redisSandbox } from './redisSandbox';
import { resetSqlSandbox, runSqlQuery } from './sqlSandbox';
import { searchSandbox } from './searchSandbox';

export async function runTrackSandbox(
  trackId: TrackId,
  query: string
): Promise<SandboxExecutionResult> {
  switch (trackId) {
    case 'sql':
      return runSqlQuery(query);
    case 'redis':
      return redisSandbox.executeScript(query);
    case 'mongodb':
      return mongoSandbox.execute(query);
    case 'nosql':
      return nosqlSandbox.execute(query);
    case 'graph':
      return graphSandbox.execute(query);
    case 'search':
      return searchSandbox.execute(query);
  }
}

export async function resetTrackSandbox(trackId: TrackId): Promise<void> {
  switch (trackId) {
    case 'sql':
      await resetSqlSandbox();
      return;
    case 'redis':
      redisSandbox.seed();
      return;
    case 'mongodb':
      mongoSandbox.reset();
      return;
    case 'nosql':
      nosqlSandbox.reset();
      return;
    case 'graph':
      graphSandbox.reset();
      return;
    case 'search':
      searchSandbox.reset();
      return;
  }
}

export function validateSandboxMission(
  mission: SandboxQueryMission,
  query: string,
  result: SandboxExecutionResult
): { passed: boolean; feedback: string } {
  if (!result.ok) {
    return { passed: false, feedback: result.error || 'Query execution failed.' };
  }

  const lowerQuery = query.toLowerCase();
  if (mission.validation.mustContainQueryTokens) {
    for (const token of mission.validation.mustContainQueryTokens) {
      if (!lowerQuery.includes(token.toLowerCase())) {
        return {
          passed: false,
          feedback: `Your query executed, but make sure to use '${token}' to practice the target pattern.`,
        };
      }
    }
  }

  const serializedOutput = [
    result.textOutput || '',
    result.columns?.join(' ') || '',
    result.rows?.map((r) => r.join(' ')).join('\n') || '',
    result.planLines?.join('\n') || '',
  ]
    .join('\n')
    .toLowerCase();

  if (mission.validation.mustContainOutput) {
    for (const expected of mission.validation.mustContainOutput) {
      if (!serializedOutput.includes(expected.toLowerCase())) {
        return {
          passed: false,
          feedback: `Output is missing expected result '${expected}'. Check your filters, grouping, or syntax!`,
        };
      }
    }
  }

  const rowCount =
    result.rows?.length ??
    (Array.isArray(result.jsonOutput) ? result.jsonOutput.length : result.jsonOutput ? 1 : 0);

  if (
    mission.validation.mustMatchRowCount !== undefined &&
    rowCount !== mission.validation.mustMatchRowCount
  ) {
    return {
      passed: false,
      feedback: `Expected ${mission.validation.mustMatchRowCount} result rows, got ${rowCount}.`,
    };
  }

  if (
    mission.validation.minResultCount !== undefined &&
    rowCount < mission.validation.minResultCount
  ) {
    return {
      passed: false,
      feedback: `Expected at least ${mission.validation.minResultCount} results, got ${rowCount}.`,
    };
  }

  return { passed: true, feedback: mission.explanation };
}
