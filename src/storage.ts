import { AppPreferences, defaultPreferences, defaultProfile, UserProfile } from './types';

const PROFILE_KEY = 'rett-voice-profiles-v1';
const PREFS_KEY = 'rett-voice-preferences-v1';

export function loadProfiles(): UserProfile[] {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return [defaultProfile];
    const profiles = JSON.parse(raw) as UserProfile[];
    return profiles.length ? profiles : [defaultProfile];
  } catch {
    return [defaultProfile];
  }
}

export function saveProfiles(profiles: UserProfile[]) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profiles));
}

export function loadPreferences(): AppPreferences {
  try {
    return { ...defaultPreferences, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') };
  } catch {
    return defaultPreferences;
  }
}

export function savePreferences(preferences: AppPreferences) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(preferences));
}

export function exportBackup(profiles: UserProfile[], preferences: AppPreferences) {
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), profiles, preferences }, null, 2);
}

export function importBackup(raw: string): { profiles: UserProfile[]; preferences: AppPreferences } {
  const parsed = JSON.parse(raw) as { profiles?: UserProfile[]; preferences?: AppPreferences };
  if (!parsed.profiles?.length) throw new Error('This backup does not contain any profiles.');
  return { profiles: parsed.profiles, preferences: { ...defaultPreferences, ...parsed.preferences } };
}
