import React from 'react';
import { GENESIS_TOTAL_STEPS } from '../engine/gameEngine';
import type { GameState, StatDeltas } from '../types/game';

type PreviewHint = 'certain' | 'gamble' | null;

interface TelemetryStatsProps {
  gameState: GameState;
  previews: Record<keyof StatDeltas, PreviewHint>;
}

export const TelemetryStats: React.FC<TelemetryStatsProps> = ({
  gameState,
  previews,
}) => {
  const deltas = gameState.pendingOutcome?.deltas;
  const isGenesis = gameState.phase === 'genesis';
  const isSpeciesSelect = gameState.phase === 'species_select';
  const isPreCiv = isGenesis || isSpeciesSelect;

  const primaryValue = isGenesis
    ? Math.round(((gameState.genesisStep - 1) / GENESIS_TOTAL_STEPS) * 100)
    : isSpeciesSelect
      ? 100
      : gameState.signal;

  return (
    <section style={styles.grid}>
      {/* 1. 演化進度 / 智慧覺醒 / 訊號發射進度 */}
      <RadialGaugeCard
        icon={isPreCiv ? '🧬' : '📡'}
        title={
          isGenesis
            ? '生命演化進度'
            : isSpeciesSelect
              ? '智慧覺醒進度'
              : '訊號發射進度'
        }
        subtitle={
          isGenesis
            ? `第 ${gameState.genesisStep}/${GENESIS_TOTAL_STEPS} 階段 · 跨越生命過濾器`
            : isSpeciesSelect
              ? '神經系統成熟 · 請選擇主導物種'
              : '目標 100% 跨越靜默'
        }
        value={primaryValue}
        color={isPreCiv ? '#4ade80' : '#38bdf8'}
        delta={isPreCiv ? undefined : deltas?.signal}
        previewHint={previews.signal}
        statusLabel={
          isGenesis
            ? gameState.genesisStep <= 2
              ? '原始細胞孕育'
              : gameState.genesisStep <= 4
                ? '多細胞分化期'
                : '神經系統臨界'
            : isSpeciesSelect
              ? '等待物種分化'
              : gameState.signal >= 85
                ? '終局發射臨界'
                : gameState.signal >= 60
                  ? '高功率廣播中'
                  : '陣列累積中'
        }
        isDanger={false}
        isPrimaryTarget
      />

      {/* 2. 地熱化學能 / 行星能源儲備 */}
      <SegmentedPowerCard
        title={isPreCiv ? '地熱與化學能' : '行星能源儲備'}
        lowThresholdLabel={isPreCiv ? '能量不足危機' : '門檻 <30% 鎖定生態'}
        stableLabel={isPreCiv ? '原始能量充沛' : '電網供電充沛'}
        value={gameState.energy}
        delta={deltas?.energy}
        previewHint={previews.energy}
        isPreCiv={isPreCiv}
      />

      {/* 3. 原始生物圈環境 / 生態氣候穩定 */}
      <RadialGaugeCard
        icon={isPreCiv ? '🌊' : '🌿'}
        title={isPreCiv ? '原始生物圈環境' : '生態氣候穩定'}
        subtitle={isPreCiv ? '決定早期生命能否延續' : '門檻 <30% 鎖定凝聚高階'}
        value={gameState.ecology}
        color={gameState.ecology <= 20 ? '#ef4444' : gameState.ecology < 30 ? '#f59e0b' : '#4ade80'}
        delta={deltas?.ecology}
        previewHint={previews.ecology}
        statusLabel={
          gameState.ecology <= 20
            ? '生物圈滅絕危機'
            : gameState.ecology < 30
              ? '環境脆弱警戒'
              : isPreCiv
                ? '原始海洋穩定'
                : '生物圈穩定'
        }
        isDanger={gameState.ecology <= 20}
        thresholdPercent={isPreCiv ? undefined : 30}
      />

      {/* 4. 基因與族群韌性 / 神經網路潛力 / 文明社會凝聚 */}
      <RadialGaugeCard
        icon={isGenesis ? '🦠' : isSpeciesSelect ? '🧠' : '🤝'}
        title={
          isGenesis
            ? '基因與族群韌性'
            : isSpeciesSelect
              ? '神經網路潛力'
              : '文明社會凝聚'
        }
        subtitle={
          isGenesis
            ? '影響物種分化與抗災韌性'
            : isSpeciesSelect
              ? '將繼承為初期社會凝聚力'
              : '門檻 <35% 鎖定能源基建'
        }
        value={gameState.cohesion}
        color={gameState.cohesion <= 20 ? '#ef4444' : gameState.cohesion < 35 && !isPreCiv ? '#f59e0b' : '#c084fc'}
        delta={deltas?.cohesion}
        previewHint={previews.cohesion}
        statusLabel={
          gameState.cohesion <= 20
            ? isPreCiv
              ? '基因鏈崩潰邊緣'
              : '內戰爆發邊緣'
            : !isPreCiv && gameState.cohesion < 35
              ? '能源基建受限'
              : isPreCiv
                ? '演化韌性穩固'
                : '社會共識穩固'
        }
        isDanger={gameState.cohesion <= 20}
        thresholdPercent={isPreCiv ? undefined : 35}
      />
    </section>
  );
};

