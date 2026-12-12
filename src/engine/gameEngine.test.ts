import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// 提供測試環境用的記憶體 localStorage
const memoryStorage = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (key: string) => memoryStorage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memoryStorage.set(key, value);
  },
  removeItem: (key: string) => {
    memoryStorage.delete(key);
  },
  clear: () => {
    memoryStorage.clear();
  },
  key: (index: number) => Array.from(memoryStorage.keys())[index] ?? null,
  get length() {
    return memoryStorage.size;
  },
};

import {
  acknowledgeOutcome,
  canRebirthOnPlanet,
  getAvailableSpecies,
  getUnlockedAchievements,
  canUnlockTech,
  clearAllRecords,
  drawNextEvent,
  generateCandidatePlanets,
  GENESIS_TOTAL_STEPS,
  getTechBlockReason,
  hasSapiencePotential,
  initGame,
  rebirthOnPlanet,
  resolveChoice,
  restartGenesisBranch,
  selectSpecies,
  unlockTech,
} from './gameEngine';

describe('fermi-game gameEngine', () => {
  beforeEach(() => {
    clearAllRecords();
  });

  it('generates 3 unique candidate planets', () => {
    const candidates = generateCandidatePlanets(3);
    assert.equal(candidates.length, 3);
    const uniqueNames = new Set(candidates.map((c) => c.name));
    assert.equal(uniqueNames.size, 3);
  });

  it('progresses from genesis (3 turns) -> species_select -> civilization', () => {
    let state = initGame();
    assert.equal(state.phase, 'genesis');
    assert.equal(state.genesisStep, 1);
    assert.equal(state.researchPoints, 0);
    assert.ok(state.currentEvent);
    assert.equal(state.currentEvent?.conditions?.phase, 'genesis');

    for (let step = 1; step <= GENESIS_TOTAL_STEPS; step++) {
      state = resolveChoice(state, {
        label: 'Neural Evolution',
        hint: 'sapience +2',
        sapience_delta: 2,
        effects: { ecology: 5, energy: 5, cohesion: 5 },
      });
      state = acknowledgeOutcome(state);
    }

    assert.equal(state.phase, 'species_select');
    assert.equal(hasSapiencePotential(state), true);
    assert.equal(state.currentEvent, null);

    state = selectSpecies(state, 'cephalopod');
    assert.equal(state.phase, 'civilization');
    assert.equal(state.researchPoints, 1);
    assert.ok(state.flags.includes('species_cephalopod'));
    assert.ok(state.currentEvent);
    assert.ok(!state.currentEvent?.conditions?.forbidden_flags?.includes('species_cephalopod'));
  });

  it('enforces cross-stat tech tree constraints', () => {
    let state = initGame();
    state = { ...state, phase: 'civilization', researchPoints: 5, cohesion: 25, energy: 25 };

    const energyReason = getTechBlockReason(state, 'tech_energy_base');
    assert.ok(energyReason && energyReason.includes('35%'));
    assert.equal(canUnlockTech(state, 'tech_energy_base'), false);

    state = { ...state, cohesion: 50 };
    assert.equal(canUnlockTech(state, 'tech_energy_base'), true);
    state = unlockTech(state, 'tech_energy_base');
    assert.ok(state.unlockedTechs.includes('tech_energy_base'));

    // 能源 < 30% 時應鎖定生態 T2
    state = unlockTech({ ...state, energy: 25 }, 'tech_eco_base');
    const ecoT2Reason = getTechBlockReason(state, 'tech_eco_carbon');
    assert.ok(ecoT2Reason && ecoT2Reason.includes('30%'));
  });

  it('removes highest-tier tech first on lose_tech_count penalty', () => {
    let state = initGame();
    state = {
      ...state,
      phase: 'civilization',
      unlockedTechs: ['tech_energy_base', 'tech_energy_grid'],
      energy: 80,
      ecology: 80,
      cohesion: 80,
    };

    const next = resolveChoice(state, {
      label: 'Disaster',
      hint: 'lose 1 tech',
      effects: { energy: -5 },
      lose_tech_count: 1,
    });

    assert.deepEqual(next.unlockedTechs, ['tech_energy_base']);
    assert.deepEqual(next.pendingOutcome?.lostTechNames, ['智慧超導微網']);
  });

  it('prioritizes 85% climax event when signal >= 85', () => {
    let state = initGame();
    state = { ...state, phase: 'civilization', signal: 88 };
    const evt = drawNextEvent(state);
    assert.equal(evt?.id, 'evt_final_filter_climax_31');
  });

  it('allows rebirth on extinct planet when energy > 0 and grants +2 RP on civilization', () => {
    let state = initGame();
    const originalName = state.planet.name;
    state = {
      ...state,
      status: 'extinct',
      energy: 45,
      cohesion: 0,
      endingTitle: '自我毀滅：文明內戰與核冬',
    };

    assert.equal(canRebirthOnPlanet(state), true);
    let reborn = rebirthOnPlanet(state);
    assert.equal(reborn.status, 'playing');
    assert.equal(reborn.phase, 'genesis');
    assert.equal(reborn.rebirthCount, 1);
    assert.equal(reborn.planet.name, originalName);
    assert.ok(reborn.flags.includes('predecessor_ruins'));

    reborn = { ...reborn, phase: 'species_select', sapienceScore: 6 };
    const civ = selectSpecies(reborn, 'mammal');
    assert.equal(civ.researchPoints, 2);
  });

  it('loops back to genesis when sapienceScore is below threshold', () => {
    let state = initGame();
    for (let step = 1; step <= GENESIS_TOTAL_STEPS; step++) {
      state = resolveChoice(state, {
        label: 'Passive Instincts',
        hint: 'no sapience',
        sapience_delta: 0,
        effects: { ecology: 6, energy: 6, cohesion: 4 },
      });
      state = acknowledgeOutcome(state);
    }

    assert.equal(state.phase, 'species_select');
    assert.equal(hasSapiencePotential(state), false);
    const blocked = selectSpecies(state, 'mammal');
    assert.equal(blocked.phase, 'species_select');

    const restarted = restartGenesisBranch(state);
    assert.equal(restarted.phase, 'genesis');
    assert.equal(restarted.genesisStep, 1);
    assert.equal(restarted.sapienceScore, 0);
    assert.equal(restarted.evolutionLoopCount, 1);
  });

  it('filters available species by taxonomy flags and guarantees at least 2 options', () => {
    const base = initGame();

    const chordateEndotherm = {
      ...base,
      flags: ['bio_eukaryote', 'bio_animalia', 'phylum_chordata', 'class_endotherm'],
    };
    const matchedChordate = getAvailableSpecies(chordateEndotherm).map((s) => s.id);
    assert.ok(matchedChordate.includes('mammal'));
    assert.ok(matchedChordate.includes('avian'));
    assert.ok(!matchedChordate.includes('insect'));

    const fallbackOnly = {
      ...base,
      flags: [],
    };
    assert.ok(getAvailableSpecies(fallbackOnly).length >= 2);
  });

  it('unlocks dyson_sphere and species-specific victory achievements', () => {
    let state = initGame();
    state = selectSpecies(
      { ...state, phase: 'species_select', sapienceScore: 6 },
      'avian'
    );
    state = {
      ...state,
      signal: 95,
      energy: 80,
      ecology: 80,
      cohesion: 80,
      flags: [...state.flags, 'dyson_swarm_shield'],
    };

    const won = resolveChoice(state, {
      label: 'Final Pulse',
      hint: 'win',
      effects: { signal: 10 },
    });

    assert.equal(won.status, 'victory');
    const unlocked = getUnlockedAchievements();
    assert.ok(unlocked['dyson_sphere']);
    assert.ok(unlocked['victory_avian']);
  });
});
