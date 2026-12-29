import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CUMBIA_SONGS } from './audio';
import { buildLevel } from './levels';
import {
  ParticlePool,
  aimSwing,
  computeRank,
  createInput,
  createSimulation,
  setPlayerMode,
  stepSimulation,
  swingSeatPos,
} from './physics';

describe('Las Aventuras de Antuan — Physics, Powers, Motorbike & Cumbia Engine', () => {
  it('builds all 6 levels with valid goals, checkpoints, stars, and red electric motorbike pickups', () => {
    for (let n = 1; n <= 6; n++) {
      const lvl = buildLevel(n);
      assert.equal(lvl.n, n);
      assert.ok(lvl.total >= 5, `Level ${n} should have at least 5 stars`);
      assert.ok(lvl.goal.x > lvl.cp.x, `Level ${n} goal should be after checkpoint`);
      assert.ok(
        lvl.items.some((i) => i.t === 'moto'),
        `Level ${n} should include a Red Electric Motorbike bonus super power`
      );
    }
  });

  it('supports coyote time and jump buffering on takeoff', () => {
    const sim = createSimulation(buildLevel(1));
    const input = createInput();
    const pool = new ParticlePool(64);

    for (let i = 0; i < 4; i++) stepSimulation(sim, input, pool);
    assert.equal(sim.player.ground, true);
    assert.equal(sim.player.coyote, 6);

    sim.player.x = 706;
    sim.player.ground = false;
    sim.player.coyote = 5;
    input.jumpBuf = 8;
    const events = stepSimulation(sim, input, pool);
    assert.ok(events.some((e) => e.type === 'jump'), 'Should jump using coyote time');
    assert.ok(sim.player.vy < -8, 'Upward jump velocity should be applied');
  });

  it('tricycle PODER button triggers turbo dash and smashes bushes & fences', () => {
    const sim = createSimulation(buildLevel(1));
    const input = createInput();
    const pool = new ParticlePool(64);

    const brushCountBefore = sim.level.blocks.filter((b) => b.t === 'brush').length;
    setPlayerMode(sim.player, 1, 1080);
    sim.player.x = 360;
    sim.player.y = 436;
    sim.player.ground = true;
    input.actPressed = true;

    const firstEv = stepSimulation(sim, input, pool);
    assert.ok(firstEv.some((e) => e.type === 'dash'), 'Tricycle PODER must trigger dash event');
    assert.ok(sim.player.dashTimer > 0);

    let smashed = firstEv.some((e) => e.type === 'smash');
    for (let i = 0; i < 12; i++) {
      const ev = stepSimulation(sim, input, pool);
      if (ev.some((e) => e.type === 'smash')) smashed = true;
    }

    const brushCountAfter = sim.level.blocks.filter((b) => b.t === 'brush').length;
    assert.equal(smashed, true);
    assert.equal(brushCountAfter, brushCountBefore - 1);
  });

  it('shovel digs dirt directly on the ground when pressing PODER and lets Antuan drop into hidden star room', () => {
    const sim = createSimulation(buildLevel(2));
    const input = createInput();
    const pool = new ParticlePool(64);

    const dirtBefore = sim.level.blocks.filter((b) => b.t === 'dirt').length;
    setPlayerMode(sim.player, 2, 1200);
    // Stand directly ON TOP of the first dirt cover (x=900..990, y=480)
    sim.player.x = 930;
    sim.player.y = 436;
    sim.player.ground = true;
    input.actPressed = true;

    const ev = stepSimulation(sim, input, pool);
    assert.ok(ev.some((e) => e.type === 'dig'), 'Shovel PODER on ground must trigger dig');
    assert.ok(ev.some((e) => e.type === 'smash'), 'Shovel dig must smash dirt block');
    assert.equal(
      sim.level.blocks.filter((b) => b.t === 'dirt').length,
      dirtBefore - 1,
      'Dirt block must be removed'
    );

    // Antuan drops into the pit and collects the hidden star at x=933, y=508
    let gotStar = false;
    for (let i = 0; i < 20; i++) {
      const stepEv = stepSimulation(sim, input, pool);
      if (stepEv.some((e) => e.type === 'star')) gotStar = true;
    }
    assert.equal(gotStar, true, 'Antuan should fall into the dug pit and collect the hidden star');
  });

  it('shovel mid-air ground-pound also breaks dirt floor via shockwave', () => {
    const sim = createSimulation(buildLevel(2));
    const input = createInput();
    const pool = new ParticlePool(64);

    const dirtBefore = sim.level.blocks.filter((b) => b.t === 'dirt').length;
    setPlayerMode(sim.player, 2, 1200);
    sim.player.x = 930;
    sim.player.y = 400;
    sim.player.ground = false;
    input.actPressed = true;

    let broke = false;
    for (let i = 0; i < 15; i++) {
      const ev = stepSimulation(sim, input, pool);
      if (ev.some((e) => e.type === 'smash')) broke = true;
    }

    assert.equal(broke, true);
    assert.equal(sim.level.blocks.filter((b) => b.t === 'dirt').length, dirtBefore - 1);
  });

  it('black garden chair acts as a high-impulse bounce pad (-12.5 vy)', () => {
    const sim = createSimulation(buildLevel(2));
    const input = createInput();
    const pool = new ParticlePool(64);

    sim.player.x = 390;
    sim.player.y = 408;
    sim.player.vy = 4;
    sim.player.ground = false;

    const ev = stepSimulation(sim, input, pool);
    assert.ok(ev.some((e) => e.type === 'bounce'));
    assert.equal(sim.player.vy, -12.5);
  });

  it('dino-shark mode grants double jump, spike immunity, and active roar lunge on PODER', () => {
    const sim = createSimulation(buildLevel(3));
    const input = createInput();
    const pool = new ParticlePool(64);

    setPlayerMode(sim.player, 4, 1080);
    sim.player.x = 610;
    sim.player.y = 436;
    const hpBefore = sim.player.hp;
    stepSimulation(sim, input, pool);
    assert.equal(sim.player.hp, hpBefore, 'Dino-Shark must be immune to spikes');

    // Active roar lunge on PODER
    input.actPressed = true;
    const roarEv = stepSimulation(sim, input, pool);
    assert.ok(roarEv.some((e) => e.type === 'roar'), 'Dino-Shark PODER should trigger roar lunge');

    // Double jump in mid-air
    sim.player.ground = false;
    sim.player.coyote = 0;
    sim.player.dbl = true;
    input.jumpBuf = 8;
    const ev = stepSimulation(sim, input, pool);
    assert.ok(ev.some((e) => e.type === 'doubleJump'));
    assert.equal(sim.player.dbl, false);
  });

  it('mate pickup heals +1 HP, activates mode 3, and responds to PODER boost', () => {
    const sim = createSimulation(buildLevel(1));
    const input = createInput();
    const pool = new ParticlePool(64);

    sim.player.hp = 2;
    const mate = sim.level.items.find((i) => i.t === 'mate')!;
    sim.player.x = mate.x;
    sim.player.y = mate.y;
    const ev = stepSimulation(sim, input, pool);
    assert.ok(ev.some((e) => e.type === 'mate'));
    assert.equal(sim.player.hp, 3);
    assert.equal(sim.player.mode, 3);
    assert.equal(sim.player.mt, 600);

    sim.player.ground = true;
    input.actPressed = true;
    const boostEv = stepSimulation(sim, input, pool);
    assert.ok(boostEv.some((e) => e.type === 'mateBoost'), 'Mate PODER should trigger energy boost');
  });

  it('red electric motorbike bonus super power revs brrrr brrrr, wheelies, smashes obstacles, double-jumps, and ignores spikes', () => {
    const sim = createSimulation(buildLevel(1));
    const input = createInput();
    const pool = new ParticlePool(64);

    const moto = sim.level.items.find((i) => i.t === 'moto')!;
    sim.player.x = moto.x;
    sim.player.y = moto.y;
    const pickupEv = stepSimulation(sim, input, pool);
    assert.ok(
      pickupEv.some((e) => e.type === 'motoPickup'),
      'Collecting Red Electric Motorbike must emit motoPickup event for brrrr brrrr sound'
    );
    assert.equal(sim.player.mode, 5);
    assert.equal(sim.player.dbl, true);

    // Press PODER -> turbo wheelie + motoRev sound + smash bush ahead
    sim.player.x = 360;
    sim.player.y = 436;
    sim.player.ground = true;
    input.actPressed = true;
    const revEv = stepSimulation(sim, input, pool);
    assert.ok(
      revEv.some((e) => e.type === 'motoRev'),
      'Pressing PODER on motorbike must emit motoRev (brrrr brrrr) sound'
    );
    assert.ok(sim.player.wheelie > 0, 'Motorbike PODER should pop a wheelie');
    assert.ok(sim.player.vx > 7.5, 'Motorbike turbo boost should surge speed');

    // Roll over spikes at x=1830 without losing HP
    sim.player.x = 1840;
    sim.player.y = 436;
    const hpBefore = sim.player.hp;
    stepSimulation(sim, input, pool);
    assert.equal(sim.player.hp, hpBefore, 'Red Electric Motorbike should roll safely over thorns');
  });

  it('provides 6 distinct cumbia songs, one per level, with valid 64-step 16th-note grids', () => {
    assert.equal(CUMBIA_SONGS.length, 6);
    const titles = new Set(CUMBIA_SONGS.map((s) => s.title));
    const styles = new Set(CUMBIA_SONGS.map((s) => s.leadStyle));
    assert.equal(titles.size, 6, 'Every level must have a unique cumbia song title');
    assert.equal(styles.size, 6, 'Every level must have a distinct cumbia lead instrument style');

    for (let i = 0; i < 6; i++) {
      const song = CUMBIA_SONGS[i];
      assert.equal(song.level, i + 1);
      assert.ok(song.bpm >= 88 && song.bpm <= 110, `Song ${song.title} should be in cumbia tempo range`);
      for (const part of song.parts) {
        assert.equal(part.chords.length, 4);
        assert.equal(
          part.melody.length,
          64,
          `Song ${song.title} part must have exactly 64 16th-note steps (4 bars)`
        );
      }
    }
  });

  it('catches pendulum swings and computes valid forward aim-assist arc', () => {
    const sim = createSimulation(buildLevel(3));
    const input = createInput();
    const pool = new ParticlePool(64);

    const firstSwing = sim.level.swings[0];
    const seat = swingSeatPos(firstSwing);
    sim.player.x = seat.x - sim.player.w / 2;
    sim.player.y = seat.y - sim.player.h / 2;
    sim.player.ground = false;

    stepSimulation(sim, input, pool);
    assert.equal(sim.player.ride, firstSwing);

    const assist = aimSwing(sim.level, sim.player, firstSwing);
    assert.ok(Number.isFinite(assist.vx) && assist.vx > 0);
    assert.ok(Number.isFinite(assist.vy));
  });

  it('triggers pitfall damage and reaches game over when HP hits zero', () => {
    const sim = createSimulation(buildLevel(1));
    const input = createInput();
    const pool = new ParticlePool(64);

    sim.player.hp = 1;
    sim.player.y = 580;
    const ev = stepSimulation(sim, input, pool);
    assert.equal(sim.player.hp, 0);
    assert.equal(sim.status, 'gameover');
    assert.ok(ev.some((e) => e.type === 'gameOver'));
  });

  it('computes ORO, PLATA, and BRONCE ranks accurately', () => {
    assert.equal(computeRank(6, 6), 'ORO');
    assert.equal(computeRank(4, 6), 'PLATA');
    assert.equal(computeRank(2, 6), 'BRONCE');
  });

  it('produces identical deterministic simulation output given the same seed and input sequence', () => {
    const runWithSeed = (seed: number) => {
      const sim = createSimulation(buildLevel(1), 0, 'normal', seed);
      const input = createInput();
      const pool = new ParticlePool(64);
      for (let f = 0; f < 90; f++) {
        input.right = f < 75;
        if (f === 18 || f === 52) input.jumpBuf = 8;
        input.jump = f >= 18 && f <= 30;
        stepSimulation(sim, input, pool);
      }
      return {
        x: sim.player.x,
        y: sim.player.y,
        vx: sim.player.vx,
        vy: sim.player.vy,
        stars: sim.stars,
        score: sim.score,
        dist: sim.distancePx,
        rng: sim.rngState,
        anim: sim.player.animState,
      };
    };

    const runA = runWithSeed(424242);
    const runB = runWithSeed(424242);
    assert.deepEqual(runA, runB);
  });

  it('places a unique hidden secret treasure on every level and emits secret event on pickup', () => {
    const seen = new Set<string>();
    for (let n = 1; n <= 6; n++) {
      const lvl = buildLevel(n);
      const secret = lvl.items.find((it) => it.t === 'secret');
      assert.ok(secret && secret.secretId, `Level ${n} must include a hidden secret treasure`);
      seen.add(secret.secretId);
    }
    assert.equal(seen.size, 6, 'All 6 levels must have distinct secret treasure IDs');

    const sim = createSimulation(buildLevel(1));
    const input = createInput();
    const pool = new ParticlePool(64);
    const secret = sim.level.items.find((it) => it.t === 'secret')!;
    sim.player.x = secret.x;
    sim.player.y = secret.y;
    const ev = stepSimulation(sim, input, pool);
    assert.ok(ev.some((e) => e.type === 'secret' && e.secretId === secret.secretId));
    assert.equal(sim.secretFoundId, secret.secretId);
    assert.equal(sim.score, 300);
  });

  it('enforces 1-HP challenge play mode and tracks animState transitions (idle, run, jump, fall, land)', () => {
    const sim = createSimulation(buildLevel(1), 0, 'challenge', 99);
    const input = createInput();
    const pool = new ParticlePool(64);
    sim.player.x = 60;

    assert.equal(sim.player.hp, 1);
    assert.equal(sim.player.maxHp, 1);

    // Idle on ground
    stepSimulation(sim, input, pool);
    assert.equal(sim.player.animState, 'idle');

    // Run right briefly on open flat runway
    input.right = true;
    for (let i = 0; i < 10; i++) stepSimulation(sim, input, pool);
    const runAnim: string = sim.player.animState;
    assert.ok(runAnim === 'walk' || runAnim === 'run');

    // Jump -> airborne jump state
    input.jumpBuf = 8;
    input.jump = true;
    stepSimulation(sim, input, pool);
    const jumpAnim: string = sim.player.animState;
    assert.equal(jumpAnim, 'jump');

    // Peak & fall -> eventually emit land event
    input.jump = false;
    input.right = false;
    let sawFall = false;
    let sawLand = false;
    for (let i = 0; i < 60; i++) {
      const ev = stepSimulation(sim, input, pool);
      const curAnim: string = sim.player.animState;
      if (curAnim === 'fall') sawFall = true;
      if (ev.some((e) => e.type === 'land')) {
        sawLand = true;
        break;
      }
    }
    const landAnim: string = sim.player.animState;
    assert.equal(sawFall, true);
    assert.equal(sawLand, true);
    assert.equal(landAnim, 'land');
  });
});