interface RadialGaugeCardProps {
  icon: string;
  title: string;
  subtitle: string;
  value: number;
  color: string;
  delta?: number;
  previewHint: PreviewHint;
  statusLabel: string;
  isDanger: boolean;
  isPrimaryTarget?: boolean;
  thresholdPercent?: number;
}

const RadialGaugeCard: React.FC<RadialGaugeCardProps> = ({
  icon,
  title,
  subtitle,
  value,
  color,
  delta,
  previewHint,
  statusLabel,
  isDanger,
  isPrimaryTarget,
  thresholdPercent,
}) => {
  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - value / 100);

  // 門檻刻度線角度
  const thresholdAngle =
    thresholdPercent !== undefined ? (thresholdPercent / 100) * 360 - 90 : null;

  return (
    <div
      style={{
        ...styles.card,
        borderColor: previewHint
          ? color
          : isDanger
            ? 'rgba(239, 68, 68, 0.65)'
            : isPrimaryTarget
              ? 'rgba(56, 189, 248, 0.35)'
              : '#1e293b',
        boxShadow: previewHint
          ? `0 0 14px ${color}33`
          : isDanger
            ? '0 0 12px rgba(239, 68, 68, 0.2)'
            : 'none',
      }}
    >
      <div style={styles.cardTopRow}>
        <span style={styles.cardTitle}>
          {icon} {title}
        </span>
        <span
          style={{
            ...styles.previewPill,
            visibility: previewHint ? 'visible' : 'hidden',
            color: previewHint === 'gamble' ? '#f59e0b' : color,
            borderColor: previewHint === 'gamble' ? '#f59e0b' : color,
          }}
        >
          {previewHint === 'gamble' ? '? 檢定' : '● 連動'}
        </span>
      </div>

      <div style={styles.radialBody}>
        <svg width="66" height="66" viewBox="0 0 66 66" style={{ flexShrink: 0 }}>
          {/* 底環 */}
          <circle
            cx="33"
            cy="33"
            r={radius}
            fill="none"
            stroke="#1e293b"
            strokeWidth="6"
          />
          {/* 門檻刻度標記 */}
          {thresholdAngle !== null && (
            <line
              x1={33 + Math.cos((thresholdAngle * Math.PI) / 180) * 20}
              y1={33 + Math.sin((thresholdAngle * Math.PI) / 180) * 20}
              x2={33 + Math.cos((thresholdAngle * Math.PI) / 180) * 30}
              y2={33 + Math.sin((thresholdAngle * Math.PI) / 180) * 30}
              stroke="#f59e0b"
              strokeWidth="1.8"
            />
          )}
          {/* 進度環 */}
          <circle
            cx="33"
            cy="33"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 33 33)"
            style={{ transition: 'stroke-dashoffset 0.35s ease' }}
          />
          <text
            x="33"
            y="37"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="13"
            fontWeight="bold"
            fontFamily="ui-monospace, monospace"
          >
            {value}%
          </text>
        </svg>

        <div style={styles.metaCol}>
          <div style={{ ...styles.statusBadge, color }}>{statusLabel}</div>
          {delta !== undefined && delta !== 0 && (
            <div
              style={{
                fontSize: '12px',
                fontWeight: 'bold',
                color: delta > 0 ? '#4ade80' : '#f87171',
              }}
            >
              本回合 {delta > 0 ? `+${delta}%` : `${delta}%`}
            </div>
          )}
          <div style={styles.subText}>{subtitle}</div>
        </div>
      </div>
    </div>
  );
};

