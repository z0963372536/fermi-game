import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getUnlockedAchievements } from '../engine/gameEngine';
import type { BeaconRecord, GameState, GraveyardRecord } from '../types/game';

export interface GalaxyStarNode {
  id: string;
  kind: 'current' | 'beacon' | 'graveyard' | 'earth';
  planetName: string;
  subtitle: string;
  detail: string;
  nx: number; // -1.0 ~ 1.0 正規化星圖 X
  ny: number; // -1.0 ~ 1.0 正規化星圖 Y
}

function hashSeed(str: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += h << 13;
    h ^= h >>> 7;
    h += h << 3;
    h ^= h >>> 17;
    h += h << 5;
    return ((h >>> 0) % 10000) / 10000;
  };
}

// 依據行星名稱與星系扇區，計算正規化極座標 (-1 ~ 1)，大小星圖共用
function getPlanetGalacticCoords(
  planetName: string,
  galaxySector?: string
): { nx: number; ny: number } {
  const rand = hashSeed(planetName);
  let rMin = 0.28;
  let rMax = 0.85;
  let baseAngle = rand() * Math.PI * 2;

  if (galaxySector?.includes('銀心外圍')) {
    rMin = 0.12;
    rMax = 0.28;
    baseAngle = 0.65 + (rand() - 0.5) * 1.1;
  } else if (galaxySector?.includes('船底座')) {
    rMin = 0.34;
    rMax = 0.52;
    baseAngle = 0.48 + (rand() - 0.5) * 0.7;
  } else if (galaxySector?.includes('獵戶臂')) {
    rMin = 0.48;
    rMax = 0.66;
    baseAngle = -0.62 + (rand() - 0.5) * 0.65;
  } else if (galaxySector?.includes('英仙臂')) {
    rMin = 0.62;
    rMax = 0.82;
    baseAngle = 2.45 + (rand() - 0.5) * 0.7;
  } else if (galaxySector?.includes('麥哲倫雲')) {
    rMin = 0.74;
    rMax = 0.92;
    baseAngle = -2.35 + (rand() - 0.5) * 0.45;
  }

  const r = rMin + rand() * (rMax - rMin);
  return {
    nx: Math.cos(baseAngle) * r,
    ny: Math.sin(baseAngle) * r * 0.72, // 略為橢圓透視感
  };
}

function buildGalaxyNodes(
  gameState: GameState,
  beacons: BeaconRecord[],
  graveyard: GraveyardRecord[]
): GalaxyStarNode[] {
  const nodes: GalaxyStarNode[] = [];
  const seenNames = new Set<string>();
  const hasPaleBlueDot =
    gameState.flags.includes('pale_blue_dot_discovered') ||
    Boolean(getUnlockedAchievements()['pale_blue_dot']);

  if (hasPaleBlueDot) {
    nodes.push({
      id: 'earth_pale_blue_dot',
      kind: 'earth',
      planetName: '地球 (黯淡藍點)',
      subtitle: '🌍 太陽系第三行星 · 航海家一號出發點',
      detail: '懸浮在陽光微塵中的一粒黯淡藍點——宇宙中曾經存在過的另一道文明微光。',
      nx: 0.34,
      ny: -0.18,
    });
  }

  // 進行中的當前行星優先顯示，避免結局當下與已存檔的燈塔／墓碑重複
  if (gameState.status === 'playing') {
    seenNames.add(gameState.planet.name);
    const cur = getPlanetGalacticCoords(
      gameState.planet.name,
      gameState.planet.galaxySector
    );
    nodes.push({
      id: `current_${gameState.planet.name}`,
      kind: 'current',
      planetName: gameState.planet.name,
      subtitle: `📡 當前觀測目標 · ${gameState.planet.galaxySector}`,
      detail: `${gameState.planet.starLabel} · ${gameState.planet.planetTypeLabel}（訊號 ${gameState.signal}%）`,
      nx: cur.nx,
      ny: cur.ny,
    });
  }

  beacons.forEach((b, idx) => {
    if (seenNames.has(b.planetName)) return;
    seenNames.add(b.planetName);
    const { nx, ny } = getPlanetGalacticCoords(b.planetName);
    nodes.push({
      id: `beacon_${b.planetName}_${idx}`,
      kind: 'beacon',
      planetName: b.planetName,
      subtitle: `🗼 深空燈塔 · 第 ${b.turnReached} 紀元點亮`,
      detail: `${b.starLabel} ｜ 遺產特徵：${b.flags.slice(0, 3).join(', ') || '射電文明'}`,
      nx,
      ny,
    });
  });

  graveyard.forEach((g, idx) => {
    if (seenNames.has(g.planetName)) return;
    seenNames.add(g.planetName);
    const { nx, ny } = getPlanetGalacticCoords(g.planetName);
    nodes.push({
      id: `grave_${g.planetName}_${idx}`,
      kind: 'graveyard',
      planetName: g.planetName,
      subtitle: `🪦 文明殞落 · 撐過 ${g.turnReached} 紀元（訊號 ${g.signalReached}%）`,
      detail: `滅絕原因：${g.causeOfDeath}`,
      nx,
      ny,
    });
  });

  return nodes;
}

