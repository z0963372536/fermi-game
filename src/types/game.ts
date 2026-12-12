export type GameStatus = 'playing' | 'victory' | 'extinct';

export type GamePhase = 'genesis' | 'species_select' | 'civilization';

export type SpeciesId =
  | 'mammal'
  | 'avian'
  | 'reptile'
  | 'cephalopod'
  | 'insect'
  | 'silicon';

export interface SpeciesProfile {
  id: SpeciesId;
  icon: string;
  name: string;
  taxonomy?: string;
  tagline: string;
  traitDescription: string;
  statBonuses: ResourceEffects;
  requiredFlags?: string[];
  flag: string;
}

export type StarType =
  | 'sun_like'
  | 'red_dwarf'
  | 'orange_dwarf'
  | 'blue_giant'
  | 'binary_star'
  | 'rogue_planet';

export type PlanetType =
  | 'terran'
  | 'oceanic'
  | 'arid'
  | 'frozen'
  | 'volcanic'
  | 'jungle';

export type TechBranch = 'energy' | 'ecology' | 'cohesion';

export type TechIconId =
  | 'grid_base'
  | 'superconductor'
  | 'solar_array'
  | 'zeropoint_theory'
  | 'zeropoint_reactor'
  | 'eco_monitor'
  | 'carbon_capture'
  | 'gene_seeds'
  | 'gaia_theory'
  | 'gaia_matrix'
  | 'info_law'
  | 'consensus'
  | 'cosmic_ethics'
  | 'neural_theory'
  | 'sync_network';

export interface TechNode {
  id: string;
  branch: TechBranch;
  tier: 1 | 2 | 3 | 4;
  slot: 'center' | 'left' | 'right';
  icon: TechIconId;
  name: string;
  description: string;
  cost: number;
  requires?: string;
  passiveEffects?: ResourceEffects;
  lossDampening?: Partial<Record<TechBranch, number>>;
  gambleModifier?: {
    stages?: string[];
    delta: number;
    note: string;
  };
}

export interface ResourceEffects {
  signal?: number;
  energy?: number;
  ecology?: number;
  cohesion?: number;
}

export interface GambleOutcome {
  effects: ResourceEffects;
  sapience_delta?: number;
  add_flags?: string[];
  lose_tech_count?: number;
  custom_ending?: {
    title: string;
    reason: string;
  };
  log: string;
}

export interface EventChoice {
  label: string;
  hint: string;
  required_techs?: string[];
  effects?: ResourceEffects;
  sapience_delta?: number;
  add_flags?: string[];
  lose_tech_count?: number;
  custom_ending?: {
    title: string;
    reason: string;
  };
  log?: string;
  gamble?: {
    success_rate: number; // 0.0 ~ 1.0
    on_success: GambleOutcome;
    on_failure: GambleOutcome;
  };
}

export interface EventConditions {
  phase?: GamePhase;
  min_turn?: number;
  max_turn?: number;
  min_signal?: number;
  required_flags?: string[];
  forbidden_flags?: string[];
}

export interface GameEvent {
  id: string;
  stage: 'astronomical' | 'biological' | 'technological' | 'cosmic_echo' | string;
  title: string;
  description: string;
  illustration?: string;
  weight: number;
  conditions?: EventConditions;
  choices: EventChoice[];
}

export interface PlanetProfile {
  name: string;
  starType: StarType;
  starLabel: string;
  planetType: PlanetType;
  planetTypeLabel: string;
  galaxySector: string;
  onVoyagerPath: boolean;
  traitDescription: string;
  // 新增程序化天體物理特徵
  hasMoon: boolean;
  hasRing: boolean;
  radiusEarth: number; // 例如 0.92 ~ 1.22 (地球半徑倍率)
}

export interface GraveyardRecord {
  planetName: string;
  turnReached: number;
  signalReached: number;
  causeOfDeath: string;
  timestamp: number;
}

export interface BeaconRecord {
  planetName: string;
  starLabel: string;
  turnReached: number;
  flags: string[];
  timestamp: number;
}

export interface AchievementDef {
  id: string;
  icon: string;
  title: string;
  description: string;
  hint?: string;
}

export interface EraInfo {
  index: number;
  code: string;
  label: string;
  subtitle: string;
}

export interface StatDeltas {
  signal: number;
  energy: number;
  ecology: number;
  cohesion: number;
}

export interface TurnOutcome {
  eventId?: string;
  choiceLabel: string;
  isGamble: boolean;
  gambleSuccess?: boolean;
  gambleRateInfo?: {
    baseRate: number;
    finalRate: number;
    modifiers: string[];
  };
  log: string;
  deltas: StatDeltas;
  passiveNotes: string[];
  addedFlags: string[];
  lostTechNames?: string[];
  eraAdvancedTo?: EraInfo;
}

export interface GameState {
  status: GameStatus;
  phase: GamePhase;
  genesisStep: number;
  sapienceScore: number;
  evolutionLoopCount: number;
  rebirthCount: number;
  species?: SpeciesProfile;
  turn: number;
  planet: PlanetProfile;
  // 4 大核心數值
  signal: number;   // 0 ~ 100 (>= 100 勝利)
  energy: number;   // 0 ~ 100 (<= 0 滅絕)
  ecology: number;  // 0 ~ 100 (<= 0 滅絕)
  cohesion: number; // 0 ~ 100 (<= 0 滅絕)
  // 科技樹與研發點數
  researchPoints: number;
  unlockedTechs: string[];
  // 主動戰術指令次數與跨局打撈
  rescanCharges: number;
  stabilizeCharges: number;
  salvageAvailable: boolean;
  // 狀態標籤與歷史紀錄
  flags: string[];
  logs: string[];
  currentEvent: GameEvent | null;
  pendingOutcome: TurnOutcome | null;
  endingTitle?: string;
  endingReason?: string;
}