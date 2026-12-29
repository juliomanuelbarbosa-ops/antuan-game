import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ACHIEVEMENTS,
  SECRET_COLLECTIBLES,
  formatDuration,
  getGalleryCompletionPct,
} from './progression';
import {
  createDefaultSave,
  migrateAndValidateSave,
  recordLevelCompletion,
  recordLiveProgress,
} from './storage';
import { SAVE_SCHEMA_VERSION } from './types';

describe('Las Aventuras de Antuan — Save Migration, Progression, Achievements & Gallery', () => {
  it('migrates legacy v1 saves cleanly to schema v2 without losing progress', () => {
    const legacyV1 = {
      unlocked: 3,
      best: { 1: 'ORO', 2: 'PLATA', 3: 'BRONCE' },
      muted: true,
      music: false,
      outfit: 'granjero',
    };

    const migrated = migrateAndValidateSave(legacyV1);
    assert.equal(migrated.schemaVersion, SAVE_SCHEMA_VERSION);
    // Completing level 3 unlocks level 4 automatically
    assert.equal(migrated.unlocked, 4);
    assert.equal(migrated.best[1], 'ORO');
    assert.equal(migrated.best[2], 'PLATA');
    assert.equal(migrated.best[3], 'BRONCE');
    assert.equal(migrated.muted, true);
    assert.equal(migrated.music, false);
    assert.equal(migrated.outfit, 'granjero');
    assert.ok(migrated.achievements.includes('first_clear'));
    assert.ok(migrated.achievements.includes('gold_stars'));
    assert.equal(migrated.settings.touchHandedness, 'right');
  });

  it('recovers gracefully from corrupted or out-of-range save payloads', () => {
    const garbage = migrateAndValidateSave('not-an-object');
    assert.equal(garbage.unlocked, 1);
    assert.equal(garbage.outfit, 'clasico');

    const malformed = migrateAndValidateSave({
      unlocked: 999,
      outfit: 'invalid_outfit',
      playMode: 'bogus',
      best: { 1: 'INVALID', 99: 'ORO', 2: 'PLATA' },
      achievements: ['first_clear', 'fake_ach', 123],
      discoveredSecrets: ['secret_camino', 'nonexistent_secret'],
      settings: {
        musicVolume: 42,
        sfxVolume: -5,
        touchScale: 9,
        touchOpacity: 0.1,
        touchOffsetY: 500,
        touchHandedness: 'upside_down',
      },
    });

    assert.equal(malformed.unlocked, 6);
    assert.equal(malformed.outfit, 'clasico');
    assert.equal(malformed.playMode, 'normal');
    assert.deepEqual(malformed.best, { 2: 'PLATA' });
    assert.deepEqual(malformed.achievements, ['first_clear']);
    assert.deepEqual(malformed.discoveredSecrets, ['secret_camino']);
    assert.equal(malformed.settings.musicVolume, 1);
    assert.equal(malformed.settings.sfxVolume, 0);
    assert.equal(malformed.settings.touchScale, 1.25);
    assert.equal(malformed.settings.touchOpacity, 0.45);
    assert.equal(malformed.settings.touchOffsetY, 40);
    assert.equal(malformed.settings.touchHandedness, 'right');
  });

  it('unlocks live achievements for motorbike, all 5 powers, first secret, and all 6 secrets', () => {
    let save = createDefaultSave();

    // Use all 5 power modes
    for (const mode of [1, 2, 3, 4, 5] as const) {
      const res = recordLiveProgress(save, { usedMode: mode });
      save = res.save;
    }
    assert.ok(save.achievements.includes('moto_turbo'));
    assert.ok(save.achievements.includes('power_master'));

    // Discover secrets one by one
    for (let i = 0; i < SECRET_COLLECTIBLES.length; i++) {
      const res = recordLiveProgress(save, { discoveredSecretId: SECRET_COLLECTIBLES[i].id });
      save = res.save;
      assert.equal(res.isNewSecret, true);
    }
    assert.ok(save.achievements.includes('first_secret'));
    assert.ok(save.achievements.includes('all_secrets'));
    assert.equal(getGalleryCompletionPct(save.discoveredSecrets), 100);
  });

  it('records level completions, preserves higher ranks, tracks best time records, and unlocks mastery achievements', () => {
    let save = createDefaultSave();

    // First clear of level 1: ORO, 38.4s, 0 damage, challenge mode
    const first = recordLevelCompletion(save, {
      level: 1,
      rank: 'ORO',
      stars: 6,
      score: 1200,
      clearSeconds: 38.4,
      damageTaken: 0,
      playMode: 'challenge',
      distanceMeters: 110,
    });
    save = first.save;
    assert.equal(first.isNewBestTime, true);
    assert.equal(save.best[1], 'ORO');
    assert.equal(save.unlocked, 2);
    assert.ok(first.newAchievements.includes('first_clear'));
    assert.ok(first.newAchievements.includes('gold_stars'));
    assert.ok(first.newAchievements.includes('no_damage'));
    assert.ok(first.newAchievements.includes('challenge_hero'));
    assert.ok(first.newAchievements.includes('speed_runner'));

    // Second run with worse rank (BRONCE) and slower time (50s) should keep ORO & 38.4s
    const second = recordLevelCompletion(save, {
      level: 1,
      rank: 'BRONCE',
      stars: 2,
      score: 400,
      clearSeconds: 50.0,
      damageTaken: 1,
      playMode: 'normal',
      distanceMeters: 100,
    });
    save = second.save;
    assert.equal(second.isNewBestTime, false);
    assert.equal(save.best[1], 'ORO');
    assert.equal(save.stats.bestTimes[1], 38.4);

    // Clear levels 2..6 to earn clear_all_levels
    for (let lvl = 2; lvl <= 6; lvl++) {
      save = recordLevelCompletion(save, {
        level: lvl,
        rank: 'PLATA',
        stars: 5,
        score: 900,
        clearSeconds: 52.5,
        damageTaken: 1,
        playMode: 'normal',
        distanceMeters: 120,
      }).save;
    }
    assert.ok(save.achievements.includes('clear_all_levels'));
    assert.equal(ACHIEVEMENTS.length, 14);
  });

  it('formats durations cleanly across seconds, minutes, and hours', () => {
    assert.equal(formatDuration(42), '42s');
    assert.equal(formatDuration(125), '2m 05s');
    assert.equal(formatDuration(3720), '1h 02m');
  });
});
