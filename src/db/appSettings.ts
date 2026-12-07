import { isCalendarKind, type CalendarKind } from '@/domain/calendar/format';
import {
  DEFAULT_SECURITY_SETTINGS,
  isLockMethod,
  type LockTimeoutSec,
  type SecuritySettings,
} from '@/domain/security/types';
import { getDatabase } from './database';

function toTimeout(value: unknown): LockTimeoutSec {
  const n = Number(value);
  return n === 60 || n === 300 ? n : 0;
}

export function mapSecurityRow(row: Record<string, unknown>): SecuritySettings {
  return {
    lockEnabled: Number(row.lock_enabled) === 1,
    lockMethod: isLockMethod(row.lock_method) ? row.lock_method : 'pin',
    biometricEnabled: Number(row.biometric_enabled) === 1,
    lockTimeoutSec: toTimeout(row.lock_timeout_sec),
    privacyCover: Number(row.privacy_cover_enabled) === 1,
    hideAmountsOnLaunch: Number(row.hide_amounts_on_launch) === 1,
  };
}

export async function getSecuritySettings(): Promise<SecuritySettings> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>("SELECT * FROM app_settings WHERE id = 'default'");
  return row ? mapSecurityRow(row) : DEFAULT_SECURITY_SETTINGS;
}

export async function saveSecuritySettings(s: SecuritySettings): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings
       (id, lock_enabled, lock_method, biometric_enabled, lock_timeout_sec, privacy_cover_enabled, hide_amounts_on_launch, updated_at)
     VALUES ('default', ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET
       lock_enabled = excluded.lock_enabled, lock_method = excluded.lock_method, biometric_enabled = excluded.biometric_enabled,
       lock_timeout_sec = excluded.lock_timeout_sec, privacy_cover_enabled = excluded.privacy_cover_enabled,
       hide_amounts_on_launch = excluded.hide_amounts_on_launch, updated_at = datetime('now')`,
    [
      s.lockEnabled ? 1 : 0,
      s.lockMethod,
      s.biometricEnabled ? 1 : 0,
      s.lockTimeoutSec,
      s.privacyCover ? 1 : 0,
      s.hideAmountsOnLaunch ? 1 : 0,
    ],
  );
}

/** Calendar used to enter and show dates (ADR-0016). Stored apart from the security save so neither overwrites the other. */
export async function getCalendar(): Promise<CalendarKind> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ calendar: unknown }>("SELECT calendar FROM app_settings WHERE id = 'default'");
  return isCalendarKind(row?.calendar) ? row.calendar : 'AD';
}

export async function saveCalendar(calendar: CalendarKind): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (id, calendar, updated_at) VALUES ('default', ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET calendar = excluded.calendar, updated_at = datetime('now')`,
    [calendar],
  );
}

export type GuideState = {
  /** Highest guide version the user has finished or skipped (0 = never). */
  version: number;
  language: 'en' | 'ne';
  tourDone: boolean;
};

export async function getGuideState(): Promise<GuideState> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    "SELECT guide_version, guide_language, home_tour_done FROM app_settings WHERE id = 'default'",
  );
  return {
    version: Number(row?.guide_version ?? 0) || 0,
    language: row?.guide_language === 'ne' ? 'ne' : 'en',
    tourDone: Number(row?.home_tour_done) === 1,
  };
}

/** Writes only the guide columns, so security and calendar settings are never overwritten. */
export async function saveGuideState(state: GuideState): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (id, guide_version, guide_language, home_tour_done, updated_at)
     VALUES ('default', ?, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET guide_version = excluded.guide_version, guide_language = excluded.guide_language,
       home_tour_done = excluded.home_tour_done, updated_at = datetime('now')`,
    [state.version, state.language, state.tourDone ? 1 : 0],
  );
}
