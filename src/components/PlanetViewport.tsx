import React, { useEffect, useMemo, useRef } from 'react';
import {
  GENESIS_TOTAL_STEPS,
  getTagPassiveNote,
  getVisibleTags,
  type DisplayTag,
} from '../engine/gameEngine';
import type { GameState } from '../types/game';
import { renderPlanetEventVfx, resolveActiveVfx } from './planetVfx';

interface PlanetViewportProps {
  gameState: GameState;
}

interface StarParticle {
  x: number;
  y: number;
  size: number;
  alpha: number;
  speed: number;
}

interface CityLight {
  lat: number;
  lonOffset: number;
  size: number;
}

interface ContinentBlob {
  lonOffset: number;
  lat: number;
  radiusX: number;
  radiusY: number;
  tilt: number;
  vertices: { angle: number; dist: number }[];
}

interface CloudBand {
  lat: number;
  lonOffset: number;
  width: number;
  height: number;
  speedMultiplier: number;
}

interface PlanetVisualSeed {
  radius: number;
  axialTilt: number;
  hasRing: boolean;
  ringColor: string;
  ringTilt: number;
  hasMoon: boolean;
  moonRadius: number;
  moonOrbitRadius: number;
  moonSpeed: number;
  oceanPalette: [string, string]; // [深海, 淺海]
  landPalette: [string, string];  // [內陸高地, 沿海平原]
  continents: ContinentBlob[];
  clouds: CloudBand[];
  cities: CityLight[];
}

