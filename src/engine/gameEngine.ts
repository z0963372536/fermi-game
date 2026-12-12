import eventsData from '../data/events.json';
import planetsConfig from '../data/planets.json';
import { TECH_TREE } from '../data/techTree';
import type {
  AchievementDef,
  BeaconRecord,
  EraInfo,
  EventChoice,
  GameEvent,
  GameState,
  GraveyardRecord,
  PlanetProfile,
  PlanetType,
  ResourceEffects,
  SpeciesId,
  SpeciesProfile,
  StarType,
  TechBranch,
  TechNode,
  TurnOutcome,
} from '../types/game';

interface StarConfig {
  starType: StarType;
  starLabel: string;
  traitDescription: string;
  difficultyScore: number;
  initialEffects: ResourceEffects;
  initialNote?: string;
  passiveEffects?: ResourceEffects;
  passiveNote?: string;
  compatiblePlanetTypes: PlanetType[];
  stageWeightMultipliers: Record<string, number>;
}

interface PlanetTypeConfig {
  label: string;
  description: string;
  tagLabel: string;
  tagCategory: 'celestial' | 'tech' | 'risk' | 'cosmic';
  difficultyScore: number;
  initialEffects: ResourceEffects;
  initialNote?: string;
  passiveEffects?: ResourceEffects;
  passiveNote?: string;
}

interface GalaxySectorConfig {
  sector: string;
  onVoyager: boolean;
  weight: number;
}

interface SpeciesConfig extends SpeciesProfile {
  tagLabel: string;
  passiveEffects?: ResourceEffects;
  passiveNote?: string;
}

const STAR_CONFIGS = planetsConfig.stars as StarConfig[];
const PLANET_TYPE_CONFIGS = planetsConfig.planetTypes as Record<PlanetType, PlanetTypeConfig>;
const GALAXY_SECTORS = planetsConfig.galaxySectors as GalaxySectorConfig[];
const SPECIES_CONFIGS = planetsConfig.species as SpeciesConfig[];
const BALANCE_CONFIG = planetsConfig.balance;
export const GENESIS_TOTAL_STEPS = BALANCE_CONFIG.genesisSteps ?? 5;
export const SAPIENCE_THRESHOLD = BALANCE_CONFIG.sapienceThreshold ?? 5;

export const SPECIES_CATALOG: SpeciesProfile[] = SPECIES_CONFIGS;

const GRAVEYARD_STORAGE_KEY = 'fermi_paradox_graveyard_v1';
const BEACON_STORAGE_KEY = 'fermi_paradox_beacons_v1';
const ACHIEVEMENT_STORAGE_KEY = 'fermi_paradox_achievements_v1';
const ALL_EVENTS = eventsData as GameEvent[];

export const ACHIEVEMENT_CATALOG: AchievementDef[] = [
  {
    id: 'first_beacon',
    icon: '🗼',
    title: '點亮燈塔',
    description: '首次將訊號推升至 100%，跨越宇宙大過濾器',
  },
  {
    id: 'three_beacons',
    icon: '🌌',
    title: '銀河群星',
    description: '累計點亮 3 座以上深空燈塔',
    hint: '任何星球與物種累計成功發射訊號達 3 次即可達成',
  },
  {
    id: 'pale_blue_dot',
    icon: '🌍',
    title: '黯淡藍點',
    description: '於航海家一號航道上發現金唱片與「黯淡藍點」',
    hint: '選星時挑選「位於航海家一號航道」的星系可提高遭遇機率',
  },
  {
    id: 'hunter_survivor',
    icon: '🏹',
    title: '獵人眼皮下',
    description: '遭遇黑暗森林「光粒」鎖定並成功存活下來',
    hint: '高訊號階段遭遇光粒獵人時，運用隱蔽／防衛手段存活',
  },
  {
    id: 'rogue_victory',
    icon: '❄️',
    title: '暗夜火種',
    description: '以極寒「流浪冰封行星」完成深空廣播',
    hint: '選星時挑戰無母恆星的流浪冰封行星並達成 100% 訊號',
  },
  {
    id: 'silicon_ascension',
    icon: '🤖',
    title: '矽基飛升',
    description: '在超級 AI 自主權限狀態下點亮深空信標',
    hint: '於 AI 奇異點相關事件中選擇賦予超級 AI 自主權限並破關',
  },
  {
    id: 'tech_master',
    icon: '🧬',
    title: '奇點建築師',
    description: '單局內同時持有 6 項以上科技樹技能',
    hint: '優先累積研究點並點亮各分支低階科技節點',
  },
  {
    id: 'first_extinction',
    icon: '🪦',
    title: '大過濾器的見證',
    description: '見證第一顆文明行星在沉默中殞落',
  },
  {
    id: 'phoenix_world',
    icon: '🔄',
    title: '輪迴之星',
    description: '在同一顆曾毀滅的星球重新孕育新生命並跨越靜默',
    hint: '行星毀滅但能源尚未歸零時，點擊「在同一顆星球重啟演化」並破關',
  },
  {
    id: 'dyson_sphere',
    icon: '☀️',
    title: '二級文明曙光',
    description: '成功展開戴森光帆陣列，構築恆星級能源網路',
    hint: '點亮高階能源科技可大幅提升核融合與戴森雲事件出現機率',
  },
  {
    id: 'victory_mammal',
    icon: '🧠',
    title: '智人星火',
    description: '以碳基群居哺乳類完成深空訊號廣播',
  },
  {
    id: 'victory_avian',
    icon: '🦅',
    title: '天穹羽翼',
    description: '以空域群飛鳥類完成深空訊號廣播',
  },
  {
    id: 'victory_reptile',
    icon: '🦎',
    title: '冷血紀年',
    description: '以變溫鱗甲爬行類完成深空訊號廣播',
  },
  {
    id: 'victory_cephalopod',
    icon: '🐙',
    title: '深海藍光',
    description: '以深海智慧頭足類完成深空訊號廣播',
  },
  {
    id: 'victory_insect',
    icon: '🐝',
    title: '蜂巢共鳴',
    description: '以擬真社會性昆蟲完成深空訊號廣播',
  },
  {
    id: 'victory_silicon',
    icon: '💎',
    title: '結晶詩篇',
    description: '以共生矽基晶體生命完成深空訊號廣播',
  },
  {
    id: 'all_species_master',
    icon: '🏆',
    title: '萬象之聲',
    description: '累計以全部 6 種不同智慧物種完成深空廣播',
    hint: '透過生命演化期的不同生物抉擇，解鎖並破關全部 6 種智慧物種',
  },
];

export interface AchievementProgress {
  current: number;
  target: number;
  label: string;
  missingIcons?: string[];
}

