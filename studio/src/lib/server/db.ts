import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { CustomBlock, Project } from '../types';
import { createFromTemplate } from '../templates';

/**
 * Local persistent JSON database (works out of the box, no external services).
 * For Neon / Supabase apply db/schema.sql — the shapes below map 1:1 onto those tables.
 */
interface DbShape {
  project: Project | null;
  customBlocks: CustomBlock[];
}

const DATA_DIR = path.resolve(process.cwd(), process.env.DATA_DIR || './data');
const FILE = path.join(DATA_DIR, 'db.json');

let queue: Promise<unknown> = Promise.resolve();
let cache: DbShape | null = null;

async function load(): Promise<DbShape> {
  if (cache) return cache;
  try {
    const raw = await fs.readFile(FILE, 'utf8');
    cache = JSON.parse(raw) as DbShape;
  } catch {
    cache = { project: null, customBlocks: [] };
  }
  cache.customBlocks ??= [];
  return cache;
}

async function persist(data: DbShape) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 1), 'utf8');
  await fs.rename(tmp, FILE);
}

/** Serialised read-modify-write. */
function mutate<T>(fn: (db: DbShape) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await load();
    const result = await fn(db);
    await persist(db);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export async function getProject(): Promise<Project> {
  const db = await load();
  if (db.project) return db.project;
  return mutate((d) => {
    d.project ??= createFromTemplate('shop');
    return d.project;
  });
}

export function saveProject(project: Project): Promise<Project> {
  return mutate((d) => {
    d.project = { ...project, updatedAt: new Date().toISOString() };
    return d.project;
  });
}

export async function listCustomBlocks(): Promise<CustomBlock[]> {
  const db = await load();
  return [...db.customBlocks].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function insertCustomBlock(block: CustomBlock): Promise<CustomBlock> {
  return mutate((d) => {
    d.customBlocks.push(block);
    return block;
  });
}

export function deleteCustomBlock(id: string): Promise<boolean> {
  return mutate((d) => {
    const before = d.customBlocks.length;
    d.customBlocks = d.customBlocks.filter((b) => b.id !== id);
    return d.customBlocks.length < before;
  });
}