// 依據星球名稱產生可重現的偽隨機數生成器（同顆星球重繪時外觀一致，不同星球完全不同）
function createSeededRandom(seedStr: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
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

export const PlanetViewport: React.FC<PlanetViewportProps> = ({ gameState }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>(gameState);

  useEffect(() => {
    stateRef.current = gameState;
  }, [gameState]);

  // 每次星球名稱改變時，程序化生成全新的行星地貌與天體特徵
  const planetSeed = useMemo<PlanetVisualSeed>(() => {
    const rand = createSeededRandom(gameState.planet.name);

    const biomePalettes: Record<
      GameState['planet']['planetType'],
      { ocean: [string, string]; land: [string, string] }
    > = {
      terran: { ocean: ['#082f49', '#0284c7'], land: ['#14532d', '#22c55e'] },
      oceanic: { ocean: ['#0c4a6e', '#0ea5e9'], land: ['#065f46', '#34d399'] },
      arid: { ocean: ['#78350f', '#b45309'], land: ['#92400e', '#eab308'] },
      frozen: { ocean: ['#0f172a', '#1e3a8a'], land: ['#cbd5e1', '#f8fafc'] },
      volcanic: { ocean: ['#450a0a', '#dc2626'], land: ['#1c1917', '#44403c'] },
      jungle: { ocean: ['#064e3b', '#0d9488'], land: ['#064e3b', '#10b981'] },
    };
    const chosenBiome = biomePalettes[gameState.planet.planetType];

    const ringColors = [
      'rgba(148, 163, 184, 0.32)',
      'rgba(253, 224, 71, 0.25)',
      'rgba(125, 211, 252, 0.28)',
      'rgba(244, 114, 182, 0.22)',
    ];

    const radius = 122 + Math.floor(rand() * 24); // 新比例畫布：半徑 122 ~ 146 壯觀呈現

    const planetType = gameState.planet.planetType;
    const continentSpec = {
      terran: { count: 6 + Math.floor(rand() * 3), rxMin: 28, rxSpan: 30, ryMin: 22, rySpan: 22 },
      oceanic: { count: 16 + Math.floor(rand() * 6), rxMin: 7, rxSpan: 9, ryMin: 6, rySpan: 7 },
      arid: { count: 9 + Math.floor(rand() * 3), rxMin: 44, rxSpan: 38, ryMin: 34, rySpan: 30 },
      frozen: { count: 7 + Math.floor(rand() * 3), rxMin: 30, rxSpan: 32, ryMin: 24, rySpan: 24 },
      volcanic: { count: 7 + Math.floor(rand() * 3), rxMin: 28, rxSpan: 30, ryMin: 22, rySpan: 22 },
      jungle: { count: 8 + Math.floor(rand() * 3), rxMin: 36, rxSpan: 34, ryMin: 28, rySpan: 26 },
    }[planetType];

    // 生成符合行星地貌描述的板塊／島嶼
    const continents: ContinentBlob[] = Array.from({ length: continentSpec.count }, () => {
      const vertexCount = 9;
      const vertices = Array.from({ length: vertexCount }, (_, idx) => ({
        angle: (idx / vertexCount) * Math.PI * 2,
        dist: 0.65 + rand() * 0.55, // 不規則海岸線凹凸
      }));

      return {
        lonOffset: rand() * Math.PI * 2,
        lat: (rand() - 0.5) * (planetType === 'oceanic' ? 1.35 : 1.15),
        radiusX: continentSpec.rxMin + rand() * continentSpec.rxSpan,
        radiusY: continentSpec.ryMin + rand() * continentSpec.rySpan,
        tilt: (rand() - 0.5) * 1.2,
        vertices,
      };
    });

    const cloudCount =
      planetType === 'arid' ? 5 : planetType === 'jungle' ? 19 : 14;

    // 生成動態雲帶氣旋
    const clouds: CloudBand[] = Array.from({ length: cloudCount }, () => ({
      lat: (rand() - 0.5) * 1.5,
      lonOffset: rand() * Math.PI * 2,
      width: 38 + rand() * 48,
      height: 7 + rand() * 7,
      speedMultiplier: 1.2 + rand() * 0.8,
    }));

    // 生成夜半球城市群聚
    const cities: CityLight[] = Array.from({ length: 70 }, () => ({
      lat: (rand() - 0.5) * 1.35,
      lonOffset: rand() * Math.PI * 2,
      size: 1.3 + rand() * 2.1,
    }));

    return {
      radius,
      axialTilt: (rand() - 0.5) * 0.45,
      hasRing: rand() < 0.35, // 35% 機率擁有壯觀行星環
      ringColor: ringColors[Math.floor(rand() * ringColors.length)],
      ringTilt: 0.22 + rand() * 0.16,
      hasMoon: rand() < 0.75, // 75% 機率擁有天然衛星
      moonRadius: 10 + rand() * 7,
      moonOrbitRadius: radius + 54 + rand() * 24,
      moonSpeed: (rand() > 0.5 ? 1 : -1) * (0.008 + rand() * 0.006),
      oceanPalette: chosenBiome.ocean,
      landPalette: chosenBiome.land,
      continents,
      clouds,
      cities,
    };
  }, [gameState.planet.name, gameState.planet.planetType]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stars: StarParticle[] = Array.from({ length: 220 }, () => ({
      x: Math.random() * 880,
      y: Math.random() * 620,
      size: Math.random() * 1.8 + 0.35,
      alpha: Math.random() * 0.75 + 0.25,
      speed: Math.random() * 0.1 + 0.015,
    }));

    let animationFrameId: number;
    let rotation = 0;
    let moonAngle = 0.8;
    let pulseTimer = 0;
    const pulses: { radius: number; alpha: number }[] = [];

    // 繪製行星環輔助函式（支援繪製前半弧或後半弧以呈現 3D 遮擋）
    const drawPlanetaryRing = (
      cx: number,
      cy: number,
      r: number,
      isFrontHalf: boolean
    ) => {
      if (!planetSeed.hasRing) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(planetSeed.axialTilt);

      const startAngle = isFrontHalf ? 0 : Math.PI;
      const endAngle = isFrontHalf ? Math.PI : Math.PI * 2;

      // 外環
      ctx.strokeStyle = planetSeed.ringColor;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        r * 1.85,
        r * planetSeed.ringTilt * 1.85,
        0,
        startAngle,
        endAngle
      );
      ctx.stroke();

      // 內環細紋（卡西尼環縫效果）
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        r * 1.48,
        r * planetSeed.ringTilt * 1.48,
        0,
        startAngle,
        endAngle
      );
      ctx.stroke();

      ctx.restore();
    };

    const render = () => {
      const state = stateRef.current;
      const width = canvas.width;
      const height = canvas.height;
      const centerX = width * 0.36;
      const centerY = height * 0.5;
      const planetRadius = planetSeed.radius;

      // 1. 深空背景與微弱星雲漸層
      const bgGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        40,
        centerX,
        centerY,
        580
      );
      bgGrad.addColorStop(0, '#091326');
      bgGrad.addColorStop(1, '#020617');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. 背景星點
      stars.forEach((star) => {
        star.x -= star.speed;
        if (star.x < 0) star.x = width;
        ctx.fillStyle = `rgba(226, 232, 240, ${star.alpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // 3. 左上角母恆星與日冕
      const starColors = {
        sun_like: { core: '#fef08a', glow: 'rgba(250, 204, 21, 0.22)' },
        red_dwarf: { core: '#fca5a5', glow: 'rgba(239, 68, 68, 0.28)' },
        orange_dwarf: { core: '#fdba74', glow: 'rgba(249, 115, 22, 0.24)' },
        blue_giant: { core: '#bae6fd', glow: 'rgba(56, 189, 248, 0.34)' },
        binary_star: { core: '#fef08a', glow: 'rgba(251, 146, 60, 0.26)' },
        rogue_planet: { core: 'rgba(148, 163, 184, 0.28)', glow: 'rgba(56, 189, 248, 0.06)' },
      }[state.planet.starType];

      const sunX = 112;
      const sunY = 128;
      const sunGradient = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 165);
      sunGradient.addColorStop(0, starColors.core);
      sunGradient.addColorStop(0.22, starColors.glow);
      sunGradient.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = sunGradient;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 165, 0, Math.PI * 2);
      ctx.fill();

      if (state.planet.starType === 'binary_star') {
        const compX = sunX + 54;
        const compY = sunY + 22;
        const compGrad = ctx.createRadialGradient(compX, compY, 4, compX, compY, 68);
        compGrad.addColorStop(0, '#fed7aa');
        compGrad.addColorStop(0.3, 'rgba(249, 115, 22, 0.28)');
        compGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
        ctx.fillStyle = compGrad;
        ctx.beginPath();
        ctx.arc(compX, compY, 68, 0, Math.PI * 2);
        ctx.fill();
      }

      const timeSec = performance.now() / 1000;
      if (state.flags.includes('dyson_swarm_shield')) {
        drawDysonSphere(ctx, sunX, sunY, centerX, centerY, planetRadius, timeSec);
      }

      // 4. 深空電磁波脈衝波紋（僅於建立文明後開始發射）
      if (state.phase === 'civilization' && state.status !== 'extinct' && state.signal > 0) {
        pulseTimer += 1;
        const spawnInterval = Math.max(26, 130 - state.signal);
        if (pulseTimer >= spawnInterval) {
          pulses.push({ radius: planetRadius + 6, alpha: 0.78 });
          pulseTimer = 0;
        }
      }

      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.radius += state.status === 'victory' ? 1.8 : 1.1;
        p.alpha -= state.status === 'victory' ? 0.004 : 0.0065;
        if (p.alpha <= 0) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.strokeStyle =
          state.status === 'victory'
            ? `rgba(56, 189, 248, ${p.alpha})`
            : `rgba(125, 211, 252, ${p.alpha * 0.8})`;
        ctx.lineWidth = state.status === 'victory' ? 2.2 : 1.3;
        ctx.beginPath();
        ctx.arc(centerX, centerY, p.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 更新自轉與衛星軌道角度
      if (state.status !== 'extinct') {
        rotation += 0.0035;
        moonAngle += planetSeed.moonSpeed;
      }

      // 計算衛星 3D 投影座標
      const moonX = centerX + Math.cos(moonAngle) * planetSeed.moonOrbitRadius;
      const moonY =
        centerY + Math.sin(moonAngle) * (planetSeed.moonOrbitRadius * 0.28);
      const moonZ = Math.sin(moonAngle); // < 0 在星球後方，> 0 在星球前方

      // 5. 繪製在星球「後方」的衛星與行星環後半段
      if (planetSeed.hasMoon && moonZ < 0) {
        drawMoon(ctx, moonX, moonY, planetSeed.moonRadius, state.status === 'extinct');
      }
      drawPlanetaryRing(centerX, centerY, planetRadius, false);

      // 6. 大氣層外散射光暈
      const ecoRatio = state.ecology / 100;
      const atmoColor =
        state.status === 'extinct'
          ? 'rgba(239, 68, 68, 0.16)'
          : ecoRatio > 0.45
          ? `rgba(56, 189, 248, ${0.22 + ecoRatio * 0.2})`
          : 'rgba(245, 158, 11, 0.26)';

      const atmoGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        planetRadius * 0.88,
        centerX,
        centerY,
        planetRadius + 15
      );
      atmoGrad.addColorStop(0, atmoColor);
      atmoGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = atmoGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, planetRadius + 15, 0, Math.PI * 2);
      ctx.fill();

      // 7. 繪製行星本體（裁切圓形）
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, planetRadius, 0, Math.PI * 2);
      ctx.clip();

      // 海洋基底漸層（依生態穩定度變色）
      const oceanGrad = ctx.createRadialGradient(
        centerX - planetRadius * 0.35,
        centerY - planetRadius * 0.35,
        10,
        centerX,
        centerY,
        planetRadius * 1.1
      );
      if (state.status === 'extinct') {
        oceanGrad.addColorStop(0, '#291518');
        oceanGrad.addColorStop(1, '#0f090a');
      } else if (
        ecoRatio > 0.28 ||
        state.planet.planetType === 'volcanic' ||
        state.planet.planetType === 'arid' ||
        state.planet.planetType === 'frozen'
      ) {
        oceanGrad.addColorStop(0, planetSeed.oceanPalette[1]);
        oceanGrad.addColorStop(1, planetSeed.oceanPalette[0]);
      } else {
        oceanGrad.addColorStop(0, '#7f1d1d');
        oceanGrad.addColorStop(1, '#2a0a0a');
      }
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(
        centerX - planetRadius,
        centerY - planetRadius,
        planetRadius * 2,
        planetRadius * 2
      );

      // 繪製程序化不規則大陸板塊
      const keepBiomeLand =
        ecoRatio > 0.28 ||
        state.planet.planetType === 'volcanic' ||
        state.planet.planetType === 'arid' ||
        state.planet.planetType === 'frozen';

      const landFill =
        state.status === 'extinct'
          ? '#1c1917'
          : keepBiomeLand
          ? planetSeed.landPalette[1]
          : '#991b1b';

      const highlandFill =
        state.status === 'extinct'
          ? '#0c0a09'
          : keepBiomeLand
          ? planetSeed.landPalette[0]
          : '#713f12';

      planetSeed.continents.forEach((cont) => {
        const lon = rotation + cont.lonOffset;
        const zFactor = Math.cos(lon);
        if (zFactor <= -0.25) return; // 轉到背面時略過

        const cx = centerX + Math.sin(lon) * Math.cos(cont.lat) * (planetRadius * 0.85);
        const cy = centerY + Math.sin(cont.lat) * (planetRadius * 0.85);
        const foreshortenX = Math.max(0.15, zFactor);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(cont.tilt);
        ctx.scale(foreshortenX, 1);

        // 外圍沿海平原
        ctx.fillStyle = landFill;
        ctx.beginPath();
        cont.vertices.forEach((v, idx) => {
          const vx = Math.cos(v.angle) * cont.radiusX * v.dist;
          const vy = Math.sin(v.angle) * cont.radiusY * v.dist;
          if (idx === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        });
        ctx.closePath();
        ctx.fill();

        // 內陸高地山脈層次
        ctx.fillStyle = highlandFill;
        ctx.beginPath();
        cont.vertices.forEach((v, idx) => {
          const vx = Math.cos(v.angle) * cont.radiusX * v.dist * 0.55;
          const vy = Math.sin(v.angle) * cont.radiusY * v.dist * 0.55;
          if (idx === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        });
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      });

      // 繪製南北極冰帽（沙漠與火山行星無極冠；冰川行星極冠大幅擴張）
      const showIceCaps =
        state.status !== 'extinct' &&
        state.planet.planetType !== 'volcanic' &&
        state.planet.planetType !== 'arid' &&
        (ecoRatio > 0.25 || state.planet.planetType === 'frozen');

      if (showIceCaps) {
        const iceScale = state.planet.planetType === 'frozen' ? 1.85 : 1;
        const iceCapSize = planetRadius * (0.14 + ecoRatio * 0.16) * iceScale;
        ctx.fillStyle = 'rgba(241, 245, 249, 0.82)';
        // 北極
        ctx.beginPath();
        ctx.ellipse(
          centerX,
          centerY - planetRadius + iceCapSize * 0.45,
          iceCapSize * 1.4,
          iceCapSize * 0.55,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        // 南極
        ctx.beginPath();
        ctx.ellipse(
          centerX,
          centerY + planetRadius - iceCapSize * 0.45,
          iceCapSize * 1.3,
          iceCapSize * 0.5,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // 繪製動態大氣雲層帶
      if (state.status !== 'extinct') {
        ctx.fillStyle =
          state.planet.planetType === 'volcanic'
            ? 'rgba(251, 146, 60, 0.2)' // 火山行星帶硫磺塵雲
            : ecoRatio > 0.35
            ? 'rgba(255, 255, 255, 0.24)'
            : 'rgba(253, 230, 138, 0.16)'; // 生態惡化時轉為沙塵雲
        planetSeed.clouds.forEach((cloud) => {
          const lon = rotation * cloud.speedMultiplier + cloud.lonOffset;
          const zFactor = Math.cos(lon);
          if (zFactor <= 0) return;
          const cx = centerX + Math.sin(lon) * (planetRadius * 0.85);
          const cy = centerY + Math.sin(cloud.lat) * (planetRadius * 0.85);
          ctx.beginPath();
          ctx.ellipse(
            cx,
            cy,
            cloud.width * zFactor,
            cloud.height,
            0.08,
            0,
            Math.PI * 2
          );
          ctx.fill();
        });
      }

      // 繪製球體立體明暗交界線（晝夜陰影）
      const shadowGrad = ctx.createRadialGradient(
        centerX - planetRadius * 0.45,
        centerY - planetRadius * 0.35,
        planetRadius * 0.15,
        centerX + planetRadius * 0.25,
        centerY + planetRadius * 0.2,
        planetRadius * 1.25
      );
      shadowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      shadowGrad.addColorStop(0.55, 'rgba(2, 6, 23, 0.25)');
      shadowGrad.addColorStop(0.82, 'rgba(2, 6, 23, 0.88)');
      shadowGrad.addColorStop(1, 'rgba(2, 6, 23, 0.98)');
      ctx.fillStyle = shadowGrad;
      ctx.fillRect(
        centerX - planetRadius,
        centerY - planetRadius,
        planetRadius * 2,
        planetRadius * 2
      );

      // 繪製夜半球文明城市燈火（僅於智慧物種建立文明後點亮）
      if (state.phase === 'civilization' && state.status !== 'extinct' && state.energy > 0) {
        const civFactor = (state.energy + state.cohesion) / 200;
        const activeLights = Math.floor(planetSeed.cities.length * civFactor);

        planetSeed.cities.slice(0, activeLights).forEach((city) => {
          const lon = rotation + city.lonOffset;
          const xProj = Math.sin(lon) * Math.cos(city.lat) * planetRadius;
          const yProj = Math.sin(city.lat) * planetRadius;
          const zProj = Math.cos(lon);

          if (zProj > 0.1 && xProj > -6) {
            ctx.fillStyle =
              state.signal >= 75
                ? 'rgba(125, 211, 252, 0.92)'
                : 'rgba(253, 224, 71, 0.88)';
            ctx.beginPath();
            ctx.arc(centerX + xProj, centerY + yProj, city.size, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      ctx.restore(); // 結束行星本體裁切

      // 8. 繪製在星球「前方」的行星環前半段與衛星
      drawPlanetaryRing(centerX, centerY, planetRadius, true);
      if (planetSeed.hasMoon && moonZ >= 0) {
        drawMoon(ctx, moonX, moonY, planetSeed.moonRadius, state.status === 'extinct');
      }

      // 大氣層內側亮邊（Fresnel Rim Light 效果）
      ctx.strokeStyle =
        state.status === 'extinct'
          ? 'rgba(239, 68, 68, 0.35)'
          : 'rgba(125, 211, 252, 0.38)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(centerX, centerY, planetRadius, 0, Math.PI * 2);
      ctx.stroke();

      // 9. 勝利時刻：繪製全行星集束發射光柱
      if (state.status === 'victory') {
        drawVictoryBeaconBeam(ctx, centerX, centerY, planetRadius, width, timeSec);
      }

      // 10. 若行星位於航海家一號航道上，於深空軌道繪製航海家一號探測器
      if (state.planet.onVoyagerPath) {
        drawVoyagerProbe(ctx, width, height, timeSec);
      }

      // 10. 繪製事件／結算專屬的星球軌道特效與引導線特寫縮圖
      const activeVfx = resolveActiveVfx(state);
      if (activeVfx) {
        renderPlanetEventVfx(
          ctx,
          activeVfx,
          centerX,
          centerY,
          planetRadius,
          timeSec,
          width,
          height
        );
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [planetSeed]);

  const getVisualStatusSummary = () => {
    if (gameState.status === 'extinct') return '生物圈已靜默 // 軌道殘骸漂流中';
    if (gameState.status === 'victory') return '全頻段深空信標已啟動 // 跨越百光年';
    if (gameState.phase === 'genesis') {
      return `生命演化前傳 (${gameState.genesisStep}/${GENESIS_TOTAL_STEPS}) // 原始海洋與生物圈孕育中`;
    }
    if (gameState.phase === 'species_select') {
      return '神經突觸突破臨界 // 等待主導智慧物種誕生';
    }
    if (gameState.ecology <= 25) return '警告：極地冰帽消融，地表沙漠化擴散';
    if (gameState.cohesion <= 25) return '警告：全球地緣分裂，城市燈火局部熄滅';
    if (gameState.energy <= 25) return '警告：電網負載臨界，夜半球進入限電狀態';
    if (gameState.signal >= 60) return '深空射電陣列高功率運轉，脈衝持續向外擴散';
    return '軌道觀測正常，行星生態與工業燈火穩定演進';
  };

  // 組合天體特徵標籤供玩家辨識
  const celestialFeatures = [
    planetSeed.hasRing ? '行星環系統' : null,
    planetSeed.hasMoon ? '天然衛星伴星' : '無衛星孤星',
    `半徑 ${gameState.planet.radiusEarth.toFixed(2)} R⊕`,
  ]
    .filter(Boolean)
    .join(' · ');

  const visibleTags = getVisibleTags(gameState.flags);

  return (
    <div className="fermi-planet-viewport" style={viewportStyles.container}>
      <canvas
        ref={canvasRef}
        width={880}
        height={620}
        style={viewportStyles.canvas}
      />

      <div className="fermi-planet-topleft" style={viewportStyles.topLeftOverlay}>
        <div className="fermi-planet-topleft-title" style={viewportStyles.telemetryTitle}>
          ORBITAL TELEMETRY // {gameState.planet.galaxySector} · {celestialFeatures}
        </div>
        <div className="fermi-planet-topleft-sub" style={viewportStyles.telemetrySub}>{getVisualStatusSummary()}</div>
      </div>

      {/* 行星與文明特徵 HUD 疊加層（直接顯示於星球動畫左下角） */}
      {visibleTags.length > 0 && (
        <div className="fermi-planet-tags" style={viewportStyles.bottomLeftTags}>
          {visibleTags.map((tag) => {
            const passiveNote = getTagPassiveNote(tag.key);
            return (
              <span
                key={tag.key}
                style={getHudTagStyle(tag.category)}
                title={passiveNote ? `每回合被動：${passiveNote}` : undefined}
              >
                {tag.label}
                {passiveNote && (
                  <span style={{ marginLeft: '5px', opacity: 0.85, fontSize: '10px' }}>
                    ({passiveNote})
                  </span>
                )}
              </span>
            );
          })}
        </div>
      )}

      <div className="fermi-planet-legend" style={viewportStyles.bottomRightOverlay}>
        <span>● 城市電網</span>
        <span>◎ 深空電磁波</span>
      </div>
    </div>
  );
};

