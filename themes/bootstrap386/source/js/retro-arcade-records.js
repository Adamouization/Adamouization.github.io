export const storageKey = 'retro-arcade-records';

const controls = document.getElementById('achievement-backup-controls');
const policies = new Map(JSON.parse(controls.dataset.arcadeRecordPolicies));
const emptyRecord = { best: null, wins: 0 };
let unsaved = {};

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validScore(score, policy) {
  return Number.isSafeInteger(score) && score >= (policy === 'low' || policy === 'time' ? 1 : 0);
}

function validWins(wins) {
  return Number.isSafeInteger(wins) && wins >= 0;
}

function validTime(elapsedMs, best) {
  return Number.isFinite(elapsedMs) && elapsedMs >= 0 && Math.max(1, Math.ceil(elapsedMs / 1000)) === best;
}

export function validBackupRecords(records) {
  if (!isRecord(records) || Object.keys(records).length !== policies.size) return false;
  for (const [id, policy] of policies) {
    const record = records[id];
    if (!Object.hasOwn(records, id) || !isRecord(record) || !Object.hasOwn(record, 'best') ||
        !Object.hasOwn(record, 'wins') ||
        (record.best !== null && !validScore(record.best, policy)) || !validWins(record.wins)) return false;
    const hasTime = Object.hasOwn(record, 'elapsedMs');
    if (Object.keys(record).length !== (hasTime ? 3 : 2) ||
        (hasTime && (policy !== 'time' || !validTime(record.elapsedMs, record.best)))) return false;
  }
  return true;
}

export function parseRecords(raw) {
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    // An invalid local record can be recovered from a backup.
  }
  const records = {};
  for (const [id, policy] of policies) {
    const stored = saved?.[id];
    if (!isRecord(stored)) continue;
    const best = validScore(stored.best, policy) ? stored.best : null;
    const wins = validWins(stored.wins) ? stored.wins : 0;
    if (best === null && wins === 0) continue;
    records[id] = { best, wins };
    if (policy === 'time' && validTime(stored.elapsedMs, best)) records[id].elapsedMs = stored.elapsedMs;
  }
  return records;
}

function betterScore(local, candidate, policy) {
  if (candidate.best === null) return false;
  if (local.best === null) return true;
  if (policy === 'low') return candidate.best < local.best;
  if (policy !== 'time') return candidate.best > local.best;

  const localTime = local.elapsedMs ?? local.best * 1000;
  const candidateTime = candidate.elapsedMs ?? candidate.best * 1000;
  return candidateTime < localTime ||
    (candidateTime === localTime && candidate.elapsedMs !== undefined && local.elapsedMs === undefined);
}

function mergeRecord(local, candidate, policy) {
  const best = betterScore(local, candidate, policy) ? candidate : local;
  return { ...best, wins: Math.max(local.wins, candidate.wins) };
}

export function mergeRecords(current, incoming) {
  const records = {};
  for (const [id, policy] of policies) {
    const record = mergeRecord(current[id] ?? emptyRecord, incoming[id] ?? emptyRecord, policy);
    if (record.best !== null || record.wins > 0) records[id] = record;
  }
  return records;
}

export function withUnsavedRecords(records) {
  return mergeRecords(records, unsaved);
}

export function backupRecords(records) {
  return Object.fromEntries(Array.from(policies.keys(), id => [id, records[id] ?? emptyRecord]));
}

export function clearUnsavedRecords() {
  unsaved = {};
}

export function readRecords(fallback = {}) {
  try {
    return withUnsavedRecords(parseRecords(localStorage.getItem(storageKey)));
  } catch {
    return withUnsavedRecords(fallback);
  }
}

export function recordResult(id, phase, { score, won, elapsedMs }, displayed) {
  const policy = policies.get(id);
  const finishedWin = phase === 'finish' && won === true;
  if ((policy === 'time' || policy === 'low') && !finishedWin) return displayed;
  if (policy === 'finish' && phase !== 'finish') return displayed;

  const records = readRecords(displayed);
  const local = records[id] ?? emptyRecord;
  const candidate = {
    best: validScore(score, policy) ? score : null,
    wins: finishedWin ? Math.min(local.wins + 1, Number.MAX_SAFE_INTEGER) : local.wins
  };
  if (policy === 'time' && validTime(elapsedMs, candidate.best)) candidate.elapsedMs = elapsedMs;
  const next = mergeRecord(local, candidate, policy);
  if (next.best !== local.best || next.wins !== local.wins || next.elapsedMs !== local.elapsedMs) {
    records[id] = next;
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
      clearUnsavedRecords();
    } catch {
      // Keep the result for this visit; later plays or a backup can save it.
      unsaved[id] = next;
    }
  }
  return records;
}
