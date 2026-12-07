import { DEFAULT_CURRENCY } from '@/domain/overview';
import { getDatabase } from './database';

export type Profile = {
  id: string;
  name: string;
  currency: string;
};

export async function getProfile(): Promise<Profile | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ id: string; name: string | null; currency: string | null }>(
    "SELECT id, name, currency FROM profiles WHERE id = 'default'",
  );
  return row ? { id: row.id, name: row.name ?? '', currency: row.currency || DEFAULT_CURRENCY } : null;
}

export async function saveProfile(profile: Profile): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO profiles (id, name, currency, updated_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, currency = excluded.currency, updated_at = datetime('now')`,
    [profile.id, profile.name, profile.currency],
  );
}
