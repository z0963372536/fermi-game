import React, { useEffect, useRef, useState } from 'react';
import { PlanetViewport } from './components/PlanetViewport';
import {
  ACHIEVEMENT_CATALOG,
  acknowledgeOutcome,
  canRebirthOnPlanet,
  canUnlockTech,
  clearAllRecords,
  emergencyStabilize,
  generateCandidatePlanets,
  GENESIS_TOTAL_STEPS,
  getAvailableChoices,
  getBeacons,
  getBroadcastQuote,
  getEffectiveGambleRate,
  getEraInfo,
  getGraveyard,
  getPlanetDifficultyInfo,
  getUnlockedAchievements,
  getAchievementProgress,
  getAvailableSpecies,
  hasSapiencePotential,
  initGame,
  rebirthOnPlanet,
  rescanEvent,
  resolveChoice,
  restartGenesisBranch,
  salvageBlackBox,
  selectSpecies,
  unlockTech,
} from './engine/gameEngine';
import { TECH_TREE } from './data/techTree';
import type {
  AchievementDef,
  EventChoice,
  GameState,
  PlanetProfile,
  SpeciesId,
  StatDeltas,
} from './types/game';
import { soundEngine, type BgmTheme } from './utils/soundEngine';
import { ChoiceSchematic, type SchematicType } from './components/ChoiceSchematic';
import { TechTreePanel } from './components/TechTreePanel';
import { resolveActiveVfx } from './components/planetVfx';
import { TelemetryStats } from './components/TelemetryStats';
import {
  GalacticStarMapModal,
  MiniGalaxyRadar,
} from './components/GalacticStarMap';

type ArchiveTab = 'graveyard' | 'beacons' | 'achievements';

const INTRO_SEEN_STORAGE_KEY = 'fermi_paradox_intro_seen_v1';