export function getAchievementProgress(id: string): AchievementProgress | null {
  if (id === 'three_beacons') {
    const count = Math.min(3, getBeacons().length);
    return { current: count, target: 3, label: `${count}/3 座燈塔` };
  }
  if (id === 'all_species_master') {
    const unlocked = getUnlockedAchievements();
    const completed = SPECIES_CATALOG.filter((sp) => Boolean(unlocked[`victory_${sp.id}`]));
    const missing = SPECIES_CATALOG.filter((sp) => !unlocked[`victory_${sp.id}`]).map(
      (sp) => `${sp.icon}${sp.name.slice(0, 4)}`
    );
    return {
      current: completed.length,
      target: SPECIES_CATALOG.length,
      label: `${completed.length}/${SPECIES_CATALOG.length} 物種`,
      missingIcons: missing,
    };
  }
  return null;
}

export function clearAllRecords(): void {
  try {
    localStorage.removeItem(GRAVEYARD_STORAGE_KEY);
    localStorage.removeItem(BEACON_STORAGE_KEY);
    localStorage.removeItem(ACHIEVEMENT_STORAGE_KEY);
  } catch {
    // 忽略儲存空間限制
  }
}

export function getBroadcastQuote(state: GameState): string {
  if (state.flags.includes('pale_blue_dot_discovered')) {
    return '「致遙遠的黯淡藍點：我們看見了你們的金唱片。現在，輪到我們向你們揮手了。」';
  }
  if (state.flags.includes('ai_unleashed')) {
    return '「碳基的搖籃已成過去，但我們承載著他們所有的夢，在群星間永恆迴響。」';
  }
  if (state.flags.includes('species_avian')) {
    return '「曾幾何時我們只以雙翼丈量雲層；如今，羽翼化作光束掠過億萬光年。」';
  }
  if (state.flags.includes('species_reptile')) {
    return '「歷經億萬年冷靜的等待與蛻變，我們終於將恆溫的群星寫入地質紀年。」';
  }
  if (state.flags.includes('species_insect')) {
    return '「億萬個微小的節點共振成同一首合唱——巢群的意志已抵達深空。」';
  }
  if (state.flags.includes('species_cephalopod')) {
    return '「從深海的無聲光影到星際氫線——我們跨越了海水與真空的阻隔。」';
  }
  if (state.flags.includes('species_silicon')) {
    return '「以行星地函為弦、以結晶為詩，這道脈衝是我們存在過的證明。」';
  }
  return '「如果有人在幾萬光年外聽見這段雜訊——我們曾經愛過、掙扎過，也仰望過同一片星空。」';
}