const SegmentedPowerCard: React.FC<{
  title: string;
  lowThresholdLabel: string;
  stableLabel: string;
  value: number;
  delta?: number;
  previewHint: PreviewHint;
  isPreCiv?: boolean;
}> = ({ title, lowThresholdLabel, stableLabel, value, delta, previewHint, isPreCiv }) => {
  const color = value <= 20 ? '#ef4444' : !isPreCiv && value < 30 ? '#f59e0b' : '#facc15';
  const filledCells = Math.ceil(value / 10);

  return (
    <div
      style={{
        ...styles.card,
        borderColor: previewHint
          ? color
          : value <= 20
            ? 'rgba(239, 68, 68, 0.65)'
            : '#1e293b',
        boxShadow: previewHint ? `0 0 14px ${color}33` : 'none',
      }}
    >
      <div style={styles.cardTopRow}>
        <span style={styles.cardTitle}>⚡ {title}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <span
            style={{
              ...styles.previewPill,
              visibility: previewHint ? 'visible' : 'hidden',
              color: previewHint === 'gamble' ? '#f59e0b' : color,
              borderColor: previewHint === 'gamble' ? '#f59e0b' : color,
            }}
          >
            {previewHint === 'gamble' ? '? 檢定' : '● 連動'}
          </span>
          <strong style={{ color, fontSize: '15px', minWidth: '38px', textAlign: 'right' }}>
            {value}%
          </strong>
        </div>
      </div>

      {/* 10 格能量電池矩陣 */}
      <div style={styles.cellsRow}>
        {Array.from({ length: 10 }, (_, idx) => {
          const active = idx < filledCells;
          const isLowThreshold = idx < 3;
          return (
            <div
              key={idx}
              style={{
                ...styles.powerCell,
                backgroundColor: active
                  ? isLowThreshold && value < 30
                    ? '#f59e0b'
                    : color
                  : '#0f172a',
                borderColor: active ? color : isLowThreshold ? '#475569' : '#1e293b',
                boxShadow: active ? `0 0 6px ${color}55` : 'none',
              }}
            />
          );
        })}
      </div>

      <div style={styles.powerFooter}>
        <span style={{ ...styles.statusBadge, color }}>
          {value <= 20
            ? '能量枯竭警戒'
            : !isPreCiv && value < 30
              ? '生態高階鎖定'
              : stableLabel}
        </span>
        {delta !== undefined && delta !== 0 ? (
          <span
            style={{
              fontSize: '12px',
              fontWeight: 'bold',
              color: delta > 0 ? '#4ade80' : '#f87171',
            }}
          >
            {delta > 0 ? `+${delta}%` : `${delta}%`}
          </span>
        ) : (
          <span style={styles.subText}>{lowThresholdLabel}</span>
        )}
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '10px',
  },
  card: {
    background: 'linear-gradient(145deg, rgba(15, 23, 42, 0.96), rgba(2, 6, 23, 0.98))',
    border: '1px solid #1e293b',
    borderRadius: '10px',
    padding: '12px 14px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: '8px',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
  },
  cardTopRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '6px',
    minHeight: '20px',
  },
  cardTitle: {
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#e2e8f0',
    letterSpacing: '0.03em',
    whiteSpace: 'nowrap',
  },
  previewPill: {
    fontSize: '10px',
    border: '1px solid',
    borderRadius: '4px',
    padding: '1px 6px',
    fontWeight: 'bold',
    whiteSpace: 'nowrap',
    height: '18px',
    minWidth: '46px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    flexShrink: 0,
  },
  radialBody: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  metaCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
    minWidth: 0,
  },
  statusBadge: {
    fontSize: '12px',
    fontWeight: 'bold',
  },
  subText: {
    fontSize: '10px',
    color: '#64748b',
    lineHeight: 1.3,
  },
  cellsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(10, 1fr)',
    gap: '4px',
    padding: '6px 0',
  },
  powerCell: {
    height: '24px',
    borderRadius: '3px',
    border: '1px solid #1e293b',
    transition: 'all 0.25s ease',
  },
  powerFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '6px',
  },
};
