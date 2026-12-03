import fs from 'fs';
import os from 'os';
import path from 'path';
import type { StudentProfile } from '../src/types/career.ts';
import { DEFAULT_PROFILES } from './seedData.ts';

function resolveDataDir(): string {
  const preferred = path.resolve(process.cwd(), '.data');
  try {
    if (!fs.existsSync(preferred)) {
      fs.mkdirSync(preferred, { recursive: true });
    }
    fs.accessSync(preferred, fs.constants.W_OK);
    return preferred;
  } catch {
    const tmpFallback = path.join(os.tmpdir(), 'careeros-data');
    if (!fs.existsSync(tmpFallback)) {
      fs.mkdirSync(tmpFallback, { recursive: true });
    }
    return tmpFallback;
  }
}

const DATA_DIR = resolveDataDir();
const STORE_PATH = path.resolve(DATA_DIR, 'careeros_store.json');

interface StoreShape {
  profiles: Record<string, StudentProfile>;
  activeProfileId: string;
}

function ensureStore(): StoreShape {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: StoreShape = {
      profiles: Object.fromEntries(DEFAULT_PROFILES.map((p) => [p.id, p])),
      activeProfileId: DEFAULT_PROFILES[0].id,
    };
    writeStoreAtomic(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoreShape;
    if (!parsed || typeof parsed.profiles !== 'object') {
      throw new Error('Invalid store structure');
    }
    return parsed;
  } catch {
    const fallback: StoreShape = {
      profiles: Object.fromEntries(DEFAULT_PROFILES.map((p) => [p.id, p])),
      activeProfileId: DEFAULT_PROFILES[0].id,
    };
    writeStoreAtomic(fallback);
    return fallback;
  }
}

function writeStoreAtomic(data: StoreShape): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `careeros_store.${process.pid}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function listProfiles(): { profiles: StudentProfile[]; activeProfileId: string } {
  const store = ensureStore();
  return {
    profiles: Object.values(store.profiles),
    activeProfileId: store.activeProfileId,
  };
}

export function getProfile(id: string): StudentProfile | null {
  const store = ensureStore();
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '');
  return store.profiles[safeId] ?? null;
}

export function setActiveProfile(id: string): StudentProfile | null {
  const store = ensureStore();
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!store.profiles[safeId]) {
    return null;
  }
  store.activeProfileId = safeId;
  writeStoreAtomic(store);
  return store.profiles[safeId];
}

export function saveProfile(profile: StudentProfile): StudentProfile {
  const store = ensureStore();
  const safeId = profile.id.replace(/[^a-zA-Z0-9_-]/g, '') || `student-${Date.now()}`;
  const normalized: StudentProfile = {
    ...profile,
    id: safeId,
  };
  store.profiles[safeId] = normalized;
  store.activeProfileId = safeId;
  writeStoreAtomic(store);
  return normalized;
}

export function resetDemoStore(): { profiles: StudentProfile[]; activeProfileId: string } {
  const fresh: StoreShape = {
    profiles: Object.fromEntries(DEFAULT_PROFILES.map((p) => [p.id, p])),
    activeProfileId: DEFAULT_PROFILES[0].id,
  };
  writeStoreAtomic(fresh);
  return {
    profiles: Object.values(fresh.profiles),
    activeProfileId: fresh.activeProfileId,
  };
}