interface BackdropStar {
  nx: number;
  ny: number;
  size: number;
  color: string;
  alpha: number;
}

interface ClusterZone {
  label: string;
  nx: number;
  ny: number;
  radiusRatio: number;
  glowColor: string;
  labelColor: string;
}

const STAR_CLUSTER_ZONES: ClusterZone[] = [
  {
    label: '銀心球狀星團',
    nx: 0.14,
    ny: 0.12,
    radiusRatio: 0.22,
    glowColor: 'rgba(251, 191, 36, 0.22)',
    labelColor: 'rgba(253, 224, 71, 0.72)',
  },
  {
    label: '船底座-人馬臂搖籃',
    nx: 0.38,
    ny: 0.16,
    radiusRatio: 0.2,
    glowColor: 'rgba(244, 114, 182, 0.2)',
    labelColor: 'rgba(249, 168, 212, 0.75)',
  },
  {
    label: '獵戶臂 · 航海家航道',
    nx: 0.48,
    ny: -0.26,
    radiusRatio: 0.22,
    glowColor: 'rgba(192, 132, 252, 0.22)',
    labelColor: 'rgba(216, 180, 254, 0.8)',
  },
  {
    label: '英仙臂疏散星團',
    nx: -0.56,
    ny: 0.34,
    radiusRatio: 0.22,
    glowColor: 'rgba(96, 165, 250, 0.2)',
    labelColor: 'rgba(147, 197, 253, 0.75)',
  },
  {
    label: '麥哲倫雲衛星星系',
    nx: -0.66,
    ny: -0.44,
    radiusRatio: 0.17,
    glowColor: 'rgba(45, 212, 191, 0.22)',
    labelColor: 'rgba(94, 234, 212, 0.8)',
  },
];

// 預先生成確定性的銀河旋臂星塵與五大星團粒子
const GALAXY_BACKDROP_STARS: BackdropStar[] = (() => {
  const rand = hashSeed('FERMI_GALAXY_BACKDROP_V2');
  const list: BackdropStar[] = [];

  // 1. 四條對數旋臂星塵
  for (let i = 0; i < 420; i++) {
    const arm = i % 4;
    const t = Math.pow(rand(), 0.78);
    const r = 0.05 + t * 0.88;
    const spread = (rand() - 0.5) * (0.38 - t * 0.16);
    const ang = (arm / 4) * Math.PI * 2 + t * 2.55 + spread;
    const palette = ['#e2e8f0', '#bae6fd', '#fef08a', '#ddd6fe'];
    list.push({
      nx: Math.cos(ang) * r,
      ny: Math.sin(ang) * r * 0.72,
      size: 0.6 + rand() * 1.1,
      color: palette[Math.floor(rand() * palette.length)],
      alpha: 0.25 + rand() * 0.55,
    });
  }

  // 2. 五大星團各自的密集星群
  const clusterColors = ['#fde68a', '#fbcfe8', '#d8b4fe', '#93c5fd', '#5eead4'];
  STAR_CLUSTER_ZONES.forEach((zone, zIdx) => {
    const count = zIdx === 4 ? 45 : 36;
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.pow(rand(), 0.7) * zone.radiusRatio * 0.85;
      list.push({
        nx: zone.nx + Math.cos(a) * d,
        ny: zone.ny + Math.sin(a) * d * 0.78,
        size: 0.7 + rand() * 1.25,
        color: clusterColors[zIdx],
        alpha: 0.35 + rand() * 0.55,
      });
    }
  });

  return list;
})();

function drawSpiralGalaxyBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isMini: boolean
) {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const maxR = Math.min(w * 0.46, h * 0.62);

  // 深空背景漸層
  const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.65);
  bgGrad.addColorStop(0, '#091326');
  bgGrad.addColorStop(1, '#020617');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // 銀心溫暖核球光暈
  const coreGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, maxR * 0.48);
  coreGrad.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
  coreGrad.addColorStop(0.25, 'rgba(251, 191, 36, 0.22)');
  coreGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.08)');
  coreGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // 4 條銀河旋臂柔和星雲帶
  ctx.save();
  for (let arm = 0; arm < 4; arm++) {
    const startAng = (arm / 4) * Math.PI * 2;
    ctx.strokeStyle =
      arm === 3
        ? 'rgba(192, 132, 252, 0.14)'
        : 'rgba(56, 189, 248, 0.1)';
    ctx.lineWidth = isMini ? 3.5 : 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let step = 0; step <= 26; step++) {
      const t = step / 26;
      const r = t * maxR * 0.92;
      const ang = startAng + t * 2.55;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r * 0.72;
      if (step === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 五大星團專屬色調星雲暈
  STAR_CLUSTER_ZONES.forEach((zone) => {
    const zx = cx + zone.nx * maxR;
    const zy = cy + zone.ny * maxR;
    const zr = maxR * zone.radiusRatio;
    const g = ctx.createRadialGradient(zx, zy, 1, zx, zy, zr);
    g.addColorStop(0, zone.glowColor);
    g.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(zx, zy, zr, 0, Math.PI * 2);
    ctx.fill();
  });

  // 繪製旋臂與星團粒子
  const starScale = isMini ? 0.55 : 1;
  GALAXY_BACKDROP_STARS.forEach((s) => {
    const sx = cx + s.nx * maxR;
    const sy = cy + s.ny * maxR;
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(sx, sy, s.size * starScale, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // 大星圖額外細節：距離同心圓、航海家航道線與五大星團名稱標記
  if (!isMini) {
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
    ctx.lineWidth = 1;
    [0.35, 0.65, 0.95].forEach((ratio) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, maxR * ratio, maxR * ratio * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
    });

    // 獵戶臂航海家一號航道弧線
    ctx.save();
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx + 0.34 * maxR, cy - 0.18 * maxR);
    ctx.quadraticCurveTo(
      cx + 0.52 * maxR,
      cy - 0.25 * maxR,
      cx + 0.64 * maxR,
      cy - 0.36 * maxR
    );
    ctx.stroke();
    ctx.restore();

    // 五大星團標籤
    ctx.font = '10px ui-monospace, monospace';
    STAR_CLUSTER_ZONES.forEach((zone) => {
      const zx = cx + zone.nx * maxR;
      const zy = cy + zone.ny * maxR - maxR * zone.radiusRatio * 0.75;
      ctx.fillStyle = zone.labelColor;
      ctx.fillText(`✦ ${zone.label}`, zx - 36, zy);
    });
  }
}

// ==========================================
// 1. 頂部迷你星系定位雷達按鈕
// ==========================================
export const MiniGalaxyRadar: React.FC<{
  gameState: GameState;
  beacons: BeaconRecord[];
  graveyard: GraveyardRecord[];
  onClick: () => void;
}> = ({ gameState, beacons, graveyard, onClick }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nodes = useMemo(
    () => buildGalaxyNodes(gameState, beacons, graveyard),
    [gameState, beacons, graveyard]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w * 0.46, h * 0.62);
      const t = performance.now() / 1000;

      drawSpiralGalaxyBackdrop(ctx, w, h, true);

      nodes.forEach((node) => {
        const x = cx + node.nx * maxR;
        const y = cy + node.ny * maxR;

        if (node.kind === 'graveyard') {
          ctx.fillStyle = 'rgba(248, 113, 113, 0.7)';
          ctx.fillRect(x - 1, y - 1, 2, 2);
        } else if (node.kind === 'earth') {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(x, y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (node.kind === 'beacon') {
          ctx.fillStyle = '#7dd3fc';
          ctx.beginPath();
          ctx.arc(x, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 當前行星閃爍十字準星
          const pulse = 4 + Math.sin(t * 5) * 1.5;
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x, y, pulse, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(x, y, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [nodes]);

  return (
    <button
      onClick={onClick}
      style={styles.miniRadarBtn}
      title="點擊展開完整銀河觀測星圖（檢視目前座標、深空燈塔與宇宙墓碑）"
    >
      <canvas ref={canvasRef} width={114} height={50} style={styles.miniCanvas} />
      <span style={styles.miniLabel}>🌌 銀河星圖</span>
    </button>
  );
};

// ==========================================
// 2. 點擊展開的完整銀河觀測星圖 Modal
// ==========================================
export const GalacticStarMapModal: React.FC<{
  gameState: GameState;
  beacons: BeaconRecord[];
  graveyard: GraveyardRecord[];
  onClose: () => void;
}> = ({ gameState, beacons, graveyard, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nodes = useMemo(
    () => buildGalaxyNodes(gameState, beacons, graveyard),
    [gameState, beacons, graveyard]
  );
  const [hoveredNode, setHoveredNode] = useState<GalaxyStarNode | null>(
    () => nodes.find((n) => n.kind === 'current') ?? null
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w * 0.46, h * 0.62);
      const t = performance.now() / 1000;

      drawSpiralGalaxyBackdrop(ctx, w, h, false);

      // 繪製深空燈塔之間的微弱電磁波連線
      const beaconNodes = nodes.filter((n) => n.kind === 'beacon');
      if (beaconNodes.length >= 2) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 6]);
        for (let i = 0; i < beaconNodes.length - 1; i++) {
          const a = beaconNodes[i];
          const b = beaconNodes[i + 1];
          ctx.beginPath();
          ctx.moveTo(cx + a.nx * maxR, cy + a.ny * maxR);
          ctx.lineTo(cx + b.nx * maxR, cy + b.ny * maxR);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 繪製所有行星節點
      nodes.forEach((node) => {
        const x = cx + node.nx * maxR;
        const y = cy + node.ny * maxR;
        const isHovered = hoveredNode?.id === node.id;

        if (node.kind === 'graveyard') {
          ctx.fillStyle = isHovered ? '#fca5a5' : 'rgba(239, 68, 68, 0.78)';
          ctx.beginPath();
          ctx.arc(x, y, isHovered ? 5.5 : 3.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (node.kind === 'earth') {
          const dotGlow = 12 + Math.sin(t * 2.8) * 2.5;
          const grad = ctx.createRadialGradient(x, y, 1, x, y, dotGlow);
          grad.addColorStop(0, 'rgba(224, 242, 254, 0.98)');
          grad.addColorStop(0.45, 'rgba(56, 189, 248, 0.55)');
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, dotGlow, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x, y, 6.5, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#bae6fd';
          ctx.beginPath();
          ctx.arc(x, y, isHovered ? 4.8 : 3.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (node.kind === 'beacon') {
          const glowR = 11 + Math.sin(t * 3) * 2.5;
          const grad = ctx.createRadialGradient(x, y, 1, x, y, glowR);
          grad.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
          grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.38)');
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, glowR, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.arc(x, y, isHovered ? 5.5 : 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 當前觀測行星：脈動雙環準星＋名稱標註
          const ringR = 10 + Math.sin(t * 4) * 2.5;
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(x, y, ringR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        if (isHovered || node.kind === 'current' || node.kind === 'earth') {
          ctx.fillStyle =
            node.kind === 'current'
              ? '#fde047'
              : node.kind === 'earth'
                ? '#7dd3fc'
                : '#e2e8f0';
          ctx.font = 'bold 11px ui-monospace, monospace';
          ctx.fillText(
            node.kind === 'earth' ? `🌍 ${node.planetName}` : node.planetName,
            x + 11,
            y + 4
          );
        }
      });

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [nodes, hoveredNode]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.5;
    const maxR = Math.min(canvas.width * 0.46, canvas.height * 0.62);

    let closest: GalaxyStarNode | null = null;
    let bestDist = 20;
    for (const node of nodes) {
      const x = cx + node.nx * maxR;
      const y = cy + node.ny * maxR;
      const d = Math.hypot(mx - x, my - y);
      if (d < bestDist) {
        bestDist = d;
        closest = node;
      }
    }
    if (closest) {
      setHoveredNode(closest);
    }
  };

  return (
    <div style={styles.backdrop} onClick={onClose}>
      <div className="fermi-modal-card" style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <div>
            <div style={styles.modalSub}>GALACTIC CARTOGRAPHY // 正規化極座標銀河圖</div>
            <h2 style={styles.modalTitle}>銀河觀測星圖總覽</h2>
          </div>
          <div style={styles.legendRow}>
            <span style={{ color: '#fde047' }}>◎ 當前行星</span>
            {nodes.some((n) => n.kind === 'earth') && (
              <span style={{ color: '#bae6fd' }}>🌍 地球</span>
            )}
            <span style={{ color: '#7dd3fc' }}>● 深空燈塔 ({beacons.length})</span>
            <span style={{ color: '#f87171' }}>● 宇宙墓碑 ({graveyard.length})</span>
            <button onClick={onClose} style={styles.closeBtn}>
              關閉 ✕
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={860}
          height={440}
          onMouseMove={handleMouseMove}
          style={styles.fullCanvas}
        />

        <div style={styles.inspectorBar}>
          {hoveredNode ? (
            <>
              <div style={styles.inspectorTop}>
                <strong style={{ color: '#f8fafc', fontSize: '14px' }}>
                  {hoveredNode.planetName}
                </strong>
                <span style={{ color: '#38bdf8', fontSize: '12px' }}>
                  {hoveredNode.subtitle}
                </span>
              </div>
              <div style={{ color: '#cbd5e1', fontSize: '12px' }}>
                {hoveredNode.detail}
              </div>
            </>
          ) : (
            <div style={{ color: '#64748b', fontSize: '12px' }}>
              將滑鼠移至星圖上任一光點即可檢視該文明的觀測紀錄。
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  miniRadarBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '2px',
    backgroundColor: '#020617',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '3px',
    cursor: 'pointer',
  },
  miniCanvas: {
    display: 'block',
    borderRadius: '5px',
  },
  miniLabel: {
    fontSize: '10px',
    color: '#7dd3fc',
    letterSpacing: '0.04em',
  },
  backdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(2, 6, 23, 0.86)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    zIndex: 55,
  },
  modalCard: {
    width: '100%',
    maxWidth: '920px',
    backgroundColor: '#0f172a',
    border: '1px solid #38bdf8',
    borderRadius: '14px',
    padding: '20px',
    boxShadow: '0 0 42px rgba(56, 189, 248, 0.2)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '12px',
  },
  modalSub: {
    fontSize: '11px',
    color: '#38bdf8',
    letterSpacing: '0.08em',
    marginBottom: '4px',
  },
  modalTitle: {
    margin: 0,
    fontSize: '19px',
    color: '#f8fafc',
  },
  legendRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    fontSize: '12px',
    flexWrap: 'wrap',
  },
  closeBtn: {
    backgroundColor: '#020617',
    color: '#cbd5e1',
    border: '1px solid #334155',
    borderRadius: '6px',
    padding: '5px 10px',
    fontSize: '12px',
    cursor: 'pointer',
  },
  fullCanvas: {
    display: 'block',
    width: '100%',
    height: 'auto',
    aspectRatio: '860 / 440',
    borderRadius: '10px',
    border: '1px solid #1e293b',
    cursor: 'crosshair',
  },
  inspectorBar: {
    marginTop: '12px',
    backgroundColor: '#020617',
    border: '1px solid #1e293b',
    borderRadius: '8px',
    padding: '10px 14px',
    minHeight: '42px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  inspectorTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px',
  },
};
