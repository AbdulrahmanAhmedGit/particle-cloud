import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FORMATION_DURATION_MS,
  computeFormationState,
  computeParticleScatter,
  createAmbientDispersionParticles,
  evaluateAmbientParticlePosition,
  sampleCurlFlow,
} from './heroFormation';

test('formation timeline progresses through dispersing, suspended, gathering, settling, and settled', () => {
  const start = computeFormationState(0, 'intro');
  assert.equal(start.phase, 'dispersing');
  assert.equal(start.scatterAmount, 0);

  const midBurst = computeFormationState(550, 'intro');
  assert.equal(midBurst.phase, 'dispersing');
  assert.ok(midBurst.scatterAmount > 0.6 && midBurst.scatterAmount < 1);
  assert.ok(midBurst.streakIntensity > 0.3);
  assert.ok(midBurst.ribbonAlpha > 0.3);

  const peak = computeFormationState(1450, 'intro');
  assert.equal(peak.phase, 'suspended');
  assert.equal(peak.scatterAmount, 1);
  assert.equal(peak.textureAlpha, 0);
  assert.equal(peak.ambientAlpha, 1);

  const gathering = computeFormationState(2850, 'intro');
  assert.equal(gathering.phase, 'gathering');
  assert.ok(gathering.scatterAmount > 0 && gathering.scatterAmount < 1);

  const lockPulse = computeFormationState(3600, 'intro');
  assert.equal(lockPulse.phase, 'gathering');
  assert.ok(lockPulse.lockWave > 0.2);

  const settling = computeFormationState(3980, 'intro');
  assert.equal(settling.phase, 'settling');
  assert.equal(settling.scatterAmount, 0);
  assert.equal(settling.textureAlpha, 1);

  const done = computeFormationState(FORMATION_DURATION_MS, 'intro');
  assert.equal(done.phase, 'settled');
  assert.equal(done.scatterAmount, 0);
  assert.equal(done.textureAlpha, 1);
  assert.equal(done.ambientAlpha, 0);
  assert.equal(done.swirlAngle, 0);
  assert.equal(done.ribbonAlpha, 0);
});

test('reduced motion skips straight to settled state', () => {
  const state = computeFormationState(200, 'intro', true);
  assert.equal(state.phase, 'settled');
  assert.equal(state.scatterAmount, 0);
  assert.equal(state.textureAlpha, 1);
});

test('multi-strata particles cover desktop & mobile viewports, carve curved arcs, and react to pointer wake', () => {
  const particles = createAmbientDispersionParticles(180, 0x123456);
  assert.equal(particles.length, 180);

  const strata = new Set(particles.map((p) => p.stratum));
  assert.ok(strata.has('filament'));
  assert.ok(strata.has('grain'));
  assert.ok(strata.has('bokeh'));

  const curl = sampleCurlFlow(0.45, 0.3, 1.2);
  assert.ok(Number.isFinite(curl.fx) && Number.isFinite(curl.fy));

  // Verify portrait mobile dimensions (390x844) and pointer wake displacement
  const heroW = 390;
  const heroH = 740;
  const targetCx = 195;
  const targetCy = 520;
  const targetR = 108;

  let maxDistAtFullScatter = 0;
  let shiftedByPointer = 0;

  for (const p of particles) {
    assert.equal(computeParticleScatter(0, p.stagger), 0);
    assert.equal(computeParticleScatter(1, p.stagger), 1);

    const settled = evaluateAmbientParticlePosition(
      p,
      0,
      0,
      0,
      0,
      heroW,
      heroH,
      targetCx,
      targetCy,
      targetR,
    );
    const dSettled = Math.hypot(settled.x - targetCx, settled.y - targetCy);
    assert.ok(dSettled <= targetR + 0.01);

    const dispersed = evaluateAmbientParticlePosition(
      p,
      1,
      1.2,
      1,
      1.2,
      heroW,
      heroH,
      targetCx,
      targetCy,
      targetR,
      1.1,
      0.8,
    );
    const dDispersed = Math.hypot(dispersed.x - targetCx, dispersed.y - targetCy);
    if (dDispersed > maxDistAtFullScatter) maxDistAtFullScatter = dDispersed;

    const woken = evaluateAmbientParticlePosition(
      p,
      1,
      1.2,
      1,
      1.2,
      heroW,
      heroH,
      targetCx,
      targetCy,
      targetR,
      1.1,
      0.8,
      { active: true, x: dispersed.x + 12, y: dispersed.y - 8, vx: 6, vy: -4, strength: 1 },
    );
    if (Math.hypot(woken.x - dispersed.x, woken.y - dispersed.y) > 2) {
      shiftedByPointer++;
    }
  }

  assert.ok(maxDistAtFullScatter > targetR * 2.5);
  assert.ok(shiftedByPointer > particles.length * 0.8);

  // Asymmetric outward vs inward flight path check at identical scatterAmount = 0.5
  const sample = particles[15];
  const outPos = evaluateAmbientParticlePosition(
    sample,
    0.5,
    0.6,
    1,
    0.5,
    heroW,
    heroH,
    targetCx,
    targetCy,
    targetR,
    0.45,
    0.8,
  );
  const inPos = evaluateAmbientParticlePosition(
    sample,
    0.5,
    0.1,
    1,
    2.6,
    heroW,
    heroH,
    targetCx,
    targetCy,
    targetR,
    2.4,
    0.8,
  );
  assert.ok(Math.hypot(inPos.x - outPos.x, inPos.y - outPos.y) > 10);
});
