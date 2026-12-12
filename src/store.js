// Tiny JSON-file store. Plenty for a friend group; swap for SQLite if you outgrow it.
//
// Shape: { guilds: { [guildId]: { [userId]: { [YYYY-MM-DD]: { depth, rarest } } } } }

import fs from 'node:fs';
import path from 'node:path';

const FILE = path.resolve(process.env.DATA_FILE || './data/scores.json');

function load() {
  try {
    return JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return { guilds: {} };
    throw err;
  }
}

function save(db) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, FILE); // atomic swap so a crash can't corrupt the file
}

export function getGuild(guildId) {
  return load().guilds[guildId] || {};
}

export function setEntry(guildId, userId, date, entry) {
  const db = load();
  db.guilds[guildId] ??= {};
  db.guilds[guildId][userId] ??= {};
  const existed = Boolean(db.guilds[guildId][userId][date]);
  db.guilds[guildId][userId][date] = entry;
  save(db);
  return { replaced: existed };
}

export function removeEntry(guildId, userId, date) {
  const db = load();
  const days = db.guilds[guildId]?.[userId];
  if (!days?.[date]) return false;
  delete days[date];
  if (Object.keys(days).length === 0) delete db.guilds[guildId][userId];
  save(db);
  return true;
}
