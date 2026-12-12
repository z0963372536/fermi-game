import techsConfig from './techs.json';
import type { TechBranch, TechNode } from '../types/game';

export const TECH_BRANCH_META = techsConfig.branchMeta as Record<
  TechBranch,
  { label: string; icon: string; color: string; bg: string }
>;

export const TECH_TIER_LABELS = techsConfig.tierLabels as Record<
  1 | 2 | 3 | 4,
  string
>;

export const TECH_TREE = techsConfig.nodes as TechNode[];
