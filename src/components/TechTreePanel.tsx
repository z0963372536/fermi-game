import React, { useState } from 'react';
import {
  TECH_BRANCH_META,
  TECH_TIER_LABELS,
  TECH_TREE,
} from '../data/techTree';
import { canUnlockTech, getTechBlockReason } from '../engine/gameEngine';
import type { GameState, TechBranch, TechIconId, TechNode } from '../types/game';

interface TechTreePanelProps {
  gameState: GameState;
  onUnlockTech: (techId: string) => void;
}

export const TechTreePanel: React.FC<TechTreePanelProps> = ({
  gameState,
  onUnlockTech,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<TechNode | null>(null);

  const branches: TechBranch[] = ['energy', 'ecology', 'cohesion'];

  const activeDetailNode = hoveredNode;
  const activeBlockReason = activeDetailNode
    ? getTechBlockReason(gameState, activeDetailNode.id)
    : null;

  return (
    <section style={styles.container}>
      <div style={styles.headerRow}>
        <div style={styles.titleGroup}>
          <span style={styles.sectionTitle}>
            TECH TREE // 文明科技樹 ({gameState.unlockedTechs.length}/
            {TECH_TREE.length})
          </span>
          <span style={styles.rpBadge}>
            🧪 可用研發點數：{gameState.researchPoints} RP
          </span>
        </div>
        <button
          onClick={() => setExpanded((prev) => !prev)}
          style={styles.collapseBtn}
        >
          {expanded ? '收合 ▲' : '展開 ▼'}
        </button>
      </div>

      {expanded && (
        <>
          <div style={styles.treeBoard}>
            {branches.map((branch) => {
              const meta = TECH_BRANCH_META[branch];
              const nodes = TECH_TREE.filter((t) => t.branch === branch);
              const t1 = nodes.find((n) => n.tier === 1)!;
              const t2 = nodes.find((n) => n.tier === 2)!;
              const t3Left = nodes.find((n) => n.tier === 3 && n.slot === 'left')!;
              const t3Right = nodes.find((n) => n.tier === 3 && n.slot === 'right')!;
              const t4Right = nodes.find((n) => n.tier === 4)!;

              const isUnlocked = (id: string) =>
                gameState.unlockedTechs.includes(id);

              return (
                <div key={branch} style={styles.branchColumn}>
                  <div style={{ ...styles.branchHeader, color: meta.color }}>
                    {meta.icon} {meta.label}
                  </div>

                  {/* Tier 1 */}
                  <div style={styles.tierRowCenter}>
                    <span style={styles.tierMiniTag}>I</span>
                    <TechTile
                      node={t1}
                      accentColor={meta.color}
                      accentBg={meta.bg}
                      unlocked={isUnlocked(t1.id)}
                      unlockable={canUnlockTech(gameState, t1.id)}
                      prereqMet={!t1.requires || isUnlocked(t1.requires)}
                      onUnlock={() => onUnlockTech(t1.id)}
                      onHover={setHoveredNode}
                    />
                  </div>

                  {/* Connector T1 -> T2 */}
                  <svg width="100%" height="18" viewBox="0 0 200 18" preserveAspectRatio="none">
                    <line
                      x1="100"
                      y1="0"
                      x2="100"
                      y2="18"
                      stroke={isUnlocked(t1.id) ? meta.color : '#334155'}
                      strokeWidth="2"
                      strokeDasharray={isUnlocked(t1.id) ? undefined : '3 3'}
                    />
                  </svg>

                  {/* Tier 2 */}
                  <div style={styles.tierRowCenter}>
                    <span style={styles.tierMiniTag}>II</span>
                    <TechTile
                      node={t2}
                      accentColor={meta.color}
                      accentBg={meta.bg}
                      unlocked={isUnlocked(t2.id)}
                      unlockable={canUnlockTech(gameState, t2.id)}
                      prereqMet={!t2.requires || isUnlocked(t2.requires)}
                      onUnlock={() => onUnlockTech(t2.id)}
                      onHover={setHoveredNode}
                    />
                  </div>

                  {/* Fork Connector T2 -> T3 Left & T3 Right */}
                  <svg width="100%" height="22" viewBox="0 0 200 22" preserveAspectRatio="none">
                    <path
                      d="M 100 0 L 100 10 L 50 10 L 50 22"
                      fill="none"
                      stroke={isUnlocked(t2.id) ? meta.color : '#334155'}
                      strokeWidth="2"
                      strokeDasharray={isUnlocked(t2.id) ? undefined : '3 3'}
                    />
                    <path
                      d="M 100 0 L 100 10 L 150 10 L 150 22"
                      fill="none"
                      stroke={isUnlocked(t2.id) ? meta.color : '#334155'}
                      strokeWidth="2"
                      strokeDasharray={isUnlocked(t2.id) ? undefined : '3 3'}
                    />
                  </svg>

                  {/* Tier 3 (Left & Right) */}
                  <div style={styles.tierRowSplit}>
                    <span style={styles.tierMiniTag}>III</span>
                    <div style={styles.splitSlot}>
                      <TechTile
                        node={t3Left}
                        accentColor={meta.color}
                        accentBg={meta.bg}
                        unlocked={isUnlocked(t3Left.id)}
                        unlockable={canUnlockTech(gameState, t3Left.id)}
                        prereqMet={!t3Left.requires || isUnlocked(t3Left.requires)}
                        onUnlock={() => onUnlockTech(t3Left.id)}
                        onHover={setHoveredNode}
                      />
                    </div>
                    <div style={styles.splitSlot}>
                      <TechTile
                        node={t3Right}
                        accentColor={meta.color}
                        accentBg={meta.bg}
                        unlocked={isUnlocked(t3Right.id)}
                        unlockable={canUnlockTech(gameState, t3Right.id)}
                        prereqMet={!t3Right.requires || isUnlocked(t3Right.requires)}
                        onUnlock={() => onUnlockTech(t3Right.id)}
                        onHover={setHoveredNode}
                      />
                    </div>
                  </div>

                  {/* Connector T3 Right -> T4 Right */}
                  <svg width="100%" height="18" viewBox="0 0 200 18" preserveAspectRatio="none">
                    <line
                      x1="150"
                      y1="0"
                      x2="150"
                      y2="18"
                      stroke={isUnlocked(t3Right.id) ? meta.color : '#334155'}
                      strokeWidth="2"
                      strokeDasharray={isUnlocked(t3Right.id) ? undefined : '3 3'}
                    />
                  </svg>

                  {/* Tier 4 (Right) */}
                  <div style={styles.tierRowSplit}>
                    <span style={styles.tierMiniTag}>IV</span>
                    <div style={styles.splitSlot} />
                    <div style={styles.splitSlot}>
                      <TechTile
                        node={t4Right}
                        accentColor={meta.color}
                        accentBg={meta.bg}
                        unlocked={isUnlocked(t4Right.id)}
                        unlockable={canUnlockTech(gameState, t4Right.id)}
                        prereqMet={!t4Right.requires || isUnlocked(t4Right.requires)}
                        onUnlock={() => onUnlockTech(t4Right.id)}
                        onHover={setHoveredNode}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 世紀帝國風格：底部懸停科技詳情欄 */}
          <div style={styles.inspectorBar}>
            {activeDetailNode ? (
              <>
                <div style={styles.inspectorTitleRow}>
                  <strong style={{ color: TECH_BRANCH_META[activeDetailNode.branch].color }}>
                    [{TECH_TIER_LABELS[activeDetailNode.tier]}] {activeDetailNode.name}
                  </strong>
                  <span style={styles.inspectorCost}>
                    {gameState.unlockedTechs.includes(activeDetailNode.id)
                      ? '✓ 已完成研發'
                      : `花費：${activeDetailNode.cost} RP${
                          activeBlockReason ? ` ｜ ⚠️ ${activeBlockReason}` : ' ｜ ✓ 可立即研發'
                        }`}
                  </span>
                </div>
                <div style={styles.inspectorDesc}>{activeDetailNode.description}</div>
              </>
            ) : (
              <div style={styles.inspectorHint}>
                將滑鼠移至任一科技圖示上查看前置需求與詳細加成；點擊高亮節點即可消耗 RP 進行研發。
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
};

interface TechTileProps {
  node: TechNode;
  accentColor: string;
  accentBg: string;
  unlocked: boolean;
  unlockable: boolean;
  prereqMet: boolean;
  onUnlock: () => void;
  onHover: (node: TechNode | null) => void;
}

const TechTile: React.FC<TechTileProps> = ({
  node,
  accentColor,
  accentBg,
  unlocked,
  unlockable,
  prereqMet,
  onUnlock,
  onHover,
}) => {
  const borderColor = unlocked
    ? accentColor
    : unlockable
      ? '#38bdf8'
      : prereqMet
        ? '#475569'
        : '#1e293b';

  return (
    <button
      onClick={onUnlock}
      disabled={!unlockable}
      onMouseEnter={() => onHover(node)}
      onMouseLeave={() => onHover(null)}
      style={{
        ...styles.tileBtn,
        borderColor,
        backgroundColor: unlocked ? accentBg : '#020617',
        opacity: unlocked || prereqMet ? 1 : 0.45,
        cursor: unlockable ? 'pointer' : 'default',
        boxShadow: unlockable ? '0 0 10px rgba(56, 189, 248, 0.25)' : 'none',
      }}
    >
      <div
        style={{
          ...styles.iconFrame,
          borderColor: unlocked ? accentColor : '#334155',
          backgroundColor: unlocked ? 'rgba(15, 23, 42, 0.9)' : '#0f172a',
        }}
      >
        <TechSvgIcon
          icon={node.icon}
          color={unlocked ? accentColor : unlockable ? '#38bdf8' : '#94a3b8'}
        />
        <span
          style={{
            ...styles.costCorner,
            backgroundColor: unlocked
              ? accentColor
              : unlockable
                ? '#38bdf8'
                : '#1e293b',
            color: unlocked || unlockable ? '#020617' : '#94a3b8',
          }}
        >
          {unlocked ? '✓' : prereqMet ? `${node.cost}` : '🔒'}
        </span>
      </div>
      <div
        style={{
          ...styles.tileName,
          color: unlocked ? accentColor : unlockable ? '#f8fafc' : '#94a3b8',
        }}
      >
        {node.name}
      </div>
    </button>
  );
};

function TechSvgIcon({ icon, color }: { icon: TechIconId; color: string }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (icon) {
    case 'grid_base':
      return (
        <svg {...common}>
          <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
        </svg>
      );
    case 'superconductor':
      return (
        <svg {...common}>
          <circle cx="8" cy="12" r="4" />
          <circle cx="16" cy="12" r="4" />
          <path d="M4 12h2M18 12h2" />
        </svg>
      );
    case 'solar_array':
      return (
        <svg {...common}>
          <rect x="3" y="6" width="18" height="10" rx="1" />
          <path d="M9 6v10M15 6v10M3 11h18M12 16v4M8 20h8" />
        </svg>
      );
    case 'zeropoint_theory':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="2" fill={color} />
          <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(30 12 12)" />
          <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-30 12 12)" />
        </svg>
      );
    case 'zeropoint_reactor':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" fill={color} />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        </svg>
      );
    case 'eco_monitor':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M8 13l2.5-3 2.5 2 3-4" />
        </svg>
      );
    case 'carbon_capture':
      return (
        <svg {...common}>
          <path d="M6 16a4 4 0 0 1 0-8 5 5 0 0 1 9.7-1.5A4 4 0 0 1 18 16H6z" />
          <path d="M9 19v2M12 18v3M15 19v2" />
        </svg>
      );
    case 'gene_seeds':
      return (
        <svg {...common}>
          <path d="M7 4c4 4 6 12 10 16M17 4c-4 4-6 12-10 16M8 9h8M8 15h8" />
        </svg>
      );
    case 'gaia_theory':
      return (
        <svg {...common}>
          <path d="M12 21c4-4 6-8 6-12a6 6 0 0 0-12 0c0 4 2 8 6 12z" />
          <path d="M12 9v8M12 13l3-2" />
        </svg>
      );
    case 'gaia_matrix':
      return (
        <svg {...common}>
          <polygon points="12,3 20,8 20,16 12,21 4,16 4,8" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'info_law':
      return (
        <svg {...common}>
          <rect x="5" y="4" width="14" height="16" rx="2" />
          <path d="M9 9h6M9 13h6M9 17h4" />
        </svg>
      );
    case 'consensus':
      return (
        <svg {...common}>
          <circle cx="12" cy="6" r="2.5" />
          <circle cx="6" cy="17" r="2.5" />
          <circle cx="18" cy="17" r="2.5" />
          <path d="M10.5 8L7.2 14.8M13.5 8l3.3 6.8M8.5 17h7" />
        </svg>
      );
    case 'cosmic_ethics':
      return (
        <svg {...common}>
          <path d="M5 17a7 7 0 0 1 10-10l-10 10z" />
          <path d="M10 12l5 5M16 5a5 5 0 0 1 3 3M18 3a8 8 0 0 1 3 3" />
        </svg>
      );
    case 'neural_theory':
      return (
        <svg {...common}>
          <path d="M4 12h3l2-5 3 10 2-7 2 2h4" />
        </svg>
      );
    case 'sync_network':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" fill={color} />
          <circle cx="5" cy="6" r="2" />
          <circle cx="19" cy="6" r="2" />
          <circle cx="5" cy="18" r="2" />
          <circle cx="19" cy="18" r="2" />
          <path d="M7 7.5L10 10M17 7.5L14 10M7 16.5L10 14M17 16.5L14 14" />
        </svg>
      );
  }
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    backgroundColor: '#0f172a',
    border: '1px solid #1e293b',
    borderRadius: '10px',
    padding: '14px 16px',
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
  },
  titleGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
  },
  sectionTitle: {
    fontSize: '12px',
    color: '#94a3b8',
    letterSpacing: '0.08em',
  },
  rpBadge: {
    fontSize: '12px',
    color: '#38bdf8',
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    border: '1px solid rgba(56, 189, 248, 0.35)',
    borderRadius: '999px',
    padding: '2px 10px',
  },
  collapseBtn: {
    background: 'none',
    border: '1px solid #334155',
    color: '#94a3b8',
    borderRadius: '6px',
    padding: '3px 9px',
    fontSize: '11px',
    cursor: 'pointer',
  },
  treeBoard: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 245px), 1fr))',
    gap: '12px',
    marginTop: '12px',
  },
  branchColumn: {
    backgroundColor: '#020617',
    border: '1px solid #1e293b',
    borderRadius: '8px',
    padding: '12px 10px',
    display: 'flex',
    flexDirection: 'column',
  },
  branchHeader: {
    fontSize: '13px',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: '10px',
  },
  tierRowCenter: {
    position: 'relative',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tierRowSplit: {
    position: 'relative',
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '8px',
    alignItems: 'stretch',
  },
  splitSlot: {
    display: 'flex',
    justifyContent: 'center',
  },
  tierMiniTag: {
    position: 'absolute',
    left: '2px',
    top: '2px',
    fontSize: '9px',
    color: '#475569',
    pointerEvents: 'none',
  },
  tileBtn: {
    width: '104px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '5px',
    padding: '7px 5px',
    borderRadius: '7px',
    border: '1px solid #1e293b',
    transition: 'all 0.15s ease',
  },
  iconFrame: {
    position: 'relative',
    width: '36px',
    height: '36px',
    borderRadius: '6px',
    border: '1px solid #334155',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  costCorner: {
    position: 'absolute',
    right: '-5px',
    bottom: '-5px',
    fontSize: '9px',
    fontWeight: 'bold',
    padding: '1px 4px',
    borderRadius: '4px',
    lineHeight: 1.2,
  },
  tileName: {
    fontSize: '11px',
    lineHeight: 1.25,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  inspectorBar: {
    marginTop: '12px',
    backgroundColor: '#020617',
    border: '1px solid #1e293b',
    borderRadius: '8px',
    padding: '10px 12px',
    minHeight: '42px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  inspectorTitleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px',
    fontSize: '12px',
    marginBottom: '4px',
  },
  inspectorCost: {
    fontSize: '11px',
    color: '#94a3b8',
  },
  inspectorDesc: {
    fontSize: '12px',
    color: '#cbd5e1',
  },
  inspectorHint: {
    fontSize: '12px',
    color: '#64748b',
  },
};