function hasSeenIntro(): boolean {
  try {
    return localStorage.getItem(INTRO_SEEN_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => initGame());
  const [showIntroModal, setShowIntroModal] = useState<boolean>(() => !hasSeenIntro());
  const [showFermiInfo, setShowFermiInfo] = useState(false);
  const [candidatePlanets, setCandidatePlanets] = useState<PlanetProfile[] | null>(
    () => generateCandidatePlanets(3)
  );
  const [muted, setMuted] = useState(false);
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [showStarMap, setShowStarMap] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [, setRecordsVersion] = useState(0);
  const [achievementToasts, setAchievementToasts] = useState<
    { def: AchievementDef; fading: boolean }[]
  >([]);
  const [hoveredChoiceIdx, setHoveredChoiceIdx] = useState<number | null>(null);
  const [archiveTab, setArchiveTab] = useState<ArchiveTab>('graveyard');
  const [copiedReport, setCopiedReport] = useState(false);

  const graveyard = getGraveyard();
  const beacons = getBeacons();
  const unlockedAchievements = getUnlockedAchievements();
  const unlockedAchievementCount = Object.keys(unlockedAchievements).length;
  const dismissIntro = () => {
    soundEngine.playTick();
    try {
      localStorage.setItem(INTRO_SEEN_STORAGE_KEY, '1');
    } catch {
      // 忽略儲存空間限制
    }
    setShowIntroModal(false);
  };

  const eraInfo = getEraInfo(gameState.signal);

  const lastAlertedEventRef = useRef<string | null>(null);
  const knownAchievementsRef = useRef<Set<string>>(
    new Set(Object.keys(getUnlockedAchievements()))
  );

  // 偵測新解鎖成就並彈出即時通知 Toast（顯示 6 秒後平滑淡出，不被後續回合切換中斷）
  useEffect(() => {
    const currentUnlocked = Object.keys(getUnlockedAchievements());
    const newlyUnlockedIds = currentUnlocked.filter(
      (id) => !knownAchievementsRef.current.has(id)
    );
    if (newlyUnlockedIds.length === 0) return;

    newlyUnlockedIds.forEach((id) => knownAchievementsRef.current.add(id));
    const defs = ACHIEVEMENT_CATALOG.filter((a) => newlyUnlockedIds.includes(a.id));
    if (defs.length === 0) return;

    setAchievementToasts((prev) => [
      ...prev,
      ...defs.map((def) => ({ def, fading: false })),
    ]);
    soundEngine.playGambleSuccess();

    window.setTimeout(() => {
      setAchievementToasts((prev) =>
        prev.map((item) =>
          newlyUnlockedIds.includes(item.def.id) ? { ...item, fading: true } : item
        )
      );
    }, 5400);

    window.setTimeout(() => {
      setAchievementToasts((prev) =>
        prev.filter((item) => !newlyUnlockedIds.includes(item.def.id))
      );
    }, 6000);
  }, [gameState]);

  // 危機事件登場時自動觸發警報音效
  useEffect(() => {
    if (gameState.status !== 'playing' || gameState.pendingOutcome) return;
    const evtId = gameState.currentEvent?.id ?? null;
    if (!evtId || evtId === lastAlertedEventRef.current) return;
    const vfx = resolveActiveVfx(gameState);
    if (vfx?.isCrisis) {
      lastAlertedEventRef.current = evtId;
      soundEngine.playCrisisAlert();
    }
  }, [gameState]);

  useEffect(() => {
    if (!gameState.pendingOutcome) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        soundEngine.playTick();
        setGameState((prev) => acknowledgeOutcome(prev));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState.pendingOutcome]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const getPlanetBgmTheme = (planet: PlanetProfile): BgmTheme => {
    const diff = getPlanetDifficultyInfo(planet);
    if (diff.label === '極限地獄') return 'hell';
    if (diff.label === '標準宜居') return 'standard';
    return 'challenge';
  };

  const currentBgmTheme = getPlanetBgmTheme(gameState.planet);
  const bgmThemeLabel =
    currentBgmTheme === 'hell'
      ? '地獄'
      : currentBgmTheme === 'standard'
        ? '宜居'
        : '挑戰';

  const toggleBgm = () => {
    if (muted) {
      setMuted(false);
      soundEngine.setMuted(false);
    }
    const next = soundEngine.toggleBgm(currentBgmTheme);
    setBgmPlaying(next);
  };

  const inferChoiceSchematic = (choice: EventChoice): SchematicType => {
    if (choice.gamble) return 'gamble_risk';
    const fx = choice.effects ?? {};
    const flags = choice.add_flags ?? [];

    if (flags.includes('ai_unleashed') || flags.includes('quantum_computing')) {
      return 'ai_quantum';
    }
    if (flags.includes('planetary_defense_grid') || flags.includes('ai_contained')) {
      return 'shield_defense';
    }
    if ((fx.ecology ?? 0) >= 8) return 'eco_restore';
    if ((fx.energy ?? 0) >= 12) return 'energy_grid';
    if ((fx.cohesion ?? 0) >= 10) return 'social_unity';
    if ((fx.signal ?? 0) < 0) return 'halt_retreat';
    return 'radio_boost';
  };

  const handleChoice = (choice: EventChoice) => {
    const nextState = resolveChoice(gameState, choice);

    if (nextState.status === 'victory') {
      soundEngine.playVictoryBeacon();
    } else if (nextState.status === 'extinct') {
      soundEngine.playExtinction();
    } else {
      const latestLog = nextState.logs[0] ?? '';
      const isDangerLow =
        nextState.energy <= 20 ||
        nextState.ecology <= 20 ||
        nextState.cohesion <= 20;

      if (latestLog.includes('【檢定成功】')) {
        soundEngine.playGambleSuccess();
      } else if (latestLog.includes('【檢定失敗】') || isDangerLow) {
        soundEngine.playCrisisAlert();
      } else {
        soundEngine.playSignalPulse(nextState.signal);
      }
    }

    setGameState(nextState);
  };

  const handleRestart = () => {
    soundEngine.playTick();
    setCopiedReport(false);
    setCandidatePlanets(generateCandidatePlanets(3));
  };

  const handleRerollCandidates = () => {
    soundEngine.playTick();
    setCandidatePlanets(generateCandidatePlanets(3));
  };

  const handleSelectCandidate = (planet: PlanetProfile) => {
    soundEngine.playSignalPulse(20);
    const nextTheme = getPlanetBgmTheme(planet);
    soundEngine.setBgmTheme(nextTheme);
    if (!muted && !soundEngine.isBgmPlaying()) {
      soundEngine.startBgm(nextTheme);
      setBgmPlaying(true);
    }
    setCopiedReport(false);
    setCandidatePlanets(null);
    setGameState(initGame(planet));
  };

  const handleCopyReport = async () => {
    const unlockedNames = TECH_TREE.filter((t) =>
      gameState.unlockedTechs.includes(t.id)
    ).map((t) => t.name);
    const resultLabel =
      gameState.status === 'victory' ? '突破大過濾器（勝利）' : '文明訊號中斷（滅絕）';
    const text = [
      `【FERMI PARADOX // 文明觀測戰報】`,
      `行星：${gameState.planet.name}（${gameState.planet.starLabel}）`,
      `結局：${resultLabel} — ${gameState.endingTitle ?? ''}`,
      `紀元：第 ${gameState.turn} 紀元（${eraInfo.label}）`,
      `最終數值：📡 ${gameState.signal}% ｜ ⚡ ${gameState.energy}% ｜ 🌿 ${gameState.ecology}% ｜ 🤝 ${gameState.cohesion}%`,
      `研發科技（${unlockedNames.length}/${TECH_TREE.length}）：${
        unlockedNames.length > 0 ? unlockedNames.join('、') : '無'
      }`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // 忽略瀏覽器剪貼簿權限限制
    }
  };

  const handleAcknowledgeOutcome = () => {
    soundEngine.playTick();
    setGameState((prev) => acknowledgeOutcome(prev));
  };

  const handleRescan = () => {
    soundEngine.playTick();
    setGameState((prev) => rescanEvent(prev));
  };

  const handleStabilize = () => {
    soundEngine.playSignalPulse(gameState.signal);
    setGameState((prev) => emergencyStabilize(prev));
  };

  const handleSalvage = () => {
    soundEngine.playGambleSuccess();
    setGameState((prev) => salvageBlackBox(prev));
  };

  const handleUnlockTech = (techId: string) => {
    if (!canUnlockTech(gameState, techId)) return;
    soundEngine.playGambleSuccess();
    setGameState((prev) => unlockTech(prev, techId));
  };

  const handleSelectSpecies = (speciesId: SpeciesId) => {
    soundEngine.playVictoryBeacon();
    setGameState((prev) => selectSpecies(prev, speciesId));
  };

  const handleRebirth = () => {
    soundEngine.playSignalPulse(25);
    setCopiedReport(false);
    setGameState((prev) => rebirthOnPlanet(prev));
  };

  const handleRestartGenesisBranch = () => {
    soundEngine.playSignalPulse(18);
    setGameState((prev) => restartGenesisBranch(prev));
  };

  const handleClearRecords = () => {
    if (!confirmReset) {
      soundEngine.playTick();
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    soundEngine.playTick();
    clearAllRecords();
    knownAchievementsRef.current.clear();
    setConfirmReset(false);
    setRecordsVersion((v) => v + 1);
  };

  const fallbackChoices: EventChoice[] = [
    {
      label: '穩健推進射電陣列建設',
      hint: '穩定增加訊號進度，但會消耗較多能源、生態與社會耐心',
      effects: { signal: 10, energy: -10, ecology: -7, cohesion: -3 },
      log: '工程團隊按部就班擴建深空天線陣列，訊號發射功率穩步提升，但資源負荷顯著增加。',
    },
    {
      label: '全域休養生息與生態修復',
      hint: '恢復能源與生態穩定度，但深空訊號進度略微倒退',
      effects: { signal: -4, energy: 9, ecology: 8, cohesion: 4 },
      log: '各國簽署資源配給協議並暫緩深空維護，社會緊張局勢與環境指標獲得緩解。',
    },
  ];

  const rawChoices = gameState.currentEvent
    ? gameState.currentEvent.choices
    : fallbackChoices;
  const activeChoices = getAvailableChoices(gameState, rawChoices);

  // 鍵盤快捷鍵 1~4 選擇決策或物種
  useEffect(() => {
    if (
      gameState.status !== 'playing' ||
      gameState.pendingOutcome ||
      candidatePlanets ||
      showStarMap ||
      showManual
    ) {
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const num = Number(e.key);
      if (!Number.isInteger(num) || num < 1 || num > 4) return;
      const idx = num - 1;

      if (gameState.phase === 'species_select') {
        if (!hasSapiencePotential(gameState)) return;
        const sp = getAvailableSpecies(gameState)[idx];
        if (sp) {
          e.preventDefault();
          soundEngine.playVictoryBeacon();
          setGameState((prev) => selectSpecies(prev, sp.id));
        }
        return;
      }

      const choice = activeChoices[idx];
      if (choice) {
        e.preventDefault();
        setHoveredChoiceIdx(null);
        handleChoice(choice);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const hoveredChoice =
    hoveredChoiceIdx !== null && !gameState.pendingOutcome && gameState.status === 'playing'
      ? activeChoices[hoveredChoiceIdx]
      : undefined;

  const getStatPreview = (stat: keyof StatDeltas): 'certain' | 'gamble' | null => {
    if (!hoveredChoice) return null;
    if (hoveredChoice.gamble) {
      const s = hoveredChoice.gamble.on_success.effects[stat] ?? 0;
      const f = hoveredChoice.gamble.on_failure.effects[stat] ?? 0;
      return s !== 0 || f !== 0 ? 'gamble' : null;
    }
    const val = hoveredChoice.effects?.[stat] ?? 0;
    return val !== 0 ? 'certain' : null;
  };

  const statPreviews: Record<keyof StatDeltas, 'certain' | 'gamble' | null> = {
    signal: getStatPreview('signal'),
    energy: getStatPreview('energy'),
    ecology: getStatPreview('ecology'),
    cohesion: getStatPreview('cohesion'),
  };

  return (
    <div className="fermi-container" style={styles.container}>
      <div style={styles.wrapper}>
        {/* 頂部艦橋指揮列 */}
        <header className="fermi-header" style={styles.header}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={styles.badge}>
              {gameState.phase === 'genesis'
                ? `GENESIS_${gameState.genesisStep}/${GENESIS_TOTAL_STEPS} // 生命演化與早期過濾器`
                : gameState.phase === 'species_select'
                  ? 'SPECIES_DIVERGENCE // 智慧物種演化抉擇'
                  : `ORBITAL COMMAND // ${eraInfo.code} · ${eraInfo.label}`}
            </div>
            <h1 className="fermi-header-title" style={styles.title}>
              {gameState.planet.name}
              {gameState.rebirthCount > 0 && (
                <span style={styles.rebirthTag}>
                  🔄 第 {gameState.rebirthCount} 次輪迴
                </span>
              )}
              <span style={styles.starTag}>{gameState.planet.starLabel}</span>
              <span style={styles.starTag}>{gameState.planet.planetTypeLabel}</span>
              <span style={styles.starTag}>{gameState.planet.galaxySector}</span>
            </h1>
            <p style={styles.subtitle}>{gameState.planet.traitDescription}</p>
          </div>

          <div className="fermi-header-actions" style={styles.headerRight}>
            {/* 狀態列：迷你星圖、研究點數與紀元 */}
            <div className="fermi-header-status" style={styles.headerStatusRow}>
              <MiniGalaxyRadar
                gameState={gameState}
                beacons={beacons}
                graveyard={graveyard}
                onClick={() => setShowStarMap(true)}
              />
              {gameState.phase === 'civilization' && (
                <div style={styles.rpHudChip}>
                  🧪 <span>{gameState.researchPoints}</span> RP
                </div>
              )}
              <div className="fermi-turn-box" style={styles.turnBox}>
                <div style={styles.turnLabel}>EPOCH // 紀元</div>
                <div className="fermi-turn-value" style={styles.turnValue}>
                  {String(gameState.turn).padStart(3, '0')}
                </div>
              </div>
            </div>

            {/* 功能工具列：目標、知識庫、音效 */}
            <div className="fermi-header-toolbar" style={styles.headerToolbar}>
              <button onClick={handleRestart} style={styles.muteBtn} title="重新掃描 3 顆候選行星">
                🛰️ 切換目標
              </button>
              <button
                onClick={() => {
                  soundEngine.playTick();
                  setShowFermiInfo(true);
                }}
                style={styles.muteBtn}
                title="了解費米悖論與大過濾器"
              >
                🌌 費米悖論
              </button>
              <button
                onClick={() => {
                  soundEngine.playTick();
                  setShowManual(true);
                }}
                style={styles.muteBtn}
                title="查看觀測站操作手冊與快捷鍵"
              >
                📖 規則
              </button>
              <button
                onClick={toggleBgm}
                style={{
                  ...styles.muteBtn,
                  borderColor: bgmPlaying && !muted ? '#38bdf8' : '#1e293b',
                  color: bgmPlaying && !muted ? '#7dd3fc' : '#94a3b8',
                }}
                title="切換星際效應風格管風琴／極簡琶音背景配樂"
              >
                {bgmPlaying && !muted ? `🎵 ${bgmThemeLabel}` : '🎵 BGM 關'}
              </button>
              <button onClick={toggleMute} style={styles.muteBtn} title="開啟或靜音遙測音效">
                {muted ? '🔇 靜音' : '🔊 音效'}
              </button>
            </div>
          </div>
        </header>

        {/* 主艦橋雙欄佈局：左側等高星球視窗 ｜ 右側儀表板＋決策終端 */}
        <div style={styles.commandDeckGrid}>
          <div style={styles.leftDeck}>
            {/* 宇宙視角與行星即時狀態畫布（自動等高貼齊右側） */}
            <PlanetViewport gameState={gameState} />
          </div>

          <div style={styles.rightDeck}>
            {/* 4 大核心數值直觀儀表板（位於文明發展週期上方） */}
            <TelemetryStats gameState={gameState} previews={statPreviews} />

        {/* 主互動區：回合結算揭曉 OR 進行中事件 OR 結局結算 */}
        {gameState.pendingOutcome ? (
          <main
            style={{
              ...styles.card,
              borderColor: gameState.pendingOutcome.isGamble
                ? gameState.pendingOutcome.gambleSuccess
                  ? '#4ade80'
                  : '#ef4444'
                : '#38bdf8',
            }}
          >
            <div
              style={{
                ...styles.eventStage,
                color: gameState.pendingOutcome.isGamble
                  ? gameState.pendingOutcome.gambleSuccess
                    ? '#4ade80'
                    : '#f87171'
                  : '#38bdf8',
              }}
            >
              {gameState.pendingOutcome.isGamble
                ? gameState.pendingOutcome.gambleSuccess
                  ? '🎲 GAMBLE_SUCCESS // 高風險檢定成功'
                  : '🎲 GAMBLE_FAILED // 高風險檢定失敗'
                : '▸ TURN_RESOLVED // 紀元決策結算'}
            </div>

            <h2 style={styles.eventTitle}>{gameState.pendingOutcome.choiceLabel}</h2>
            <p style={styles.eventDesc}>{gameState.pendingOutcome.log}</p>

            {/* 本回合數值變化摘要 */}
            <div style={styles.deltaRow}>
              {(() => {
                const isGenesisOutcome =
                  (gameState.pendingOutcome.eventId?.startsWith('evt_genesis_') ||
                    gameState.pendingOutcome.eventId?.startsWith('evt_tax_')) ??
                  false;
                return (
                  <>
                    <DeltaPill
                      icon={isGenesisOutcome ? '🧬' : '📡'}
                      label={isGenesisOutcome ? '生機' : '訊號'}
                      value={gameState.pendingOutcome.deltas.signal}
                    />
                    <DeltaPill
                      icon={isGenesisOutcome ? '🌋' : '⚡'}
                      label={isGenesisOutcome ? '化學能' : '能源'}
                      value={gameState.pendingOutcome.deltas.energy}
                    />
                    <DeltaPill
                      icon={isGenesisOutcome ? '🌊' : '🌿'}
                      label={isGenesisOutcome ? '環境' : '生態'}
                      value={gameState.pendingOutcome.deltas.ecology}
                    />
                    <DeltaPill
                      icon={isGenesisOutcome ? '🦠' : '🤝'}
                      label={isGenesisOutcome ? '韌性' : '凝聚'}
                      value={gameState.pendingOutcome.deltas.cohesion}
                    />
                  </>
                );
              })()}
            </div>

            {gameState.pendingOutcome.gambleRateInfo &&
              gameState.pendingOutcome.gambleRateInfo.modifiers.length > 0 && (
                <div style={styles.passiveSummary}>
                  檢定修正：實際成功率{' '}
                  {Math.round(gameState.pendingOutcome.gambleRateInfo.finalRate * 100)}%（基礎{' '}
                  {Math.round(gameState.pendingOutcome.gambleRateInfo.baseRate * 100)}% ｜{' '}
                  {gameState.pendingOutcome.gambleRateInfo.modifiers.join('、')}）
                </div>
              )}

            {gameState.pendingOutcome.passiveNotes.length > 0 && (
              <div style={styles.passiveSummary}>
                被動演化：{gameState.pendingOutcome.passiveNotes.join(' · ')}
              </div>
            )}

            {gameState.pendingOutcome.lostTechNames &&
              gameState.pendingOutcome.lostTechNames.length > 0 && (
                <div style={styles.lostTechBanner}>
                  ⚠️ 科技倒退／設施摧毀：失去【
                  {gameState.pendingOutcome.lostTechNames.join('、')}】
                </div>
              )}

            {gameState.pendingOutcome.eraAdvancedTo && (
              <div style={styles.eraAdvanceBanner}>
                ✨ 文明躍遷至【{gameState.pendingOutcome.eraAdvancedTo.label}】—{' '}
                {gameState.pendingOutcome.eraAdvancedTo.subtitle}
              </div>
            )}

            <button onClick={handleAcknowledgeOutcome} style={styles.continueBtn}>
              {gameState.status === 'playing'
                ? '繼續下一紀元 ▸ (Enter)'
                : '查看文明終局報告 ▸ (Enter)'}
            </button>
          </main>
        ) : gameState.status === 'playing' && gameState.phase === 'species_select' ? (
          hasSapiencePotential(gameState) ? (
            <main style={{ ...styles.card, borderColor: '#4ade80' }}>
              <div style={{ ...styles.eventStage, color: '#4ade80' }}>
                EVOLUTION_MILESTONE // 選擇主導這顆星球的智慧物種
              </div>
              <h2 style={styles.eventTitle}>智慧火種即將點燃：決定演化終極贏家</h2>
              <p style={styles.eventDesc}>
                原始生物圈已成功跨越早期考驗並累積足夠的神經複雜度。請選擇最終掌握工具與語言、並將建立太空文明的智慧物種：
              </p>

              <div style={styles.choicesList}>
                {getAvailableSpecies(gameState).map((sp, idx) => (
                  <button
                    key={sp.id}
                    onClick={() => handleSelectSpecies(sp.id)}
                    onMouseEnter={() => soundEngine.playTick()}
                    style={{
                      ...styles.choiceBtn,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      borderColor: '#334155',
                    }}
                  >
                    <span style={{ fontSize: '28px', flexShrink: 0 }}>{sp.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ ...styles.choiceLabel, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={styles.keycapBadge}>{idx + 1}</span>
                        <span>{sp.name}</span>
                        {sp.taxonomy && (
                          <span
                            style={{
                              fontSize: '11px',
                              color: '#38bdf8',
                              backgroundColor: 'rgba(56, 189, 248, 0.12)',
                              border: '1px solid rgba(56, 189, 248, 0.3)',
                              borderRadius: '4px',
                              padding: '1px 6px',
                              fontWeight: 500,
                            }}
                          >
                            {sp.taxonomy}
                          </span>
                        )}
                      </div>
                      <div style={styles.choiceHint}>{sp.tagline}</div>
                      <div style={{ fontSize: '12px', color: '#4ade80', marginTop: '3px' }}>
                        {sp.traitDescription}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </main>
          ) : (
            <main style={{ ...styles.card, borderColor: '#f59e0b' }}>
              <div style={{ ...styles.eventStage, color: '#f59e0b' }}>
                EVOLUTION_BRANCH // 非智慧原生生態定型
              </div>
              <h2 style={styles.eventTitle}>演化分歧：未能誕生智慧物種</h2>
              <p style={styles.eventDesc}>
                在過去 {GENESIS_TOTAL_STEPS} 個地質階段中，這顆星球的生命偏向了本能防禦與物理適應（如巨型節肢動物或深海掠食獸），雖然成功繁衍了數千萬年，卻未能跨過抽象語言與神經奇點——因此目前沒有任何可建立星際文明的智慧物種選項。
              </p>
              <div style={styles.passiveSummary}>
                提示：在生命起源階段多選擇能推進「神經網路、RNA 複製與主動演化」的選項，將更容易跨過智慧門檻。
              </div>
              <button onClick={handleRestartGenesisBranch} style={styles.continueBtn}>
                🔄 歷經數千萬年更迭，重新演化新的生命分支 ▸
              </button>
            </main>
          )
        ) : gameState.status === 'playing' ? (
          <main style={styles.card}>
            <div style={styles.eventHeaderRow}>
              <div style={styles.eventStage}>
                {gameState.phase === 'genesis'
                  ? `GENESIS_${gameState.genesisStep}/${GENESIS_TOTAL_STEPS} // 生命演化`
                  : `STAGE // ${
                      gameState.currentEvent
                        ? gameState.currentEvent.stage.toUpperCase()
                        : 'ROUTINE_DEVELOPMENT'
                    }`}
              </div>

              {/* 主動戰術指令列（文明建立後開放） */}
              {gameState.phase === 'civilization' && (
                <div style={styles.tacticalBar}>
                <button
                  onClick={handleRescan}
                  disabled={gameState.rescanCharges <= 0}
                  style={{
                    ...styles.tacticalBtn,
                    opacity: gameState.rescanCharges <= 0 ? 0.45 : 1,
                    cursor: gameState.rescanCharges <= 0 ? 'not-allowed' : 'pointer',
                  }}
                  title="重新校準深空望遠鏡，更換本回合事件卡"
                >
                  📡 重調扇區 ({gameState.rescanCharges})
                </button>
                <button
                  onClick={handleStabilize}
                  disabled={gameState.stabilizeCharges <= 0 || gameState.energy <= 12}
                  style={{
                    ...styles.tacticalBtn,
                    opacity:
                      gameState.stabilizeCharges <= 0 || gameState.energy <= 12 ? 0.45 : 1,
                    cursor:
                      gameState.stabilizeCharges <= 0 || gameState.energy <= 12
                        ? 'not-allowed'
                        : 'pointer',
                  }}
                  title="消耗 12% 能源，緊急恢復 12% 凝聚與 8% 生態"
                >
                  🛡️ 緊急維穩 ({gameState.stabilizeCharges})
                </button>
                {gameState.salvageAvailable && (
                  <button
                    onClick={handleSalvage}
                    style={{
                      ...styles.tacticalBtn,
                      borderColor: '#a855f7',
                      color: '#e9d5ff',
                    }}
                    title="解析前代文明殘骸或深空燈塔，繼承一項技術與訊號進度"
                  >
                    🛰️ 打撈前代黑盒子
                  </button>
                )}
              </div>
              )}
            </div>

            <h2 style={styles.eventTitle}>
              {gameState.currentEvent
                ? gameState.currentEvent.title
                : '例行文明發展週期'}
            </h2>
            <p style={styles.eventDesc}>
              {gameState.currentEvent
                ? gameState.currentEvent.description
                : '深空觀測站暫無異常警報，請決定本紀元的資源分配方向。'}
            </p>

            <div style={styles.choicesList}>
              {activeChoices.map((choice, idx) => {
                const isHovered = hoveredChoiceIdx === idx;
                const isTechChoice = Boolean(
                  choice.required_techs && choice.required_techs.length > 0
                );
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      setHoveredChoiceIdx(null);
                      handleChoice(choice);
                    }}
                    style={{
                      ...styles.choiceBtn,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      borderColor: isHovered
                        ? isTechChoice
                          ? '#facc15'
                          : '#38bdf8'
                        : isTechChoice
                          ? 'rgba(250, 204, 21, 0.55)'
                          : '#334155',
                      backgroundColor: isHovered
                        ? '#1e293b'
                        : isTechChoice
                          ? 'rgba(250, 204, 21, 0.06)'
                          : '#0f172a',
                    }}
                    onMouseEnter={() => {
                      soundEngine.playTick();
                      setHoveredChoiceIdx(idx);
                    }}
                    onMouseLeave={() => setHoveredChoiceIdx(null)}
                  >
                    {/* 左側動態程式碼示意圖 */}
                    <ChoiceSchematic
                      type={inferChoiceSchematic(choice)}
                      isHovered={isHovered}
                    />

                    {/* 右側文字說明 */}
                    <div style={{ flex: 1 }}>
                      <div style={styles.choiceLabel}>
                        <span style={styles.keycapBadge}>{idx + 1}</span>
                        {isTechChoice && (
                          <span style={styles.techChoiceBadge}>⚡ 科技專屬</span>
                        )}
                        {choice.gamble ? '🎲 ' : '▸ '}
                        {choice.label}
                      </div>
                      <div style={styles.choiceHint}>{choice.hint}</div>
                      {choice.gamble &&
                        (() => {
                          const rate = getEffectiveGambleRate(
                            gameState,
                            gameState.currentEvent,
                            choice
                          );
                          if (!rate || rate.modifiers.length === 0) return null;
                          return (
                            <div style={styles.gambleModHint}>
                              科技修正後成功率：{Math.round(rate.finalRate * 100)}%（
                              {rate.modifiers.join('、')}）
                            </div>
                          );
                        })()}
                    </div>
                  </button>
                );
              })}
            </div>
          </main>
        ) : (
          <main
            style={{
              ...styles.card,
              borderColor:
                gameState.status === 'victory' ? '#38bdf8' : '#ef4444',
            }}
          >
            <div
              style={{
                ...styles.eventStage,
                color: gameState.status === 'victory' ? '#38bdf8' : '#f87171',
              }}
            >
              {gameState.status === 'victory'
                ? 'SIGNAL TRANSMITTED // 突破大過濾器'
                : 'GREAT FILTER // 文明訊號中斷'}
            </div>
            <h2 style={styles.eventTitle}>{gameState.endingTitle}</h2>
            <p style={styles.eventDesc}>{gameState.endingReason}</p>

            {gameState.status === 'victory' && (
              <blockquote style={styles.broadcastQuoteBox}>
                <div style={styles.quoteLabel}>DEEP SPACE BROADCAST // 深空廣播原話</div>
                {getBroadcastQuote(gameState)}
              </blockquote>
            )}

            {/* 終局文明履歷結算卡 */}
            <div style={styles.reportCard}>
              <div style={styles.reportTitle}>CIVILIZATION DOSSIER // 文明履歷結算卡</div>
              <div style={styles.reportGrid}>
                <div style={styles.reportCell}>
                  <span style={styles.reportLabel}>觀測行星</span>
                  <strong style={styles.reportValue}>
                    {gameState.planet.name} ({gameState.planet.starLabel})
                  </strong>
                </div>
                <div style={styles.reportCell}>
                  <span style={styles.reportLabel}>歷經紀元與時代</span>
                  <strong style={styles.reportValue}>
                    第 {gameState.turn} 紀元 · {eraInfo.label}
                  </strong>
                </div>
                <div style={styles.reportCell}>
                  <span style={styles.reportLabel}>最終核心指標</span>
                  <strong style={styles.reportValue}>
                    📡 {gameState.signal}% ｜ ⚡ {gameState.energy}% ｜ 🌿{' '}
                    {gameState.ecology}% ｜ 🤝 {gameState.cohesion}%
                  </strong>
                </div>
                <div style={styles.reportCell}>
                  <span style={styles.reportLabel}>
                    已解鎖科技 ({gameState.unlockedTechs.length}/{TECH_TREE.length})
                  </span>
                  <div style={styles.reportTechs}>
                    {gameState.unlockedTechs.length === 0 ? (
                      <span style={{ color: '#64748b', fontSize: '12px' }}>無研發科技</span>
                    ) : (
                      TECH_TREE.filter((t) => gameState.unlockedTechs.includes(t.id)).map(
                        (t) => (
                          <span key={t.id} style={styles.reportTechPill}>
                            {t.name}
                          </span>
                        )
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div style={styles.endingActions}>
              {canRebirthOnPlanet(gameState) && (
                <button onClick={handleRebirth} style={styles.rebirthBtn}>
                  🌱 在此星球重新孕育新生命（保留遺跡）
                </button>
              )}
              <button onClick={handleRestart} style={styles.restartBtn}>
                ↻ 觀測下一顆隨機行星
              </button>
              <button onClick={handleCopyReport} style={styles.copyReportBtn}>
                {copiedReport ? '✓ 已複製戰報' : '📋 複製文明戰報'}
              </button>
            </div>
          </main>
        )}
          </div>
        </div>

        {/* 世紀帝國風格：文明科技樹（建立文明後解鎖） */}
        {gameState.phase === 'civilization' && (
          <TechTreePanel gameState={gameState} onUnlockTech={handleUnlockTech} />
        )}

        {/* 底部終端機日誌與宇宙墓碑 */}
        <div style={styles.bottomGrid}>
          <section style={styles.logBox}>
            <div style={styles.sectionHeader}>TERMINAL LOGS // 觀測日誌</div>
            <div style={styles.logList}>
              {gameState.logs.map((entry, idx) => (
                <div
                  key={idx}
                  style={{
                    ...styles.logItem,
                    color: idx === 0 ? '#f8fafc' : '#94a3b8',
                  }}
                >
                  {entry}
                </div>
              ))}
            </div>
          </section>

          <section style={styles.logBox}>
            <div style={styles.archiveHeaderRow}>
              <button
                onClick={() => setArchiveTab('graveyard')}
                style={{
                  ...styles.tabBtn,
                  color: archiveTab === 'graveyard' ? '#f8fafc' : '#64748b',
                  borderBottomColor:
                    archiveTab === 'graveyard' ? '#f87171' : 'transparent',
                }}
              >
                🪦 宇宙墓碑 ({graveyard.length})
              </button>
              <button
                onClick={() => setArchiveTab('beacons')}
                style={{
                  ...styles.tabBtn,
                  color: archiveTab === 'beacons' ? '#f8fafc' : '#64748b',
                  borderBottomColor:
                    archiveTab === 'beacons' ? '#38bdf8' : 'transparent',
                }}
              >
                🗼 深空燈塔 ({beacons.length})
              </button>
              <button
                onClick={() => setArchiveTab('achievements')}
                style={{
                  ...styles.tabBtn,
                  color: archiveTab === 'achievements' ? '#f8fafc' : '#64748b',
                  borderBottomColor:
                    archiveTab === 'achievements' ? '#facc15' : 'transparent',
                }}
              >
                🏆 成就 ({unlockedAchievementCount}/{ACHIEVEMENT_CATALOG.length})
              </button>
              <button
                onClick={handleClearRecords}
                style={{
                  ...styles.resetRecordsBtn,
                  borderColor: confirmReset ? '#ef4444' : '#334155',
                  color: confirmReset ? '#fca5a5' : '#64748b',
                }}
                title="清除所有宇宙墓碑、深空燈塔與成就紀錄"
              >
                {confirmReset ? '⚠️ 確定清除？' : '🗑️ 清除紀錄'}
              </button>
            </div>

            {archiveTab === 'graveyard' ? (
              graveyard.length === 0 ? (
                <div style={styles.emptyText}>尚無毀滅文明殘骸紀錄。</div>
              ) : (
                <div style={styles.logList}>
                  {graveyard.map((item, idx) => (
                    <div key={idx} style={styles.graveItem}>
                      <strong>{item.planetName}</strong>（撐過 {item.turnReached}{' '}
                      紀元 / 訊號 {item.signalReached}%）
                      <div style={{ color: '#f87171', fontSize: '12px' }}>
                        死因：{item.causeOfDeath}
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : archiveTab === 'beacons' ? (
              beacons.length === 0 ? (
                <div style={styles.emptyText}>
                  尚未點亮任何深空燈塔。將訊號推升至 100% 即可登錄銀河圖鑑。
                </div>
              ) : (
                <div style={styles.logList}>
                  {beacons.map((item, idx) => (
                    <div key={idx} style={styles.graveItem}>
                      <strong style={{ color: '#38bdf8' }}>{item.planetName}</strong>（
                      {item.starLabel} · 第 {item.turnReached} 紀元點亮）
                      <div style={{ color: '#86efac', fontSize: '12px' }}>
                        遺產特徵：{item.flags.slice(0, 4).join(', ') || '基礎射電文明'}
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div style={styles.achievementGrid}>
                {ACHIEVEMENT_CATALOG.map((ach) => {
                  const isUnlocked = Boolean(unlockedAchievements[ach.id]);
                  const progress = getAchievementProgress(ach.id);
                  return (
                    <div
                      key={ach.id}
                      style={{
                        ...styles.achievementItem,
                        borderColor: isUnlocked ? 'rgba(250, 204, 21, 0.45)' : '#1e293b',
                        opacity: isUnlocked ? 1 : 0.72,
                      }}
                    >
                      <span style={{ fontSize: '18px' }}>{ach.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div
                          style={{
                            fontSize: '12px',
                            fontWeight: 'bold',
                            color: isUnlocked ? '#fde047' : '#cbd5e1',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <span>
                            {ach.title} {isUnlocked ? '✓' : ''}
                          </span>
                          {progress && (
                            <span style={{ fontSize: '10px', color: isUnlocked ? '#4ade80' : '#38bdf8' }}>
                              {progress.label}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                          {ach.description}
                        </div>
                        {progress && !isUnlocked && (
                          <div style={{ marginTop: '4px' }}>
                            <div
                              style={{
                                height: '4px',
                                borderRadius: '2px',
                                backgroundColor: '#1e293b',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${Math.round((progress.current / progress.target) * 100)}%`,
                                  height: '100%',
                                  backgroundColor: '#38bdf8',
                                }}
                              />
                            </div>
                            {progress.missingIcons && progress.missingIcons.length > 0 && (
                              <div style={{ fontSize: '10px', color: '#64748b', marginTop: '2px' }}>
                                尚缺：{progress.missingIcons.join('、')}
                              </div>
                            )}
                          </div>
                        )}
                        {!isUnlocked && ach.hint && (
                          <div style={{ fontSize: '10px', color: '#7dd3fc', marginTop: '3px' }}>
                            💡 {ach.hint}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* 第一次進入遊戲：世界觀導言彈窗（選擇星球前顯示） */}
      {showIntroModal && (
        <div style={styles.modalBackdrop}>
          <div className="fermi-modal-card" style={{ ...styles.manualCard, maxWidth: '640px', textAlign: 'center', padding: '34px 32px' }}>
            <div style={{ ...styles.badge, marginBottom: '12px' }}>
              DEEP SPACE OBSERVATORY // 費米悖論觀測計畫
            </div>
            <h2 style={{ fontSize: '26px', margin: '0 0 18px', color: '#f8fafc', letterSpacing: '1px' }}>
              寂靜的星空
            </h2>
            <p
              style={{
                fontSize: '16px',
                lineHeight: 1.85,
                color: '#e2e8f0',
                margin: '0 0 26px',
                padding: '18px 20px',
                backgroundColor: 'rgba(15, 23, 42, 0.75)',
                border: '1px solid rgba(56, 189, 248, 0.28)',
                borderRadius: '10px',
              }}
            >
              宇宙有上千億顆恆星，為什麼夜空卻寂靜無聲？從原始生命萌芽開始，你能活過所有天災與自我毀滅，向深空送出第一道『我們在這裡』的訊號嗎？
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  soundEngine.playTick();
                  setShowFermiInfo(true);
                }}
                style={{
                  ...styles.rerollBtn,
                  borderColor: '#334155',
                  color: '#cbd5e1',
                }}
              >
                ？什麼是費米悖論
              </button>
              <button
                onClick={dismissIntro}
                style={{
                  ...styles.rerollBtn,
                  backgroundColor: 'rgba(56, 189, 248, 0.18)',
                  borderColor: '#38bdf8',
                  color: '#f8fafc',
                  fontWeight: 'bold',
                  padding: '10px 22px',
                }}
              >
                開始掃描候選行星 ▸
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 開局 / 重開：三選一候選行星掃描視窗 */}
      {!showIntroModal && candidatePlanets && (
        <div style={styles.modalBackdrop}>
          <div className="fermi-modal-card" style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <div>
                <div style={styles.badge}>DEEP SPACE SCANNER // 候選行星鎖定</div>
                <h2 style={styles.modalTitle}>選擇要觀測與引導的文明行星</h2>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={() => {
                    soundEngine.playTick();
                    setShowFermiInfo(true);
                  }}
                  style={styles.rerollBtn}
                >
                  ？什麼是費米悖論
                </button>
                <button onClick={handleRerollCandidates} style={styles.rerollBtn}>
                  ↻ 重新掃描 3 顆行星
                </button>
              </div>
            </div>

            <div style={styles.candidateGrid}>
              {candidatePlanets.map((planet) => {
                const diff = getPlanetDifficultyInfo(planet);
                return (
                  <button
                    key={planet.name}
                    onClick={() => handleSelectCandidate(planet)}
                    style={styles.candidateCard}
                  >
                    <div style={styles.candidateTop}>
                      <strong style={{ fontSize: '16px', color: '#f8fafc' }}>
                        {planet.name}
                      </strong>
                      <span
                        style={{
                          ...styles.diffBadge,
                          color: diff.color,
                          borderColor: diff.color,
                        }}
                      >
                        {diff.label}
                      </span>
                    </div>

                    <div style={styles.candidateMeta}>
                      <span>✨ {planet.starLabel}</span>
                      <span>🌍 {planet.planetTypeLabel}</span>
                      <span
                        style={{
                          color: planet.onVoyagerPath ? '#d8b4fe' : '#94a3b8',
                        }}
                      >
                        🌌 {planet.galaxySector}
                      </span>
                      <span>
                        {planet.hasMoon ? '🌕 有衛星' : '🌑 無衛星'} ·{' '}
                        {planet.hasRing ? '🪐 行星環' : '無環'} · {planet.radiusEarth} R⊕
                      </span>
                    </div>

                    <p style={styles.candidateDesc}>{planet.traitDescription}</p>
                    <div style={styles.candidateCta}>鎖定此行星開始觀測 ▸</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {/* 完整銀河觀測星圖總覽 Modal */}
      {showStarMap && (
        <GalacticStarMapModal
          gameState={gameState}
          beacons={beacons}
          graveyard={graveyard}
          onClose={() => setShowStarMap(false)}
        />
      )}

      {/* ? 什麼是費米悖論 說明彈窗 */}
      {showFermiInfo && (
        <div style={{ ...styles.modalBackdrop, zIndex: 70 }} onClick={() => setShowFermiInfo(false)}>
          <div className="fermi-modal-card" style={{ ...styles.manualCard, maxWidth: '620px' }} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div>
                <div style={styles.badge}>COSMIC ARCHIVE // 費米悖論檔案</div>
                <h2 style={styles.modalTitle}>？什麼是費米悖論</h2>
              </div>
              <button onClick={() => setShowFermiInfo(false)} style={styles.rerollBtn}>
                ✕ 關閉
              </button>
            </div>

            <div style={styles.manualGrid}>
              <div style={styles.manualSection}>
                <h4 style={styles.manualHeading}>🌌 「大家都在哪裡？」</h4>
                <p style={styles.manualText}>
                  1950 年，物理學家恩里科・費米（Enrico Fermi）提出了一個令人不安的疑問：單單銀河系就有數千億顆恆星與無數類地行星，只要其中極少數演化出智慧生命，宇宙早該充滿星際訊號與外星遺跡——但至今人類觀測到的夜空卻一片死寂。這就是「費米悖論」。
                </p>
              </div>

              <div style={styles.manualSection}>
                <h4 style={styles.manualHeading}>⏳ 大過濾器（The Great Filter）</h4>
                <p style={styles.manualText}>
                  科學家猜測，從「原始生命萌芽」到「建立跨星際通訊文明」之間，存在著一道或數道極難跨過的致命門檻——小行星撞擊、恆星耀斑、氣候崩潰、資源枯竭、自我毀滅的核戰或失控 AI。多數文明都在抵達宇宙之前就先靜默熄滅了。
                </p>
              </div>

              <div style={styles.manualSection}>
                <h4 style={styles.manualHeading}>📡 你在遊戲中的任務</h4>
                <p style={styles.manualText}>
                  你將從一顆剛誕生的行星出發，帶領生命跨過演化門檻、選擇智慧物種並發展科技樹，在能源、生態與社會凝聚任何一項歸零前，將深空廣播推升至 100%，點亮銀河系中另一座「我們在這裡」的燈塔。
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ? 觀測站操作手冊 Modal */}
      {showManual && (
        <div style={styles.modalBackdrop} onClick={() => setShowManual(false)}>
          <div className="fermi-modal-card" style={styles.manualCard} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div>
                <div style={styles.badge}>OPERATOR MANUAL // 觀測站操作手冊</div>
                <h2 style={styles.modalTitle}>費米悖論：從微塵到深空信標</h2>
              </div>
              <button onClick={() => setShowManual(false)} style={styles.rerollBtn}>
                關閉 ✕
              </button>
            </div>

            <div style={styles.manualGrid}>
              <div style={styles.manualItem}>
                <strong>1. 四階段演進路線</strong>
                <p>
                  挑選目標行星 → 撐過 {GENESIS_TOTAL_STEPS} 回合「生命演化」→ 選擇主導「智慧物種」→ 建立文明並將深空訊號推升至 100% 即可點亮燈塔。
                </p>
              </div>
              <div style={styles.manualItem}>
                <strong>2. 數值牽制與科技鎖</strong>
                <p>
                  任意基礎指標歸零即滅絕。進入文明期後：凝聚 &lt;35% 會鎖定能源科技、能源 &lt;30% 鎖定高階生態、生態 &lt;30% 鎖定高階凝聚。
                </p>
              </div>
              <div style={styles.manualItem}>
                <strong>3. 預覽提示與快捷鍵</strong>
                <p>
                  滑鼠移至選項時，上方儀表板會以「● 連動」或「? 檢定」提示受影響指標。支援鍵盤 <b>1～4</b> 選取選項、<b>Enter / Space</b> 繼續下一紀元。
                </p>
              </div>
              <div style={styles.manualItem}>
                <strong>4. 地質輪迴與銀河遺產</strong>
                <p>
                  若非能源枯竭或遭光粒摧毀，滅絕後可於原行星重孕新生命並繼承史前遺跡（+1 RP）。點擊頂部迷你星圖可檢視所有燈塔連線與「黯淡藍點」。
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 成就解鎖即時浮動通知 Toast */}
      {achievementToasts.length > 0 && (
        <div className="fermi-toast-stack" style={styles.toastStack}>
          {achievementToasts.map(({ def, fading }) => (
            <div
              key={def.id}
              className="fermi-toast-card"
              style={{
                ...styles.toastCard,
                opacity: fading ? 0 : 1,
                transform: fading ? 'translateY(-8px)' : 'translateY(0)',
                transition: 'opacity 0.6s ease, transform 0.6s ease',
              }}
            >
              <span style={{ fontSize: '22px' }}>{def.icon}</span>
              <div>
                <div style={styles.toastTag}>🏆 成就解鎖</div>
                <div style={styles.toastTitle}>{def.title}</div>
                <div style={styles.toastDesc}>{def.description}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DeltaPill({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: number;
}) {
  const color =
    value > 0 ? '#4ade80' : value < 0 ? '#f87171' : '#64748b';
  const formatted = value > 0 ? `+${value}` : `${value}`;
  return (
    <div style={{ ...styles.deltaPill, borderColor: value === 0 ? '#1e293b' : color }}>
      <span>{icon} {label}</span>
      <strong style={{ color }}>{formatted}</strong>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#020617',
    backgroundImage:
      'radial-gradient(circle at 18% 8%, rgba(56, 189, 248, 0.08), transparent 38%), radial-gradient(circle at 82% 14%, rgba(168, 85, 247, 0.07), transparent 36%)',
    color: '#e2e8f0',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    padding: '20px 18px',
    boxSizing: 'border-box',
  },
  wrapper: {
    maxWidth: '1440px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  commandDeckGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 440px), 1fr))',
    gap: '16px',
    alignItems: 'stretch',
  },
  leftDeck: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
  },
  rightDeck: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    minWidth: 0,
  },
  rpHudChip: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    border: '1px solid rgba(56, 189, 248, 0.4)',
    color: '#7dd3fc',
    borderRadius: '8px',
    padding: '9px 12px',
    fontSize: '13px',
    fontWeight: 'bold',
  },
  tagsPanel: {
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    border: '1px solid #1e293b',
    borderRadius: '10px',
    padding: '10px 12px',
  },
  tagsPanelTitle: {
    fontSize: '10px',
    color: '#64748b',
    letterSpacing: '0.08em',
    marginBottom: '6px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottom: '1px solid #1e293b',
    paddingBottom: '16px',
    gap: '16px',
    flexWrap: 'wrap',
  },
  headerRight: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '8px',
  },
  headerStatusRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '10px',
    flexWrap: 'wrap',
  },
  headerToolbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '6px',
    flexWrap: 'wrap',
  },
  muteBtn: {
    backgroundColor: '#0f172a',
    color: '#94a3b8',
    border: '1px solid #1e293b',
    borderRadius: '8px',
    padding: '10px 12px',
    cursor: 'pointer',
    fontSize: '12px',
  },
  badge: {
    fontSize: '12px',
    color: '#38bdf8',
    letterSpacing: '0.1em',
    marginBottom: '6px',
  },
  title: {
    margin: 0,
    fontSize: '26px',
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    color: '#f8fafc',
  },
  starTag: {
    fontSize: '13px',
    fontWeight: 'normal',
    backgroundColor: '#1e293b',
    color: '#94a3b8',
    padding: '3px 10px',
    borderRadius: '999px',
    border: '1px solid #334155',
  },
  subtitle: {
    margin: '8px 0 0',
    fontSize: '14px',
    color: '#94a3b8',
  },
  tagsRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginTop: '12px',
  },
  turnBox: {
    textAlign: 'right',
    backgroundColor: '#0f172a',
    padding: '10px 16px',
    borderRadius: '8px',
    border: '1px solid #1e293b',
  },
  turnLabel: {
    fontSize: '11px',
    color: '#64748b',
  },
  turnValue: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#f8fafc',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))',
    gap: '12px',
  },
  statCard: {
    backgroundColor: '#0f172a',
    border: '1px solid #1e293b',
    borderRadius: '8px',
    padding: '12px 14px',
  },
  statHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '13px',
    marginBottom: '8px',
  },
  statLabel: {
    color: '#cbd5e1',
  },
  statValue: {
    fontWeight: 'bold',
  },
  barTrack: {
    width: '100%',
    height: '6px',
    backgroundColor: '#1e293b',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    transition: 'width 0.3s ease',
  },
  card: {
    backgroundColor: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '12px',
    padding: '24px',
    minHeight: '420px',
    display: 'flex',
    flexDirection: 'column',
    boxSizing: 'border-box',
  },
  eventStage: {
    fontSize: '12px',
    color: '#f59e0b',
    letterSpacing: '0.08em',
    marginBottom: '8px',
  },
  eventTitle: {
    margin: '0 0 12px',
    fontSize: '20px',
    color: '#f8fafc',
  },
  eventDesc: {
    margin: '0 0 20px',
    fontSize: '15px',
    lineHeight: 1.6,
    color: '#cbd5e1',
  },
  choicesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  choiceBtn: {
    textAlign: 'left',
    backgroundColor: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '14px 16px',
    cursor: 'pointer',
    color: '#f8fafc',
    transition: 'all 0.15s ease',
  },
  choiceLabel: {
    fontSize: '15px',
    fontWeight: 'bold',
    marginBottom: '4px',
  },
  choiceHint: {
    fontSize: '13px',
    color: '#94a3b8',
  },
  restartBtn: {
    backgroundColor: '#38bdf8',
    color: '#020617',
    border: 'none',
    borderRadius: '8px',
    padding: '12px 20px',
    fontSize: '15px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  bottomGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
    gap: '16px',
  },
  logBox: {
    backgroundColor: '#0f172a',
    border: '1px solid #1e293b',
    borderRadius: '8px',
    padding: '16px',
    maxHeight: '240px',
    overflowY: 'auto',
  },
  sectionHeader: {
    fontSize: '12px',
    color: '#64748b',
    marginBottom: '12px',
    letterSpacing: '0.08em',
  },
  logList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    fontSize: '13px',
    lineHeight: 1.5,
  },
  logItem: {
    borderBottom: '1px solid #1e293b',
    paddingBottom: '6px',
  },
  graveItem: {
    borderBottom: '1px solid #1e293b',
    paddingBottom: '6px',
    color: '#cbd5e1',
  },
  emptyText: {
    fontSize: '13px',
    color: '#475569',
  },
  passiveTagNote: {
    marginLeft: '6px',
    fontSize: '11px',
    opacity: 0.85,
  },
  previewDot: {
    fontWeight: 'bold',
    marginLeft: '4px',
  },
  deltaRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    marginBottom: '16px',
  },
  deltaPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    padding: '6px 12px',
    borderRadius: '8px',
    backgroundColor: '#020617',
    border: '1px solid #1e293b',
  },
  passiveSummary: {
    fontSize: '12px',
    color: '#94a3b8',
    marginBottom: '14px',
    padding: '8px 12px',
    backgroundColor: '#020617',
    borderRadius: '6px',
    border: '1px solid #1e293b',
  },
  eraAdvanceBanner: {
    fontSize: '13px',
    color: '#fde68a',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    border: '1px solid rgba(245, 158, 11, 0.4)',
    borderRadius: '8px',
    padding: '10px 14px',
    marginBottom: '16px',
    lineHeight: 1.5,
  },
  lostTechBanner: {
    fontSize: '13px',
    color: '#fecaca',
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    border: '1px solid rgba(239, 68, 68, 0.5)',
    borderRadius: '8px',
    padding: '10px 14px',
    marginBottom: '16px',
    lineHeight: 1.5,
  },
  continueBtn: {
    backgroundColor: '#38bdf8',
    color: '#020617',
    border: 'none',
    borderRadius: '8px',
    padding: '11px 18px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
    marginTop: 'auto',
    alignSelf: 'flex-start',
  },
  eventHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '10px',
    marginBottom: '10px',
  },
  tacticalBar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  tacticalBtn: {
    backgroundColor: '#020617',
    color: '#cbd5e1',
    border: '1px solid #334155',
    borderRadius: '6px',
    padding: '5px 10px',
    fontSize: '12px',
  },
  archiveHeaderRow: {
    display: 'flex',
    gap: '12px',
    borderBottom: '1px solid #1e293b',
    marginBottom: '12px',
  },
  tabBtn: {
    background: 'none',
    border: 'none',
    borderBottom: '2px solid transparent',
    padding: '0 0 8px',
    fontSize: '12px',
    cursor: 'pointer',
    letterSpacing: '0.06em',
  },
  gambleModHint: {
    marginTop: '5px',
    fontSize: '12px',
    color: '#38bdf8',
  },
  techChoiceBadge: {
    display: 'inline-block',
    fontSize: '11px',
    fontWeight: 'bold',
    color: '#020617',
    backgroundColor: '#facc15',
    padding: '1px 7px',
    borderRadius: '4px',
    marginRight: '8px',
    verticalAlign: 'middle',
  },
  reportCard: {
    backgroundColor: '#020617',
    border: '1px solid #1e293b',
    borderRadius: '8px',
    padding: '14px 16px',
    marginBottom: '18px',
  },
  reportTitle: {
    fontSize: '11px',
    color: '#38bdf8',
    letterSpacing: '0.08em',
    marginBottom: '12px',
  },
  reportGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
    gap: '12px',
  },
  reportCell: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  reportLabel: {
    fontSize: '11px',
    color: '#64748b',
  },
  reportValue: {
    fontSize: '13px',
    color: '#e2e8f0',
  },
  reportTechs: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  reportTechPill: {
    fontSize: '11px',
    color: '#fde68a',
    backgroundColor: 'rgba(250, 204, 21, 0.1)',
    border: '1px solid rgba(250, 204, 21, 0.35)',
    borderRadius: '4px',
    padding: '2px 7px',
  },
  endingActions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    alignItems: 'center',
    marginTop: 'auto',
  },
  copyReportBtn: {
    backgroundColor: '#020617',
    color: '#cbd5e1',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '12px 18px',
    fontSize: '14px',
    cursor: 'pointer',
  },
  achievementGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
    gap: '8px',
  },
  achievementItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '8px 10px',
    borderRadius: '6px',
    border: '1px solid #1e293b',
    backgroundColor: '#020617',
  },
  modalBackdrop: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(2, 6, 23, 0.84)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    zIndex: 50,
  },
  modalCard: {
    width: '100%',
    maxWidth: '980px',
    backgroundColor: '#0f172a',
    border: '1px solid #38bdf8',
    borderRadius: '14px',
    padding: '22px',
    boxShadow: '0 0 40px rgba(56, 189, 248, 0.18)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '16px',
  },
  modalTitle: {
    margin: 0,
    fontSize: '20px',
    color: '#f8fafc',
  },
  rerollBtn: {
    backgroundColor: '#020617',
    color: '#7dd3fc',
    border: '1px solid #38bdf8',
    borderRadius: '8px',
    padding: '8px 14px',
    fontSize: '13px',
    cursor: 'pointer',
  },
  candidateGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
    gap: '12px',
  },
  candidateCard: {
    textAlign: 'left',
    backgroundColor: '#020617',
    border: '1px solid #334155',
    borderRadius: '10px',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    cursor: 'pointer',
    color: '#e2e8f0',
    transition: 'border-color 0.15s ease',
  },
  candidateTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '8px',
  },
  diffBadge: {
    fontSize: '11px',
    fontWeight: 'bold',
    border: '1px solid',
    borderRadius: '999px',
    padding: '2px 8px',
  },
  candidateMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    fontSize: '12px',
    color: '#cbd5e1',
  },
  candidateDesc: {
    margin: 0,
    fontSize: '12px',
    color: '#94a3b8',
    lineHeight: 1.45,
    flex: 1,
  },
  candidateCta: {
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#38bdf8',
    marginTop: '4px',
  },
  toastStack: {
    position: 'fixed',
    top: '18px',
    right: '18px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    zIndex: 60,
    pointerEvents: 'none',
  },
  toastCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    backgroundColor: 'rgba(15, 23, 42, 0.96)',
    border: '1px solid #facc15',
    borderRadius: '10px',
    padding: '10px 14px',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6), 0 0 16px rgba(250, 204, 21, 0.25)',
    maxWidth: '320px',
  },
  toastTag: {
    fontSize: '10px',
    color: '#facc15',
    letterSpacing: '0.08em',
    fontWeight: 'bold',
  },
  toastTitle: {
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#f8fafc',
  },
  toastDesc: {
    fontSize: '11px',
    color: '#cbd5e1',
  },
  rebirthTag: {
    fontSize: '12px',
    fontWeight: 'bold',
    backgroundColor: 'rgba(74, 222, 128, 0.14)',
    color: '#86efac',
    padding: '3px 10px',
    borderRadius: '999px',
    border: '1px solid rgba(74, 222, 128, 0.45)',
  },
  rebirthBtn: {
    backgroundColor: '#22c55e',
    color: '#020617',
    border: 'none',
    borderRadius: '8px',
    padding: '12px 18px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  keycapBadge: {
    display: 'inline-block',
    fontSize: '11px',
    color: '#94a3b8',
    backgroundColor: '#020617',
    border: '1px solid #334155',
    borderRadius: '4px',
    padding: '0 5px',
    marginRight: '8px',
    verticalAlign: 'middle',
  },
  broadcastQuoteBox: {
    margin: '0 0 16px',
    padding: '12px 14px',
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderLeft: '3px solid #38bdf8',
    borderRadius: '0 8px 8px 0',
    fontSize: '13px',
    color: '#bae6fd',
    lineHeight: 1.6,
  },
  quoteLabel: {
    fontSize: '10px',
    color: '#38bdf8',
    letterSpacing: '0.08em',
    marginBottom: '4px',
  },
  resetRecordsBtn: {
    marginLeft: 'auto',
    background: 'none',
    border: '1px solid #334155',
    borderRadius: '6px',
    padding: '2px 8px',
    fontSize: '11px',
    cursor: 'pointer',
    marginBottom: '6px',
  },
  manualCard: {
    width: '100%',
    maxWidth: '760px',
    backgroundColor: '#0f172a',
    border: '1px solid #38bdf8',
    borderRadius: '14px',
    padding: '22px',
    boxShadow: '0 0 40px rgba(56, 189, 248, 0.18)',
  },
  manualGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
    gap: '12px',
  },
  manualItem: {
    backgroundColor: '#020617',
    border: '1px solid #1e293b',
    borderRadius: '8px',
    padding: '12px 14px',
    fontSize: '13px',
    color: '#cbd5e1',
    lineHeight: 1.55,
  },
};
