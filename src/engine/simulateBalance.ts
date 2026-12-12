// 1,000 局自動化平衡模擬腳本（Auto-play）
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

import { TECH_TREE } from '../data/techTree';
import type { EventChoice, GameState, SpeciesId } from '../types/game';
import {
  acknowledgeOutcome,
  canUnlockTech,
  clearAllRecords,
  emergencyStabilize,
  getAvailableChoices,
  getPlanetDifficultyInfo,
  hasSapiencePotential,
  getAvailableSpecies,
  initGame,
  rescanEvent,
  resolveChoice,
  restartGenesisBranch,
  selectSpecies,
  unlockTech,
} from './gameEngine';

const FALLBACK_CHOICES: EventChoice[] = [
  {
    label: '穩健推進射電陣列建設',
    hint: '穩定增加訊號進度，但會消耗較多能源、生態與社會耐心',
    effects: { signal: 10, energy: -10, ecology: -7, cohesion: -3 },
  },
  {
    label: '全域休養生息與生態修復',
    hint: '恢復能源與生態穩定度，但深空訊號進度略微倒退',
    effects: { signal: -4, energy: 9, ecology: 8, cohesion: 4 },
  },
];

function scoreChoice(state: GameState, choice: EventChoice): number {
  if (choice.gamble) {
    // 模擬器策略：除非資源危急需要賭博，或勝率 >= 60%，否則略微保守
    const r = choice.gamble.success_rate;
    const s = choice.gamble.on_success.effects;
    const f = choice.gamble.on_failure.effects;
    const avg =
      r * ((s.signal ?? 0) * 1.1 + (s.energy ?? 0) + (s.ecology ?? 0) + (s.cohesion ?? 0)) +
      (1 - r) *
        ((f.signal ?? 0) + (f.energy ?? 0) * 1.4 + (f.ecology ?? 0) * 1.4 + (f.cohesion ?? 0) * 1.4);
    return avg - 4;
  }

  const fx = choice.effects ?? {};
  // 若某項指標低於 30，優先挽救該指標
  let score = (fx.signal ?? 0) * 1.25;
  score += (fx.energy ?? 0) * (state.energy < 32 ? 2.2 : 1.0);
  score += (fx.ecology ?? 0) * (state.ecology < 32 ? 2.2 : 1.0);
  score += (fx.cohesion ?? 0) * (state.cohesion < 35 ? 2.2 : 1.0);
  if (choice.required_techs && choice.required_techs.length > 0) {
    score += 12;
  }
  if (state.phase === 'genesis' && choice.sapience_delta !== undefined) {
    score += choice.sapience_delta * 6;
  }
  return score;
}

function runSimulation(totalRuns = 1000) {
  let wins = 0;
  let totalTurns = 0;
  let totalTechs = 0;

  const byDifficulty: Record<string, { total: number; wins: number }> = {
    標準宜居: { total: 0, wins: 0 },
    進階挑戰: { total: 0, wins: 0 },
    極限地獄: { total: 0, wins: 0 },
  };
  const deathCauses: Record<string, number> = {};

  for (let i = 0; i < totalRuns; i++) {
    clearAllRecords();
    let state = initGame();
    const diffLabel = getPlanetDifficultyInfo(state.planet).label;
    byDifficulty[diffLabel].total += 1;

    let safety = 0;
    while (state.status === 'playing' && safety < 80) {
      safety += 1;

      if (state.phase === 'species_select') {
        if (!hasSapiencePotential(state)) {
          state = restartGenesisBranch(state);
          continue;
        }
        const availableSpecies = getAvailableSpecies(state);
        const sp = availableSpecies[Math.floor(Math.random() * availableSpecies.length)];
        state = selectSpecies(state, sp.id as SpeciesId);
        continue;
      }

      if (state.phase === 'civilization') {
        // 嘗試研發可解鎖的科技
        for (const node of TECH_TREE) {
          if (canUnlockTech(state, node.id)) {
            state = unlockTech(state, node.id);
          }
        }
        // 低危急時使用緊急維穩
        if ((state.cohesion < 25 || state.ecology < 25) && state.stabilizeCharges > 0 && state.energy > 15) {
          state = emergencyStabilize(state);
        }
        // 遇到極端不利事件時偶爾重調扇區
        if (
          state.currentEvent?.id === 'evt_dark_forest_hunter_29' &&
          state.rescanCharges > 0 &&
          Math.random() < 0.5
        ) {
          state = rescanEvent(state);
        }
      }

      const rawChoices = state.currentEvent ? state.currentEvent.choices : FALLBACK_CHOICES;
      const choices = getAvailableChoices(state, rawChoices);
      const best = [...choices].sort((a, b) => scoreChoice(state, b) - scoreChoice(state, a))[0];

      state = resolveChoice(state, best);
      state = acknowledgeOutcome(state);
    }

    totalTurns += state.turn;
    totalTechs += state.unlockedTechs.length;

    if (state.status === 'victory') {
      wins += 1;
      byDifficulty[diffLabel].wins += 1;
    } else {
      const cause = state.endingTitle ?? '未知滅絕';
      deathCauses[cause] = (deathCauses[cause] ?? 0) + 1;
    }
  }

  console.log(`\n=== FERMI-GAME ${totalRuns} 局自動模擬結果 ===`);
  console.log(`總勝率：${((wins / totalRuns) * 100).toFixed(1)}% (${wins}/${totalRuns})`);
  console.log(`平均回合數：${(totalTurns / totalRuns).toFixed(1)} 紀元`);
  console.log(`平均解鎖科技數：${(totalTechs / totalRuns).toFixed(2)} 項`);
  console.log('\n[各難度勝率]');
  for (const [k, v] of Object.entries(byDifficulty)) {
    const rate = v.total > 0 ? ((v.wins / v.total) * 100).toFixed(1) : '0.0';
    console.log(`  - ${k}: ${rate}% (${v.wins}/${v.total})`);
  }
  console.log('\n[滅絕死因分佈]');
  for (const [cause, count] of Object.entries(deathCauses).sort((a, b) => b[1] - a[1])) {
    console.log(`  - ${cause}: ${count} 次 (${((count / totalRuns) * 100).toFixed(1)}%)`);
  }
}

runSimulation(1000);