// 繪製 100% 勝利時的集束深空發射光柱
function drawVictoryBeaconBeam(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  planetRadius: number,
  width: number,
  timeSec: number
) {
  ctx.save();
  const startX = centerX + planetRadius * 0.58;
  const startY = centerY - planetRadius * 0.42;
  const endX = width + 40;
  const endY = -40;

  const pulse = 0.75 + Math.sin(timeSec * 6) * 0.25;

  // 外層寬光暈
  const outerGrad = ctx.createLinearGradient(startX, startY, endX, endY);
  outerGrad.addColorStop(0, `rgba(56, 189, 248, ${0.55 * pulse})`);
  outerGrad.addColorStop(0.5, `rgba(125, 211, 252, ${0.28 * pulse})`);
  outerGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.strokeStyle = outerGrad;
  ctx.lineWidth = 18 * pulse;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.stroke();

  // 核心高能白藍光束
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.stroke();

  // 發射源光球
  const emitterGrad = ctx.createRadialGradient(startX, startY, 2, startX, startY, 22 * pulse);
  emitterGrad.addColorStop(0, '#ffffff');
  emitterGrad.addColorStop(0.4, 'rgba(56, 189, 248, 0.85)');
  emitterGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = emitterGrad;
  ctx.beginPath();
  ctx.arc(startX, startY, 22 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// 繪製航海家一號（高增益天線盤 + 十角形本體 + RTG 電力臂 + 磁力計長臂）
function drawDysonSphere(
  ctx: CanvasRenderingContext2D,
  sunX: number,
  sunY: number,
  planetX: number,
  planetY: number,
  planetRadius: number,
  timeSec: number
) {
  ctx.save();

  // 1. 戴森球內層六邊形集能網格（包覆恆星核心）
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
  ctx.lineWidth = 1.1;
  const hexRadius = 24;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = timeSec * 0.22 + (i * Math.PI) / 3;
    const hx = sunX + Math.cos(a) * hexRadius;
    const hy = sunY + Math.sin(a) * hexRadius;
    if (i === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.closePath();
  ctx.stroke();

  // 2. 三層交錯戴森光帆軌道環與集能帆板
  const rings = [
    { rx: 42, ry: 15, tilt: -0.48, speed: 0.45, color: 'rgba(250, 204, 21, 0.72)' },
    { rx: 46, ry: 17, tilt: 0.52, speed: -0.36, color: 'rgba(56, 189, 248, 0.58)' },
    { rx: 38, ry: 13, tilt: 1.42, speed: 0.58, color: 'rgba(253, 224, 71, 0.65)' },
  ];

  rings.forEach((ring, rIdx) => {
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(ring.tilt + timeSec * 0.08 * (rIdx % 2 === 0 ? 1 : -1));
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, ring.rx, ring.ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 軌道上的戴森光帆片
    const sailCount = 6;
    for (let i = 0; i < sailCount; i++) {
      const ang = timeSec * ring.speed + (i * Math.PI * 2) / sailCount;
      const sx = Math.cos(ang) * ring.rx;
      const sy = Math.sin(ang) * ring.ry;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang + Math.PI / 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-3.2, -1.6, 6.4, 3.2);
      ctx.restore();
    }
    ctx.restore();
  });

  // 3. 定向微波能量束：由戴森球輸往行星接收端
  const targetX = planetX - planetRadius * 0.55;
  const targetY = planetY - planetRadius * 0.32;
  const beamGrad = ctx.createLinearGradient(sunX, sunY, targetX, targetY);
  beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
  beamGrad.addColorStop(0.5, 'rgba(254, 240, 138, 0.22)');
  beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0.35)');
  ctx.strokeStyle = beamGrad;
  ctx.lineWidth = 2.0;
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -timeSec * 42;
  ctx.beginPath();
  ctx.moveTo(sunX + 26, sunY + 10);
  ctx.lineTo(targetX, targetY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

function drawVoyagerProbe(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number
) {
  ctx.save();

  // 航道虛線軌跡
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(width * 0.52, height * 0.06);
  ctx.quadraticCurveTo(width * 0.7, height * 0.16, width * 0.94, height * 0.3);
  ctx.stroke();
  ctx.setLineDash([]);

  // 探測器微幅漂移座標
  const vx = width * 0.72 + Math.sin(timeSec * 0.45) * 14;
  const vy = height * 0.15 + Math.cos(timeSec * 0.45) * 6;

  ctx.translate(vx, vy);
  ctx.rotate(-0.35);

  // 磁力計長臂（細長桿）
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(26, 4);
  ctx.stroke();

  // RTG 核電池臂（左側）
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-15, 8);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-17, 6, 4, 4);

  // 探測器主體（十角形鋁框）
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-4, -3, 8, 6);

  // 高增益拋物面天線盤（朝向左上方）
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -5, 9, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();

  // 金唱片位置閃爍微光（琥珀金）
  const ping = 0.45 + Math.abs(Math.sin(timeSec * 2.5)) * 0.55;
  ctx.fillStyle = `rgba(250, 204, 21, ${ping})`;
  ctx.beginPath();
  ctx.arc(-1, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(0.35);
  ctx.fillStyle = 'rgba(216, 180, 254, 0.85)';
  ctx.font = 'bold 10px ui-monospace, monospace';
  ctx.fillText('VOYAGER-1', 12, -10);

  ctx.restore();
}

// 繪製天然衛星（帶受光面明暗漸層與隕石坑紋理）
function drawMoon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  isExtinct: boolean
) {
  ctx.save();
  const grad = ctx.createRadialGradient(
    x - r * 0.35,
    y - r * 0.35,
    1,
    x,
    y,
    r
  );
  grad.addColorStop(0, isExtinct ? '#78716c' : '#e2e8f0');
  grad.addColorStop(0.7, isExtinct ? '#44403c' : '#64748b');
  grad.addColorStop(1, '#0f172a');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function getHudTagStyle(category: DisplayTag['category']): React.CSSProperties {
  const palette = {
    celestial: {
      bg: 'rgba(8, 47, 73, 0.78)',
      border: 'rgba(56, 189, 248, 0.45)',
      text: '#7dd3fc',
    },
    tech: {
      bg: 'rgba(6, 78, 59, 0.78)',
      border: 'rgba(74, 222, 128, 0.45)',
      text: '#86efac',
    },
    risk: {
      bg: 'rgba(127, 29, 29, 0.78)',
      border: 'rgba(248, 113, 113, 0.5)',
      text: '#fca5a5',
    },
    cosmic: {
      bg: 'rgba(88, 28, 135, 0.78)',
      border: 'rgba(192, 132, 252, 0.48)',
      text: '#d8b4fe',
    },
  }[category];

  return {
    fontSize: '11px',
    backgroundColor: palette.bg,
    border: `1px solid ${palette.border}`,
    color: palette.text,
    padding: '2px 8px',
    borderRadius: '5px',
    display: 'inline-flex',
    alignItems: 'center',
    backdropFilter: 'blur(4px)',
  };
}

const viewportStyles: Record<string, React.CSSProperties> = {
  container: {
    position: 'relative',
    width: '100%',
    height: '100%',
    minHeight: '420px',
    borderRadius: '12px',
    overflow: 'hidden',
    border: '1px solid #1e293b',
    backgroundColor: '#020617',
    boxShadow: 'inset 0 0 36px rgba(0, 0, 0, 0.85)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvas: {
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'contain',
  },
  topLeftOverlay: {
    position: 'absolute',
    top: '14px',
    left: '16px',
    pointerEvents: 'none',
    maxWidth: '58%',
  },
  bottomLeftTags: {
    position: 'absolute',
    bottom: '14px',
    left: '16px',
    right: '210px',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    pointerEvents: 'auto',
  },
  telemetryTitle: {
    fontSize: '11px',
    color: '#38bdf8',
    letterSpacing: '0.08em',
    marginBottom: '4px',
  },
  telemetrySub: {
    fontSize: '13px',
    color: '#e2e8f0',
    backgroundColor: 'rgba(2, 6, 23, 0.68)',
    padding: '4px 10px',
    borderRadius: '6px',
    border: '1px solid rgba(51, 65, 85, 0.6)',
  },
  bottomRightOverlay: {
    position: 'absolute',
    bottom: '12px',
    right: '16px',
    display: 'flex',
    gap: '14px',
    fontSize: '11px',
    color: '#94a3b8',
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    padding: '4px 10px',
    borderRadius: '6px',
    pointerEvents: 'none',
  },
};