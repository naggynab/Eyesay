import { describe, expect, it } from 'vitest';
import { defaultButtons, defaultPreferences, defaultProfile } from './types';
import { exportBackup, importBackup } from './storage';

describe('Rett Voice data model', () => {
  it('ships with essential communication phrases', () => {
    expect(defaultButtons.some((button) => button.id === 'water')).toBe(true);
    expect(defaultButtons.some((button) => button.id === 'help')).toBe(true);
    expect(defaultButtons.some((button) => button.id === 'pain')).toBe(true);
  });

  it('round-trips a profile backup', () => {
    const backup = exportBackup([defaultProfile], defaultPreferences);
    const restored = importBackup(backup);
    expect(restored.profiles[0].name).toBe(defaultProfile.name);
    expect(restored.preferences.activeProfileId).toBe(defaultPreferences.activeProfileId);
  });

  it('rejects incomplete backups', () => {
    expect(() => importBackup('{"profiles":[]}')).toThrow();
  });
});