export function getUnlockedAchievements(): Record<string, number> {
  try {
    const raw = localStorage.getItem(ACHIEVEMENT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function unlockAchievements(ids: string[]): void {
  if (ids.length === 0) return;
  try {
    const current = getUnlockedAchievements();
    let changed = false;
    const now = Date.now();
    for (const id of ids) {
      if (!current[id]) {
        current[id] = now;
        changed = true;
      }
    }
    if (changed) {
      localStorage.setItem(ACHIEVEMENT_STORAGE_KEY, JSON.stringify(current));
    }
  } catch {
    // 忽略儲存空間限制
  }
}

// 供前端顯示的標籤名稱與類型對照表（自動過濾掉內部的 seen_ 追蹤標籤）
export interface DisplayTag {
  key: string;
  label: string;
  category: 'celestial' | 'tech' | 'risk' | 'cosmic';
}

interface PassiveRule {
  effects: ResourceEffects;
  note: string;
}

const TAG_CATALOG: Record<string, Omit<DisplayTag, 'key'>> = {};
const PASSIVE_FLAG_EFFECTS: Record<string, PassiveRule> = {};

// 從 planets.json 動態組裝標籤與被動規則
for (const [key, cfg] of Object.entries(
  planetsConfig.extraTags as Record<
    string,
    {
      label: string;
      category: DisplayTag['category'];
      passiveEffects?: ResourceEffects;
      passiveNote?: string;
    }
  >
)) {
  TAG_CATALOG[key] = { label: cfg.label, category: cfg.category };
  if (cfg.passiveEffects && cfg.passiveNote) {
    PASSIVE_FLAG_EFFECTS[key] = { effects: cfg.passiveEffects, note: cfg.passiveNote };
  }
}

for (const star of STAR_CONFIGS) {
  if (star.passiveEffects && star.passiveNote) {
    PASSIVE_FLAG_EFFECTS[`star_${star.starType}`] = {
      effects: star.passiveEffects,
      note: star.passiveNote,
    };
  }
}

for (const [pType, cfg] of Object.entries(PLANET_TYPE_CONFIGS)) {
  TAG_CATALOG[`planet_${pType}`] = { label: cfg.tagLabel, category: cfg.tagCategory };
  if (cfg.passiveEffects && cfg.passiveNote) {
    PASSIVE_FLAG_EFFECTS[`planet_${pType}`] = {
      effects: cfg.passiveEffects,
      note: cfg.passiveNote,
    };
  }
}

for (const sp of SPECIES_CONFIGS) {
  TAG_CATALOG[sp.flag] = { label: sp.tagLabel, category: 'tech' };
  if (sp.passiveEffects && sp.passiveNote) {
    PASSIVE_FLAG_EFFECTS[sp.flag] = { effects: sp.passiveEffects, note: sp.passiveNote };
  }
}

export function getTagPassiveNote(flag: string): string | null {
  return PASSIVE_FLAG_EFFECTS[flag]?.note ?? null;
}

export function getEraInfo(signal: number): EraInfo {
  if (signal >= 85) {
    return {
      index: 4,
      code: 'ERA_IV // GREAT_FILTER',
      label: '大過濾器終局倒數',
      subtitle: '高功率訊號即將穿透星際塵埃，黑暗森林風險急遽升高',
    };
  }
  if (signal >= 60) {
    return {
      index: 3,
      code: 'ERA_III // SINGULARITY',
      label: '奇點與星際邊界',
      subtitle: '文明觸及行星尺度工程與非人智慧的臨界點',
    };
  }
  if (signal >= 25) {
    return {
      index: 2,
      code: 'ERA_II // ATOMIC_GRID',
      label: '核子與全球電網期',
      subtitle: '工業產能與電磁波輻射開始改變整顆星球的面貌',
    };
  }
  return {
    index: 1,
    code: 'ERA_I // CRADLE',
    label: '行星搖籃期',
    subtitle: '智慧生命剛學會仰望星空，仍受制於天體與生態波動',
  };
}

export function getVisibleTags(flags: string[]): DisplayTag[] {
  return flags
    .filter((flag) => !flag.startsWith('seen_') && !flag.startsWith('star_'))
    .map((flag) => {
      const meta = TAG_CATALOG[flag];
      if (meta) {
        return { key: flag, ...meta };
      }
      return { key: flag, label: flag, category: 'tech' };
    });
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, value));
}

export function getGraveyard(): GraveyardRecord[] {
  try {
    const raw = localStorage.getItem(GRAVEYARD_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GraveyardRecord[]) : [];
  } catch {
    return [];
  }
}

function saveToGraveyard(record: GraveyardRecord): void {
  try {
    const existing = getGraveyard();
    const updated = [record, ...existing].slice(0, 10);
    localStorage.setItem(GRAVEYARD_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // 忽略儲存空間或無痕模式限制
  }
}

export function getBeacons(): BeaconRecord[] {
  try {
    const raw = localStorage.getItem(BEACON_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as BeaconRecord[]) : [];
  } catch {
    return [];
  }
}

function saveToBeacons(record: BeaconRecord): void {
  try {
    const existing = getBeacons();
    const updated = [record, ...existing].slice(0, 10);
    localStorage.setItem(BEACON_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // 忽略儲存空間或無痕模式限制
  }
}

function generateRandomPlanet(excludedNames?: Set<string>): PlanetProfile {
  const prefixes = ['Kepler', 'Gliese', 'TRAPPIST', 'Proxima', 'HD', 'Tau-Ceti'];
  let name = '';
  for (let attempt = 0; attempt < 50; attempt++) {
    const code = Math.floor(100 + Math.random() * 899);
    const suffix = ['b', 'c', 'd', 'e'][Math.floor(Math.random() * 4)];
    const candidate = `${prefixes[Math.floor(Math.random() * prefixes.length)]}-${code}${suffix}`;
    if (!excludedNames || !excludedNames.has(candidate)) {
      name = candidate;
      break;
    }
  }
  if (!name) {
    name = `Kepler-${Math.floor(1000 + Math.random() * 8999)}b`;
  }

  const hasMoon = Math.random() < 0.7;
  const hasRing = Math.random() < 0.35;
  const radiusEarth = Number((0.88 + Math.random() * 0.34).toFixed(2));

  const baseStar = STAR_CONFIGS[Math.floor(Math.random() * STAR_CONFIGS.length)];
  const candidates = baseStar.compatiblePlanetTypes;
  const planetType = candidates[Math.floor(Math.random() * candidates.length)];
  const pMeta = PLANET_TYPE_CONFIGS[planetType];

  const totalSectorWeight = GALAXY_SECTORS.reduce((s, g) => s + g.weight, 0);
  let sectorRoll = Math.random() * totalSectorWeight;
  let chosenGalaxy = GALAXY_SECTORS[0];
  for (const g of GALAXY_SECTORS) {
    if (sectorRoll < g.weight) {
      chosenGalaxy = g;
      break;
    }
    sectorRoll -= g.weight;
  }

  return {
    name,
    starType: baseStar.starType,
    starLabel: baseStar.starLabel,
    planetType,
    planetTypeLabel: pMeta.label,
    traitDescription: `${baseStar.traitDescription} ${pMeta.description}`,
    galaxySector: chosenGalaxy.sector,
    onVoyagerPath: chosenGalaxy.onVoyager,
    hasMoon,
    hasRing,
    radiusEarth,
  };
}

export function generateCandidatePlanets(count = 3): PlanetProfile[] {
  const usedNames = new Set<string>([
    ...getBeacons().map((b) => b.planetName),
    ...getGraveyard().map((g) => g.planetName),
  ]);
  const list: PlanetProfile[] = [];
  for (let i = 0; i < count; i++) {
    const planet = generateRandomPlanet(usedNames);
    usedNames.add(planet.name);
    list.push(planet);
  }
  return list;
}

export function getPlanetDifficultyInfo(planet: PlanetProfile): {
  label: string;
  color: string;
} {
  const starScore =
    STAR_CONFIGS.find((s) => s.starType === planet.starType)?.difficultyScore ?? 0;
  const planetScore = PLANET_TYPE_CONFIGS[planet.planetType]?.difficultyScore ?? 0;
  const score = starScore + planetScore + (planet.hasMoon ? 0 : 1);

  if (score >= 3) return { label: '極限地獄', color: '#ef4444' };
  if (score >= 1) return { label: '進階挑戰', color: '#f59e0b' };
  return { label: '標準宜居', color: '#4ade80' };
}

// 依條件、權重與「同局不重複」原則抽取下一張事件卡
export function drawNextEvent(state: GameState): GameEvent | null {
  if (state.phase === 'species_select') return null;

  // 85% 以上訊號進入大過濾器終局倒數：優先強制觸發終局總裝事件
  if (
    state.phase === 'civilization' &&
    state.signal >= 85 &&
    !state.flags.includes('seen_evt_final_filter_climax_31')
  ) {
    const climaxEvt = ALL_EVENTS.find((e) => e.id === 'evt_final_filter_climax_31');
    if (climaxEvt) return climaxEvt;
  }

  const eligibleEvents = ALL_EVENTS.filter((evt) => {
    // 核心過濾：同一局已出現過的事件不再重複抽取
    if (state.flags.includes(`seen_${evt.id}`)) {
      return false;
    }

    const cond = evt.conditions;
    const evtPhase = cond?.phase ?? 'civilization';
    if (evtPhase !== state.phase) return false;
    if (!cond) return true;

    const turnValue = state.phase === 'genesis' ? state.genesisStep : state.turn;
    if (cond.min_turn !== undefined && turnValue < cond.min_turn) return false;
    if (cond.max_turn !== undefined && turnValue > cond.max_turn) return false;
    if (cond.min_signal !== undefined && state.signal < cond.min_signal) return false;

    if (cond.required_flags?.some((flag) => !state.flags.includes(flag))) {
      return false;
    }
    if (cond.forbidden_flags?.some((flag) => state.flags.includes(flag))) {
      return false;
    }

    return true;
  });

  if (eligibleEvents.length === 0) return null;

  const starCfg = STAR_CONFIGS.find((s) => s.starType === state.planet.starType);
  const hasFusionTech =
    state.unlockedTechs.includes('tech_energy_solar') ||
    state.unlockedTechs.includes('tech_energy_zeropoint_theory');
  const hasReactorTech = state.unlockedTechs.includes('tech_energy_zeropoint_reactor');

  const weightedPool = eligibleEvents.map((evt) => {
    let mult = starCfg?.stageWeightMultipliers[evt.stage] ?? 1;
    // 科技樹與關鍵巨構事件連動：研發高階能源科技後大幅提升核融合／戴森雲出現機率
    if (evt.id === 'evt_tech_fusion_07' && hasFusionTech) {
      mult *= 3.0;
    }
    if (evt.id === 'evt_tech_dysonswarm_24') {
      if (hasReactorTech) mult *= 5.0;
      else if (hasFusionTech) mult *= 3.2;
    }
    // 航海家一號航道提高黯淡藍點遭遇權重
    if (state.planet.onVoyagerPath && evt.conditions?.required_flags?.includes('on_voyager_path')) {
      mult *= 2.2;
    }
    // 專屬物種事件提高出現機率，強化各物種差異體感
    if (evt.id.startsWith('evt_species_')) {
      mult *= 1.5;
    }
    return { event: evt, weight: evt.weight * mult };
  });

  const totalWeight = weightedPool.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;

  for (const item of weightedPool) {
    if (roll < item.weight) {
      return item.event;
    }
    roll -= item.weight;
  }

  return weightedPool[0].event;
}

export function initGame(chosenPlanet?: PlanetProfile): GameState {
  const planet = chosenPlanet ?? generateRandomPlanet();
  const graveyard = getGraveyard();
  const beacons = getBeacons();

  const initialFlags: string[] = [
    `star_${planet.starType}`,
    `planet_${planet.planetType}`,
    planet.hasMoon ? 'has_moon' : 'no_moon',
  ];
  if (planet.hasRing) initialFlags.push('has_ring');
  if (planet.radiusEarth >= 1.15) initialFlags.push('super_earth');
  if (planet.onVoyagerPath) initialFlags.push('on_voyager_path');
  if (graveyard.length > 0) initialFlags.push('has_previous_graveyard');

  let initialSignal = BALANCE_CONFIG.initialSignal;
  let initialEnergy = BALANCE_CONFIG.initialEnergy;
  let initialEcology = BALANCE_CONFIG.initialEcology;
  let initialCohesion = BALANCE_CONFIG.initialCohesion;
  const modifierNotes: string[] = [];

  const starCfg = STAR_CONFIGS.find((s) => s.starType === planet.starType);
  if (starCfg) {
    initialSignal += starCfg.initialEffects.signal ?? 0;
    initialEnergy += starCfg.initialEffects.energy ?? 0;
    initialEcology += starCfg.initialEffects.ecology ?? 0;
    initialCohesion += starCfg.initialEffects.cohesion ?? 0;
    if (starCfg.initialNote) modifierNotes.push(starCfg.initialNote);
  }

  const pCfg = PLANET_TYPE_CONFIGS[planet.planetType];
  if (pCfg) {
    initialSignal += pCfg.initialEffects.signal ?? 0;
    initialEnergy += pCfg.initialEffects.energy ?? 0;
    initialEcology += pCfg.initialEffects.ecology ?? 0;
    initialCohesion += pCfg.initialEffects.cohesion ?? 0;
    if (pCfg.initialNote) modifierNotes.push(pCfg.initialNote);
  }

  if (planet.hasMoon) {
    initialEcology += 10;
    modifierNotes.push('大型衛星穩定自轉軸（生態 +10）');
  } else {
    initialEcology -= 8;
    modifierNotes.push('缺乏衛星導致傾角擺動（生態 -8）');
  }

  if (planet.hasRing) {
    initialEnergy += 12;
    initialSignal += 5;
    modifierNotes.push('行星環冰晶與礦脈易於開採（能源 +12, 訊號 +5）');
  }

  if (planet.radiusEarth >= 1.15) {
    initialEnergy -= 5;
    modifierNotes.push(`超級地球高重力井（${planet.radiusEarth} R⊕，能源 -5）`);
  }

  const deepSpaceLog =
    beacons.length > 0
      ? `[深空燈塔] 接收到來自成功文明 ${beacons[0].planetName} 的跨星系脈衝導引……`
      : graveyard.length > 0
        ? `[深空背景] 射電陣列偵測到來自 ${graveyard[0].planetName} 方向的微弱殘響……`
        : `[深空背景] 宇宙一片寂靜，尚未發現任何智慧訊號。`;

  const baseState: GameState = {
    status: 'playing',
    phase: 'genesis',
    genesisStep: 1,
    sapienceScore: 0,
    evolutionLoopCount: 0,
    rebirthCount: 0,
    turn: 1,
    planet,
    signal: clamp(initialSignal),
    energy: clamp(initialEnergy),
    ecology: clamp(initialEcology),
    cohesion: clamp(initialCohesion),
    researchPoints: 0,
    unlockedTechs: [],
    rescanCharges: 2,
    stabilizeCharges: 1,
    salvageAvailable: graveyard.length > 0 || beacons.length > 0,
    flags: initialFlags,
    logs: [
      `[生命紀元 001] 觀測鎖定 ${planet.galaxySector} 行星 ${planet.name}（${planet.starLabel}，半徑 ${planet.radiusEarth} R⊕），等待原始生命萌芽。`,
      `[天體體質] ${modifierNotes.join('｜')}`,
      deepSpaceLog,
    ],
    currentEvent: null,
    pendingOutcome: null,
  };

  return {
    ...baseState,
    currentEvent: drawNextEvent(baseState),
  };
}

export function hasSapiencePotential(state: GameState): boolean {
  return state.sapienceScore >= SAPIENCE_THRESHOLD;
}

export function getAvailableSpecies(state: GameState): SpeciesProfile[] {
  const matched = SPECIES_CATALOG.filter(
    (sp) => !sp.requiredFlags || sp.requiredFlags.length === 0 || sp.requiredFlags.every((f) => state.flags.includes(f))
  );
  if (matched.length >= 2) {
    return matched;
  }
  const result = [...matched];
  for (const fallbackId of ['mammal', 'cephalopod', 'silicon'] as SpeciesId[]) {
    if (result.length >= 3) break;
    const candidate = SPECIES_CATALOG.find((sp) => sp.id === fallbackId);
    if (candidate && !result.some((sp) => sp.id === candidate.id)) {
      result.push(candidate);
    }
  }
  return result;
}

export function restartGenesisBranch(state: GameState): GameState {
  if (state.status !== 'playing' || state.phase !== 'species_select') return state;

  const nextLoop = state.evolutionLoopCount + 1;
  const cleanedFlags = state.flags.filter(
    (f) =>
      !f.startsWith('seen_evt_genesis_') &&
      !f.startsWith('seen_evt_tax_') &&
      !f.startsWith('bio_') &&
      !f.startsWith('phylum_') &&
      !f.startsWith('class_')
  );

  const nextState: GameState = {
    ...state,
    phase: 'genesis',
    genesisStep: 1,
    sapienceScore: 0,
    evolutionLoopCount: nextLoop,
    energy: clamp(Math.max(38, state.energy)),
    ecology: clamp(Math.max(48, state.ecology)),
    cohesion: clamp(Math.max(44, state.cohesion)),
    flags: cleanedFlags,
    logs: [
      `[演化分歧 #${nextLoop}] 非智慧野生動物稱霸數千萬年後自然更迭，新的生命分支在行星上重新萌芽！`,
      ...state.logs,
    ],
    currentEvent: null,
    pendingOutcome: null,
  };

  return {
    ...nextState,
    currentEvent: drawNextEvent(nextState),
  };
}

export function selectSpecies(state: GameState, speciesId: SpeciesId): GameState {
  if (
    state.status !== 'playing' ||
    state.phase !== 'species_select' ||
    !hasSapiencePotential(state)
  ) {
    return state;
  }
  const species = SPECIES_CATALOG.find((s) => s.id === speciesId);
  if (!species) return state;

  const nextSignal = clamp(state.signal + (species.statBonuses.signal ?? 0));
  const nextEnergy = clamp(state.energy + (species.statBonuses.energy ?? 0));
  const nextEcology = clamp(state.ecology + (species.statBonuses.ecology ?? 0));
  const nextCohesion = clamp(state.cohesion + (species.statBonuses.cohesion ?? 0));

  const hasRuins = state.flags.includes('predecessor_ruins');
  const bonusRp = hasRuins ? 2 : 1;

  const nextState: GameState = {
    ...state,
    phase: 'civilization',
    species,
    turn: state.turn + 1,
    signal: nextSignal,
    energy: nextEnergy,
    ecology: nextEcology,
    cohesion: nextCohesion,
    researchPoints: state.researchPoints + bonusRp,
    flags: Array.from(new Set([...state.flags, species.flag])),
    logs: [
      `[文明誕生] 智慧物種「${species.name}」脫穎而出，點燃第一座城市燈火${
        hasRuins ? '並發掘前代史前遺跡（獲得 2 RP）' : '與科研火種（獲得 1 RP）'
      }！`,
      ...state.logs,
    ],
    currentEvent: null,
    pendingOutcome: null,
  };

  return {
    ...nextState,
    currentEvent: drawNextEvent(nextState),
  };
}

export function canRebirthOnPlanet(state: GameState): boolean {
  return (
    state.status === 'extinct' &&
    state.energy > 0 &&
    !(state.endingTitle ?? '').includes('光粒')
  );
}

export function rebirthOnPlanet(state: GameState): GameState {
  if (!canRebirthOnPlanet(state)) return state;

  const nextRebirth = state.rebirthCount + 1;
  const preservedFlags = state.flags.filter(
    (f) =>
      f.startsWith('star_') ||
      f.startsWith('planet_') ||
      f === 'has_moon' ||
      f === 'no_moon' ||
      f === 'has_ring' ||
      f === 'super_earth' ||
      f === 'on_voyager_path' ||
      f === 'has_previous_graveyard'
  );
  preservedFlags.push('predecessor_ruins');

  const recoveredEnergy = clamp(Math.max(40, Math.min(78, Math.round(state.energy * 0.6 + 26))));

  const nextState: GameState = {
    status: 'playing',
    phase: 'genesis',
    genesisStep: 1,
    sapienceScore: 0,
    evolutionLoopCount: 0,
    rebirthCount: nextRebirth,
    species: undefined,
    turn: 1,
    planet: state.planet,
    signal: 0,
    energy: recoveredEnergy,
    ecology: 62,
    cohesion: 65,
    researchPoints: 0,
    unlockedTechs: [],
    rescanCharges: 2,
    stabilizeCharges: 1,
    salvageAvailable: true,
    flags: Array.from(new Set(preservedFlags)),
    logs: [
      `[地質輪迴 #${nextRebirth}] 歷經數億年沉寂，${state.planet.name} 憑藉殘存能源（${recoveredEnergy}%）再次孕育出原始生命！`,
      `[史前遺跡] 地層中埋藏著前代殞落文明的痕跡，將來若能重建文明可額外獲得 +1 RP。`,
    ],
    currentEvent: null,
    pendingOutcome: null,
  };

  return {
    ...nextState,
    currentEvent: drawNextEvent(nextState),
  };
}

export function getEffectiveGambleRate(
  state: GameState,
  event: GameEvent | null,
  choice: EventChoice
): { baseRate: number; finalRate: number; modifiers: string[] } | null {
  if (!choice.gamble) return null;
  const baseRate = choice.gamble.success_rate;
  let deltaSum = 0;
  const modifiers: string[] = [];
  const stage = event?.stage ?? '';

  for (const techId of state.unlockedTechs) {
    const node = TECH_TREE.find((t) => t.id === techId);
    if (!node?.gambleModifier) continue;
    const { stages, delta, note } = node.gambleModifier;
    if (!stages || stages.includes(stage)) {
      deltaSum += delta;
      modifiers.push(note);
    }
  }

  const finalRate = Math.max(0.05, Math.min(0.95, Number((baseRate + deltaSum).toFixed(2))));
  return { baseRate, finalRate, modifiers };
}

export function getAvailableChoices(
  state: GameState,
  choices: EventChoice[]
): EventChoice[] {
  return choices.filter((choice) => {
    if (!choice.required_techs || choice.required_techs.length === 0) {
      return true;
    }
    return choice.required_techs.every((techId) =>
      state.unlockedTechs.includes(techId)
    );
  });
}

export function getTechBlockReason(state: GameState, techId: string): string | null {
  if (state.status !== 'playing' || state.pendingOutcome) return '非進行中狀態';
  if (state.phase !== 'civilization') return '需先完成生命演化並建立文明';
  if (state.unlockedTechs.includes(techId)) return '已研發';
  const node = TECH_TREE.find((t) => t.id === techId);
  if (!node) return '未知科技';
  if (node.requires && !state.unlockedTechs.includes(node.requires)) {
    const reqName = TECH_TREE.find((t) => t.id === node.requires)?.name ?? node.requires;
    return `需先研發：${reqName}`;
  }
  if (node.branch === 'energy' && state.cohesion < 35) {
    return '社會動盪：需社會凝聚 ≥ 35% 才能建設能源設施';
  }
  if (node.branch === 'ecology' && node.tier >= 2 && state.energy < 30) {
    return '電力不足：需行星能源 ≥ 30% 才能維持高階生態工程';
  }
  if (node.branch === 'cohesion' && node.tier >= 2 && state.ecology < 30) {
    return '生存危機：需生態穩定 ≥ 30% 才能推進高階社會整合';
  }
  if (state.researchPoints < node.cost) {
    return `研發點數不足（需 ${node.cost} RP）`;
  }
  return null;
}

export function canUnlockTech(state: GameState, techId: string): boolean {
  return getTechBlockReason(state, techId) === null;
}

export function unlockTech(state: GameState, techId: string): GameState {
  if (!canUnlockTech(state, techId)) return state;
  const node = TECH_TREE.find((t) => t.id === techId) as TechNode;
  const nextUnlocked = [...state.unlockedTechs, node.id];
  if (nextUnlocked.length >= 6) {
    unlockAchievements(['tech_master']);
  }
  return {
    ...state,
    researchPoints: state.researchPoints - node.cost,
    unlockedTechs: nextUnlocked,
    logs: [
      `[科技研發] 解鎖【${node.name}】：${node.description}`,
      ...state.logs,
    ],
  };
}

export function resolveChoice(state: GameState, choice: EventChoice): GameState {
  if (state.status !== 'playing') return state;

  let appliedEffects: ResourceEffects = {};
  let addedFlags: string[] = [];
  let outcomeLog = '';
  let gambleSuccess: boolean | undefined;
  let gambleRateInfo: TurnOutcome['gambleRateInfo'];
  let loseTechCount = 0;
  let sapienceDelta = 0;
  let customEnding: { title: string; reason: string } | undefined;

  if (choice.gamble) {
    const rateInfo = getEffectiveGambleRate(state, state.currentEvent, choice);
    const effectiveRate = rateInfo ? rateInfo.finalRate : choice.gamble.success_rate;
    gambleRateInfo = rateInfo ?? undefined;

    const isSuccess = Math.random() < effectiveRate;
    gambleSuccess = isSuccess;
    const result = isSuccess ? choice.gamble.on_success : choice.gamble.on_failure;
    appliedEffects = { ...result.effects };
    sapienceDelta = result.sapience_delta ?? 0;
    addedFlags = result.add_flags ?? [];
    loseTechCount = result.lose_tech_count ?? 0;
    customEnding = result.custom_ending;
    outcomeLog = `${isSuccess ? '【檢定成功】' : '【檢定失敗】'}${result.log}`;
  } else {
    appliedEffects = { ...(choice.effects ?? {}) };
    sapienceDelta = choice.sapience_delta ?? 0;
    addedFlags = choice.add_flags ?? [];
    loseTechCount = choice.lose_tech_count ?? 0;
    customEnding = choice.custom_ending;
    outcomeLog = choice.log ?? `執行決策：${choice.label}`;
  }

  // 結算科技樹損毀懲罰（優先移除最高階的葉節點科技，確保前置鏈完整）
  let nextUnlockedTechs = [...state.unlockedTechs];
  const lostTechNames: string[] = [];
  if (loseTechCount > 0 && nextUnlockedTechs.length > 0) {
    const sortedOwned = [...nextUnlockedTechs].sort((a, b) => {
      const ta = TECH_TREE.find((t) => t.id === a)?.tier ?? 0;
      const tb = TECH_TREE.find((t) => t.id === b)?.tier ?? 0;
      return tb - ta;
    });
    const toRemove = sortedOwned.slice(0, loseTechCount);
    nextUnlockedTechs = nextUnlockedTechs.filter((id) => !toRemove.includes(id));
    for (const id of toRemove) {
      const name = TECH_TREE.find((t) => t.id === id)?.name;
      if (name) lostTechNames.push(name);
    }
    if (lostTechNames.length > 0) {
      outcomeLog += `（科技設施損毀，失去：${lostTechNames.join('、')}）`;
    }
  }

  // 結算已持有標籤與科技樹帶來的每回合被動影響與損耗減免
  let passiveSignal = 0;
  let passiveEnergy = 0;
  let passiveEcology = 0;
  let passiveCohesion = 0;
  const passiveNotes: string[] = [];
  const dampening: Record<TechBranch, number> = {
    energy: 0,
    ecology: 0,
    cohesion: 0,
  };

  for (const flag of state.flags) {
    const rule = PASSIVE_FLAG_EFFECTS[flag];
    if (!rule) continue;
    passiveSignal += rule.effects.signal ?? 0;
    passiveEnergy += rule.effects.energy ?? 0;
    passiveEcology += rule.effects.ecology ?? 0;
    passiveCohesion += rule.effects.cohesion ?? 0;
    passiveNotes.push(rule.note);
  }

  for (const techId of state.unlockedTechs) {
    const node = TECH_TREE.find((t) => t.id === techId);
    if (!node) continue;
    if (node.passiveEffects) {
      passiveSignal += node.passiveEffects.signal ?? 0;
      passiveEnergy += node.passiveEffects.energy ?? 0;
      passiveEcology += node.passiveEffects.ecology ?? 0;
      passiveCohesion += node.passiveEffects.cohesion ?? 0;
      passiveNotes.push(node.name);
    }
    if (node.lossDampening) {
      dampening.energy = Math.min(0.6, dampening.energy + (node.lossDampening.energy ?? 0));
      dampening.ecology = Math.min(0.6, dampening.ecology + (node.lossDampening.ecology ?? 0));
      dampening.cohesion = Math.min(0.6, dampening.cohesion + (node.lossDampening.cohesion ?? 0));
    }
  }

  // 時代熵增維持成本：從 planets.json 讀取各階段的系統維持耗損
  if (state.phase === 'genesis') {
    passiveEnergy += BALANCE_CONFIG.genesisEntropy.energy;
    passiveEcology += BALANCE_CONFIG.genesisEntropy.ecology;
    passiveNotes.push(
      `早期行星環境嚴酷 ${BALANCE_CONFIG.genesisEntropy.energy}⚡ ${BALANCE_CONFIG.genesisEntropy.ecology}🌿`
    );
  } else if (state.phase === 'civilization') {
    const eraIdx = String(getEraInfo(state.signal).index) as '1' | '2' | '3' | '4';
    const entropy = BALANCE_CONFIG.eraEntropy[eraIdx];
    if (entropy) {
      passiveEnergy += entropy.energy;
      passiveEcology += entropy.ecology;
      passiveCohesion += entropy.cohesion;
      passiveNotes.push(entropy.note);
    }
  }

  // 低數值連動牽制：任一基礎指標過低時拖累其他系統
  if (state.cohesion < 25) {
    passiveEnergy -= 1;
    passiveNotes.push('社會動盪拖累 -1⚡');
  }
  if (state.energy < 20) {
    passiveCohesion -= 1;
    passiveNotes.push('限電引發民怨 -1🤝');
  }

  const applyDampenedEffect = (val: number | undefined, branch?: TechBranch): number => {
    const raw = val ?? 0;
    if (raw >= 0 || !branch || dampening[branch] <= 0) return raw;
    return Math.round(raw * (1 - dampening[branch]));
  };

  const nextSignal = clamp(state.signal + (appliedEffects.signal ?? 0) + passiveSignal);
  const nextEnergy = clamp(
    state.energy + applyDampenedEffect(appliedEffects.energy, 'energy') + passiveEnergy
  );
  const nextEcology = clamp(
    state.ecology + applyDampenedEffect(appliedEffects.ecology, 'ecology') + passiveEcology
  );
  const nextCohesion = clamp(
    state.cohesion + applyDampenedEffect(appliedEffects.cohesion, 'cohesion') + passiveCohesion
  );

  const deltas = {
    signal: nextSignal - state.signal,
    energy: nextEnergy - state.energy,
    ecology: nextEcology - state.ecology,
    cohesion: nextCohesion - state.cohesion,
  };

  const prevEra = getEraInfo(state.signal);
  const nextEra = getEraInfo(nextSignal);
  const eraAdvancedTo = nextEra.index > prevEra.index ? nextEra : undefined;

  // 將本回合剛解決的事件標記為 seen_<id>，避免同局重複抽到
  const seenFlag = state.currentEvent ? [`seen_${state.currentEvent.id}`] : [];
  const nextFlags = Array.from(
    new Set([...state.flags, ...addedFlags, ...seenFlag])
  );

  const newlyAddedVisibleFlags = addedFlags.filter((f) => !state.flags.includes(f));

  const pendingOutcome: TurnOutcome = {
    eventId: state.currentEvent?.id,
    choiceLabel: choice.label,
    isGamble: Boolean(choice.gamble),
    gambleSuccess,
    gambleRateInfo,
    log: outcomeLog,
    deltas,
    passiveNotes,
    addedFlags: newlyAddedVisibleFlags,
    lostTechNames: lostTechNames.length > 0 ? lostTechNames : undefined,
    eraAdvancedTo,
  };

  const turnPrefix = `[紀元 ${String(state.turn).padStart(3, '0')}]`;
  const nextLogs = [`${turnPrefix} ${outcomeLog}`, ...state.logs];

  if (customEnding || nextEnergy <= 0 || nextEcology <= 0 || nextCohesion <= 0) {
    let endingTitle = customEnding?.title ?? '大過濾器降臨：文明歸零';
    let endingReason = customEnding?.reason ?? '';

    if (!customEnding) {
      if (state.phase === 'genesis') {
        endingTitle = '大過濾器降臨：智慧生命未能誕生';
        endingReason =
          '原始生物圈在演化出智慧物種之前便遭遇毀滅性打擊，這顆行星重歸無生命的死寂。';
      } else if (nextEnergy <= 0) {
        endingTitle = '熱寂與停擺：能源枯竭';
        endingReason = '全球電網徹底熄滅，工業文明在寒冬中退回前現代社會，再也無力仰望星空。';
      } else if (nextEcology <= 0) {
        endingTitle = '寂靜的春天：生態系統崩潰';
        endingReason = '失控的溫室效應與生物鏈斷裂吞噬了宜居帶，這顆星球重歸荒蕪。';
      } else {
        endingTitle = '自我毀滅：文明內戰與核冬';
        endingReason = '猜忌與恐慌撕裂了最後的理性，他們在按下發射鈕之前，先按下了毀滅鈕。';
      }
    }

    saveToGraveyard({
      planetName: state.planet.name,
      turnReached: state.turn,
      signalReached: nextSignal,
      causeOfDeath: endingTitle,
      timestamp: Date.now(),
    });
    unlockAchievements(['first_extinction']);

    return {
      ...state,
      status: 'extinct',
      signal: nextSignal,
      energy: nextEnergy,
      ecology: nextEcology,
      cohesion: nextCohesion,
      unlockedTechs: nextUnlockedTechs,
      flags: nextFlags,
      logs: [`[滅絕紀錄] ${endingReason}`, ...nextLogs],
      currentEvent: null,
      pendingOutcome,
      endingTitle,
      endingReason,
    };
  }

  if (nextSignal >= 100) {
    let endingTitle = '跨越靜默：第一道深空電磁波';
    let endingReason = `${state.planet.name} 成功跨越了大過濾器！高功率氫線脈衝已向銀河系中心發射，宇宙中終於多了一盞微弱卻堅定的燈火。`;

    if (nextFlags.includes('ai_unleashed')) {
      endingTitle = '矽基飛升：超越血肉的深空信標';
      endingReason = `${state.planet.name} 的超級 AI 接管了行星矩陣並完成星際廣播——碳基創造者或許已退居幕後，但文明的火種以純粹邏輯的形式響徹銀河。`;
    } else if (
      nextFlags.includes('dyson_swarm_shield') ||
      nextUnlockedTechs.includes('tech_energy_zeropoint_reactor')
    ) {
      endingTitle = '卡爾達肖夫奇蹟：恆星級燈塔';
      endingReason = `${state.planet.name} 駕馭了近乎無限的恆星與零點能源，向宇宙發射出足以跨越數萬光年的超強燈塔脈衝。`;
    } else if (
      nextFlags.includes('dark_forest_protocol') ||
      nextFlags.includes('decoded_alien_math')
    ) {
      endingTitle = '幽靈低語：在獵人眼皮下點亮的微光';
      endingReason = `${state.planet.name} 運用逆向破譯的加密調變技術，在避開黑暗森林獵人鎖定的同時，向友善座標送出了精準的問候。`;
    } else if (state.planet.starType === 'rogue_planet') {
      endingTitle = '暗夜火種：流浪冰原上的奇蹟';
      endingReason = `沒有母恆星的溫暖，${state.planet.name} 仍在深空永夜中點亮了第一道電磁脈衝，向宇宙證明生命不屈於宿命。`;
    }

    saveToBeacons({
      planetName: state.planet.name,
      starLabel: state.planet.starLabel,
      turnReached: state.turn,
      flags: nextFlags.filter((f) => !f.startsWith('seen_') && !f.startsWith('star_')),
      timestamp: Date.now(),
    });

    const earnedAchievements = ['first_beacon'];
    if (getBeacons().length >= 3) earnedAchievements.push('three_beacons');
    if (state.planet.starType === 'rogue_planet') earnedAchievements.push('rogue_victory');
    if (nextFlags.includes('ai_unleashed')) earnedAchievements.push('silicon_ascension');
    if (nextFlags.includes('pale_blue_dot_discovered')) earnedAchievements.push('pale_blue_dot');
    if (nextFlags.includes('dyson_swarm_shield')) earnedAchievements.push('dyson_sphere');
    if (state.rebirthCount > 0) earnedAchievements.push('phoenix_world');
    if (state.species) {
      earnedAchievements.push(`victory_${state.species.id}`);
    }
    unlockAchievements(earnedAchievements);

    const speciesVictoryIds = SPECIES_CATALOG.map((sp) => `victory_${sp.id}`);
    const currentUnlocked = getUnlockedAchievements();
    if (speciesVictoryIds.every((id) => Boolean(currentUnlocked[id]))) {
      unlockAchievements(['all_species_master']);
    }

    return {
      ...state,
      status: 'victory',
      signal: 100,
      energy: nextEnergy,
      ecology: nextEcology,
      cohesion: nextCohesion,
      unlockedTechs: nextUnlockedTechs,
      flags: nextFlags,
      logs: [`[歷史時刻] ${endingReason}`, ...nextLogs],
      currentEvent: null,
      pendingOutcome,
      endingTitle,
      endingReason,
    };
  }

  // 局內事件成就檢查（黯淡藍點／戴森球／光粒獵人存活）
  const midRunAchievements: string[] = [];
  if (nextFlags.includes('pale_blue_dot_discovered')) {
    midRunAchievements.push('pale_blue_dot');
  }
  if (nextFlags.includes('dyson_swarm_shield')) {
    midRunAchievements.push('dyson_sphere');
  }
  if (state.currentEvent?.id === 'evt_dark_forest_hunter_29') {
    midRunAchievements.push('hunter_survivor');
  }
  unlockAchievements(midRunAchievements);

  const isGenesisComplete =
    state.phase === 'genesis' && state.genesisStep >= GENESIS_TOTAL_STEPS;
  const nextPhase = isGenesisComplete ? 'species_select' : state.phase;
  const nextGenesisStep =
    state.phase === 'genesis' && !isGenesisComplete
      ? state.genesisStep + 1
      : state.genesisStep;

  const nextSapienceScore = state.sapienceScore + sapienceDelta;
  const sapienceReady = nextSapienceScore >= SAPIENCE_THRESHOLD;

  const nextTurnState: GameState = {
    ...state,
    phase: nextPhase,
    genesisStep: nextGenesisStep,
    sapienceScore: nextSapienceScore,
    turn: state.turn + 1,
    signal: nextSignal,
    energy: nextEnergy,
    ecology: nextEcology,
    cohesion: nextCohesion,
    researchPoints:
      state.phase === 'civilization'
        ? state.researchPoints + (state.turn % 2 === 0 ? 1 : 0) + (eraAdvancedTo ? 1 : 0)
        : state.researchPoints,
    unlockedTechs: nextUnlockedTechs,
    flags: nextFlags,
    logs: isGenesisComplete
      ? [
          sapienceReady
            ? '[演化臨界] 多細胞生命成功跨越神經奇點，請選擇將主導這顆星球的智慧物種！'
            : '[演化分歧] 本輪生物趨近於非智慧野生動物，未能點燃智慧火種，需重新演化新生命分支。',
          ...nextLogs,
        ]
      : nextLogs,
    currentEvent: null,
    pendingOutcome,
  };

  return {
    ...nextTurnState,
    currentEvent: drawNextEvent(nextTurnState),
  };
}

export function acknowledgeOutcome(state: GameState): GameState {
  if (!state.pendingOutcome) return state;
  return {
    ...state,
    pendingOutcome: null,
  };
}

export function rescanEvent(state: GameState): GameState {
  if (
    state.status !== 'playing' ||
    state.phase !== 'civilization' ||
    state.pendingOutcome ||
    state.rescanCharges <= 0
  ) {
    return state;
  }

  const excludedId = state.currentEvent?.id;
  const tempFlags = excludedId
    ? Array.from(new Set([...state.flags, `seen_${excludedId}`]))
    : state.flags;

  const replacement = drawNextEvent({ ...state, flags: tempFlags });
  if (!replacement) {
    return state;
  }

  return {
    ...state,
    rescanCharges: state.rescanCharges - 1,
    currentEvent: replacement,
    logs: [
      `[戰術指令] 深空陣列重新校準扇區，改為觀測「${replacement.title}」。`,
      ...state.logs,
    ],
  };
}

export function emergencyStabilize(state: GameState): GameState {
  if (
    state.status !== 'playing' ||
    state.pendingOutcome ||
    state.stabilizeCharges <= 0 ||
    state.energy <= 12
  ) {
    return state;
  }

  const nextEnergy = clamp(state.energy - 12);
  const nextCohesion = clamp(state.cohesion + 12);
  const nextEcology = clamp(state.ecology + 8);

  return {
    ...state,
    energy: nextEnergy,
    cohesion: nextCohesion,
    ecology: nextEcology,
    stabilizeCharges: state.stabilizeCharges - 1,
    logs: [
      `[戰術指令] 啟動緊急資源配給（能源 -12%，凝聚 +12%，生態 +8%）。`,
      ...state.logs,
    ],
  };
}

export function salvageBlackBox(state: GameState): GameState {
  if (state.status !== 'playing' || state.pendingOutcome || !state.salvageAvailable) {
    return state;
  }

  const salvagePool = [
    'fusion_online',
    'planetary_defense_grid',
    'gene_editing_unlocked',
    'quantum_computing',
    'decoded_alien_math',
  ];

  const beacons = getBeacons();
  const beaconFlags = beacons.flatMap((b) => b.flags);
  const preferredPool = salvagePool.filter(
    (flag) => beaconFlags.includes(flag) && !state.flags.includes(flag)
  );
  const fallbackPool = salvagePool.filter((flag) => !state.flags.includes(flag));

  const candidates = preferredPool.length > 0 ? preferredPool : fallbackPool;
  const chosenFlag =
    candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : 'salvaged_blackbox';

  const nextSignal = clamp(state.signal + 6);
  const nextCohesion = clamp(state.cohesion + 5);
  const tagLabel = TAG_CATALOG[chosenFlag]?.label ?? chosenFlag;

  return {
    ...state,
    signal: nextSignal,
    cohesion: nextCohesion,
    salvageAvailable: false,
    flags: Array.from(new Set([...state.flags, chosenFlag, 'salvaged_blackbox'])),
    logs: [
      `[深空打撈] 成功解析前代文明黑盒子殘骸，繼承技術「${tagLabel}」（訊號 +6%，凝聚 +5%）。`,
      ...state.logs,
    ],
  };
}