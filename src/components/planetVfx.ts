import type { GameState } from '../types/game';

export type VfxKind =
  | 'surface_fire'
  | 'labor_strike'
  | 'array_construction'
  | 'eco_restore'
  | 'voyager_pale_blue_dot'
  | 'asteroid_incoming'
  | 'asteroid_shatter'
  | 'asteroid_impact'
  | 'solar_flare'
  | 'nebula_shroud'
  | 'rogue_flyby'
  | 'fusion_tokamak'
  | 'dyson_sphere'
  | 'ai_matrix'
  | 'bio_hazard'
  | 'deep_sea_vent'
  | 'soc_crowd'
  | 'ark_pilgrimage'
  | 'hunter_photoid'
  | 'cosmic_signal';

export interface ActiveVfx {
  kind: VfxKind;
  badge: string;
  caption: string;
  accentColor: string;
  isCrisis?: boolean;
  crisisLabel?: string;
  // 相對於星球中心 (0,0) 與 planetRadius 的目標錨點
  anchorXRatio: number;
  anchorYRatio: number;
}

export function resolveActiveVfx(state: GameState): ActiveVfx | null {
  if (state.status === 'extinct' && !state.pendingOutcome) {
    return null;
  }

  // 優先顯示剛結算的回合結果特效（例如彗星成功擊碎成星雲、或設施起火）
  if (state.pendingOutcome) {
    const evtId = state.pendingOutcome.eventId ?? '';
    const outcome = state.pendingOutcome;

    if (evtId === 'evt_astro_asteroid_02') {
      if (outcome.isGamble && outcome.gambleSuccess) {
        return {
          kind: 'asteroid_shatter',
          badge: 'INTERCEPT // 碎片星雲',
          caption: '彗星於高軌成功擊碎，化作發光電離塵埃雲',
          accentColor: '#38bdf8',
          anchorXRatio: 1.55,
          anchorYRatio: -0.62,
        };
      }
      if (outcome.isGamble && !outcome.gambleSuccess) {
        return {
          kind: 'asteroid_impact',
          badge: 'IMPACT // 大氣層衝擊',
          caption: '未能及時偏轉軌道，碎片引發全球衝擊震波',
          accentColor: '#ef4444',
          isCrisis: true,
          crisisLabel: 'EMERGENCY // 天體撞擊危機',
          anchorXRatio: 0.38,
          anchorYRatio: -0.22,
        };
      }
      return {
        kind: 'asteroid_shatter',
        badge: 'DEFENSE // 軌道偏轉',
        caption: '動能攔截彈命中目標，彗星碎裂並偏離軌道',
        accentColor: '#4ade80',
        anchorXRatio: 1.55,
        anchorYRatio: -0.62,
      };
    }

    if (evtId === 'evt_soc_strike_20') {
      if (outcome.log.includes('縱火') || outcome.choiceLabel.includes('無人機')) {
        return {
          kind: 'surface_fire',
          badge: 'ALERT // 礦場縱火破壞',
          caption: '強行啟用無人機引發抗議，多座採礦場起火燃燒',
          accentColor: '#ef4444',
          isCrisis: true,
          crisisLabel: 'WARNING // 礦場縱火破壞',
          anchorXRatio: 0.34,
          anchorYRatio: 0.28,
        };
      }
      return {
        kind: 'eco_restore',
        badge: 'ACCORD // 勞資達成妥協',
        caption: '礦區工會復工，能源產線與社會秩序逐步回穩',
        accentColor: '#4ade80',
        anchorXRatio: 0.34,
        anchorYRatio: 0.28,
      };
    }

    if (evtId === 'evt_tech_dysonswarm_24') {
      if (outcome.isGamble && outcome.gambleSuccess) {
        return {
          kind: 'dyson_sphere',
          badge: 'DYSON SPHERE // 戴森光帆展開',
          caption: '戴森光帆在恆星軌道展開，巨構集能網將純淨能量導向行星',
          accentColor: '#facc15',
          anchorXRatio: -1.15,
          anchorYRatio: -0.45,
        };
      }
      if (outcome.isGamble && !outcome.gambleSuccess) {
        return {
          kind: 'surface_fire',
          badge: 'CRITICAL // 微波束灼傷地表',
          caption: '戴森陣列姿態失控，高能微波束掃過林區與沿海引發山火',
          accentColor: '#ef4444',
          isCrisis: true,
          crisisLabel: 'WARNING // 微波束姿態失控',
          anchorXRatio: 0.25,
          anchorYRatio: 0.2,
        };
      }
      return {
        kind: 'eco_restore',
        badge: 'STABLE // 維持地表閉環',
        caption: '議會否決戴森雲方案，維持現有核融合與地表電網',
        accentColor: '#4ade80',
        anchorXRatio: 0.22,
        anchorYRatio: 0.26,
      };
    }

    if (evtId === 'evt_soc_luddite_18') {
      return {
        kind: 'surface_fire',
        badge: 'SABOTAGE // 天線群燒毀',
        caption: '電磁脈衝彈襲擊南半球接收天線群，硬體起火損毀',
        accentColor: '#ef4444',
        isCrisis: true,
        crisisLabel: 'EMERGENCY // 設施破壞警報',
        anchorXRatio: -0.22,
        anchorYRatio: 0.42,
      };
    }

    if (outcome.choiceLabel.includes('射電陣列')) {
      return {
        kind: 'array_construction',
        badge: 'BUILD // 射電陣列擴建',
        caption: '深空天線陣列施工完成，發射功率穩步提升',
        accentColor: '#38bdf8',
        anchorXRatio: 0.26,
        anchorYRatio: -0.28,
      };
    }

    if (outcome.choiceLabel.includes('生態修復')) {
      return {
        kind: 'eco_restore',
        badge: 'RESTORE // 休養與生態修復',
        caption: '執行資源配給協議，環境與社會張力獲得緩解',
        accentColor: '#4ade80',
        anchorXRatio: -0.24,
        anchorYRatio: 0.18,
      };
    }

    if (evtId === 'evt_cosmic_voyager_30') {
      return {
        kind: 'voyager_pale_blue_dot',
        badge: 'VOYAGER // 黯淡藍點',
        caption: '金唱片與懸浮於陽光微塵中的黯淡藍點影像',
        accentColor: '#38bdf8',
        anchorXRatio: 2.35,
        anchorYRatio: -1.55,
      };
    }

    if (evtId === 'evt_tech_dysonswarm_24' || evtId === 'evt_tech_fusion_07') {
      return {
        kind: 'fusion_tokamak',
        badge: 'ORBITAL // 高能陣列部署',
        caption: '軌道集能節點與磁約束電漿環展開運轉',
        accentColor: '#facc15',
        anchorXRatio: 1.15,
        anchorYRatio: -0.45,
      };
    }
  }

  // 進行中的事件：顯示對應的地表／軌道鎖定特效與特寫縮圖
  const evt = state.currentEvent;
  if (!evt) {
    // 例行文明發展週期（穩健推進射電陣列建設）
    return {
      kind: 'array_construction',
      badge: 'BUILD // 射電陣列建設中',
      caption: '深空觀測站常態運作，可持續擴建大型天線陣列',
      accentColor: '#38bdf8',
      anchorXRatio: 0.26,
      anchorYRatio: -0.28,
    };
  }

  switch (evt.id) {
    case 'evt_soc_luddite_18':
      return {
        kind: 'surface_fire',
        badge: 'SABOTAGE // 天線群遭襲起火',
        caption: '南半球超大口徑接收天線群遭電磁脈衝彈燒毀',
        accentColor: '#ef4444',
        isCrisis: true,
        crisisLabel: 'EMERGENCY // 設施破壞警報',
        anchorXRatio: -0.22,
        anchorYRatio: 0.42,
      };

    case 'evt_soc_strike_20':
      return {
        kind: 'labor_strike',
        badge: 'STRIKE // 稀土礦區停擺',
        caption: '重工業礦區發動總罷工，開採與運輸暫時中斷',
        accentColor: '#facc15',
        isCrisis: true,
        crisisLabel: 'WARNING // 稀土產線停擺',
        anchorXRatio: 0.32,
        anchorYRatio: 0.25,
      };

    case 'evt_astro_asteroid_02':
      return {
        kind: 'asteroid_incoming',
        badge: 'TRAJECTORY // 彗星襲來',
        caption: '4 公里級冰岩天體正高速切入行星軌道',
        accentColor: '#ef4444',
        isCrisis: true,
        crisisLabel: 'EMERGENCY // 未知天體襲來',
        anchorXRatio: 1.62,
        anchorYRatio: -0.65,
      };

    case 'evt_astro_solar_flare_01':
    case 'evt_astro_grb_03':
      return {
        kind: 'solar_flare',
        badge: 'RADIATION // 高能粒子風暴',
        caption: '強烈恆星耀斑／射線暴正衝擊行星磁層',
        accentColor: '#ef4444',
        isCrisis: true,
        crisisLabel: 'WARNING // 高能輻射警報',
        anchorXRatio: -1.18,
        anchorYRatio: -0.35,
      };

    case 'evt_astro_nebula_22':
      return {
        kind: 'nebula_shroud',
        badge: 'DEEP SPACE // 暗星雲遮蔽',
        caption: '濃密星際塵埃雲正遮蔽母恆星光芒',
        accentColor: '#a855f7',
        anchorXRatio: 1.35,
        anchorYRatio: 0.42,
      };

    case 'evt_astro_rogue_21':
      return {
        kind: 'rogue_flyby',
        badge: 'GRAVITY // 流浪行星掠過',
        caption: '無主冰封天體正掠過星系外緣造成軌道攝動',
        accentColor: '#38bdf8',
        isCrisis: true,
        crisisLabel: 'WARNING // 引力擾動接近',
        anchorXRatio: 1.35,
        anchorYRatio: 0.42,
      };

    case 'evt_tech_dysonswarm_24':
      return {
        kind: 'dyson_sphere',
        badge: 'DYSON // 戴森球軌道工程',
        caption: '數十萬片戴森光帆準備在恆星軌道展開，構築二級文明集能網',
        accentColor: '#facc15',
        anchorXRatio: -1.15,
        anchorYRatio: -0.45,
      };

    case 'evt_tech_fusion_07':
      return {
        kind: 'fusion_tokamak',
        badge: 'FUSION // 核融合點火',
        caption: '磁約束電漿環達到點火臨界溫度',
        accentColor: '#facc15',
        anchorXRatio: 1.08,
        anchorYRatio: -0.4,
      };

    case 'evt_tech_ai_singularity_08':
    case 'evt_tech_ai_rebellion_09':
      return {
        kind: 'ai_matrix',
        badge: evt.id === 'evt_tech_ai_rebellion_09' ? 'CRITICAL // 矽基叛變' : 'AI // 量子奇異點',
        caption:
          evt.id === 'evt_tech_ai_rebellion_09'
            ? '超級 AI 邏輯核心正在重分配行星資源'
            : '量子算力網路突破自主優化奇異點',
        accentColor: evt.id === 'evt_tech_ai_rebellion_09' ? '#ef4444' : '#38bdf8',
        isCrisis: evt.id === 'evt_tech_ai_rebellion_09',
        crisisLabel:
          evt.id === 'evt_tech_ai_rebellion_09' ? 'EMERGENCY // 矽基叛變警報' : undefined,
        anchorXRatio: 0.28,
        anchorYRatio: -0.35,
      };

    case 'evt_bio_pathogen_04':
    case 'evt_bio_synthetic_06':
      return {
        kind: 'bio_hazard',
        badge: evt.id === 'evt_bio_pathogen_04' ? 'BIOHAZARD // 遠古噬菌體' : 'BIO // 合成光合菌外洩',
        caption:
          evt.id === 'evt_bio_pathogen_04'
            ? '永凍土釋出的遠古噬菌體正迅速擴散'
            : '合成光合細菌於海洋與大氣快速繁殖',
        accentColor: evt.id === 'evt_bio_pathogen_04' ? '#ef4444' : '#4ade80',
        isCrisis: evt.id === 'evt_bio_pathogen_04',
        crisisLabel:
          evt.id === 'evt_bio_pathogen_04' ? 'BIOHAZARD // 遠古病原體擴散' : undefined,
        anchorXRatio: -0.28,
        anchorYRatio: 0.36,
      };

    case 'evt_bio_deepsea_23':
      return {
        kind: 'deep_sea_vent',
        badge: 'ABYSS // 深海矽基前驅',
        caption: '深海熱泉發現非碳基前驅生命結構',
        accentColor: '#2dd4bf',
        anchorXRatio: -0.24,
        anchorYRatio: 0.32,
      };

    case 'evt_eco_tipping_point_32':
      return {
        kind: 'deep_sea_vent',
        badge: 'ECOLOGY // 熱鹽環流停擺',
        caption: '海洋酸化與洋流停擺前兆正動搖全球氣候平衡',
        accentColor: '#f59e0b',
        isCrisis: true,
        crisisLabel: 'WARNING // 海洋生態臨界點',
        anchorXRatio: -0.24,
        anchorYRatio: 0.34,
      };

    case 'evt_eco_bio_monoculture_33':
      return {
        kind: 'bio_hazard',
        badge: 'BIOHAZARD // 超級枯萎病',
        caption: '單一化糧倉與生質林區正遭突變真菌快速吞噬',
        accentColor: '#ef4444',
        isCrisis: true,
        crisisLabel: 'CRITICAL // 生態鏈斷裂警報',
        anchorXRatio: 0.24,
        anchorYRatio: 0.26,
      };

    case 'evt_soc_info_schism_34':
      return {
        kind: 'soc_crowd',
        badge: 'SCHISM // 暴露派與靜默派分裂',
        caption: '各大都市爆發廣播倫理衝突與科研設施佔領潮',
        accentColor: '#f59e0b',
        isCrisis: true,
        crisisLabel: 'ALERT // 社會共識撕裂危機',
        anchorXRatio: 0.2,
        anchorYRatio: 0.26,
      };

    case 'evt_soc_resource_riot_35':
      return {
        kind: 'labor_strike',
        badge: 'RIOT // 高能配給暴動',
        caption: '民用電網停電引發反科技浪潮與工業區縱火事件',
        accentColor: '#ef4444',
        isCrisis: true,
        crisisLabel: 'EMERGENCY // 文明內戰臨界',
        anchorXRatio: 0.32,
        anchorYRatio: 0.26,
      };

    case 'evt_soc_cult_16':
    case 'evt_soc_influencer_17':
    case 'evt_bio_evolution_05':
      return {
        kind: 'soc_crowd',
        badge: 'SOCIETY // 集體思潮波動',
        caption: '全球輿論與社會結構正發生劇烈轉折',
        accentColor: '#c084fc',
        anchorXRatio: 0.18,
        anchorYRatio: 0.26,
      };

    case 'evt_soc_messiah_19':
      return {
        kind: 'ark_pilgrimage',
        badge: 'EXODUS // 歸宿號朝聖船隊',
        caption: '大批末日朝聖飛船正脫離行星軌道駛向深空',
        accentColor: '#c084fc',
        anchorXRatio: 1.25,
        anchorYRatio: -0.45,
      };

    case 'evt_tax_domain_01':
      return {
        kind: 'deep_sea_vent',
        badge: 'GENESIS I // 原始代謝分歧',
        caption: '深海熱泉與礦脈晶格間，最初的自我複製結構正在成形',
        accentColor: '#2dd4bf',
        anchorXRatio: -0.22,
        anchorYRatio: 0.3,
      };

    case 'evt_tax_kingdom_02':
      return {
        kind: 'bio_hazard',
        badge: 'GENESIS II // 感知與運動萌芽',
        caption: '主動追尋養分的神經束開始從靜態菌毯中分離',
        accentColor: '#4ade80',
        anchorXRatio: 0.25,
        anchorYRatio: 0.22,
      };

    case 'evt_tax_phylum_03':
      return {
        kind: 'bio_hazard',
        badge: 'GENESIS III // 軀體構型輻射',
        caption: '多樣化的骨骼、觸腕與外殼形態正席捲生態圈',
        accentColor: '#38bdf8',
        anchorXRatio: 0.22,
        anchorYRatio: 0.28,
      };

    case 'evt_tax_class_04':
      return {
        kind: 'solar_flare',
        badge: 'GENESIS IV // 代謝與氣候適應',
        caption: '氣候劇變逼迫生命在耗能活躍與節能耐受間抉擇',
        accentColor: '#f59e0b',
        isCrisis: true,
        crisisLabel: 'GENESIS // 氣候與代謝濾網',
        anchorXRatio: -1.1,
        anchorYRatio: -0.25,
      };

    case 'evt_tax_order_05':
      return {
        kind: 'soc_crowd',
        badge: 'GENESIS V // 認知臨界躍遷',
        caption: '工具操縱、群體共振與抽象思維即將跨過智慧門檻',
        accentColor: '#a855f7',
        anchorXRatio: 0.16,
        anchorYRatio: 0.24,
      };

    case 'evt_species_avian_01':
      return {
        kind: 'array_construction',
        badge: 'AVIAN // 平流層風洞天線',
        caption: '浮空射電反射帆正乘著高空西風帶展開編隊',
        accentColor: '#38bdf8',
        anchorXRatio: 0.34,
        anchorYRatio: -0.45,
      };

    case 'evt_species_avian_02':
      return {
        kind: 'solar_flare',
        badge: 'AVIAN // 地磁遷徙迷航',
        caption: '高功率廣播脈衝正干擾候鳥群落的地磁感應',
        accentColor: '#f59e0b',
        isCrisis: true,
        crisisLabel: 'WARNING // 空域遷徙迷航警報',
        anchorXRatio: -0.52,
        anchorYRatio: -0.3,
      };

    case 'evt_species_reptile_01':
      return {
        kind: 'deep_sea_vent',
        badge: 'REPTILE // 百年冬眠陣列',
        caption: '變溫城邦進入低耗能靜默，地熱電力全數導入深空放大器',
        accentColor: '#2dd4bf',
        anchorXRatio: -0.22,
        anchorYRatio: 0.3,
      };

    case 'evt_species_reptile_02':
      return {
        kind: 'soc_crowd',
        badge: 'REPTILE // 恆溫世代之爭',
        caption: '人工恆溫孵化派與傳統變溫長老派正在議會對峙',
        accentColor: '#f59e0b',
        anchorXRatio: 0.2,
        anchorYRatio: 0.24,
      };

    case 'evt_species_insect_01':
      return {
        kind: 'ai_matrix',
        badge: 'INSECT // 費洛蒙平行算力',
        caption: '千萬工蟲與化學中繼巢塔正串聯為行星級生物電腦',
        accentColor: '#4ade80',
        anchorXRatio: 0.24,
        anchorYRatio: 0.22,
      };

    case 'evt_species_insect_02':
      return {
        kind: 'soc_crowd',
        badge: 'INSECT // 蜂巢個體覺醒',
        caption: '解碼節點出現獨立自我意識，母巢共識正在重組',
        accentColor: '#f59e0b',
        isCrisis: true,
        crisisLabel: 'ALERT // 巢群共識動盪',
        anchorXRatio: 0.2,
        anchorYRatio: 0.26,
      };

    case 'evt_species_mammal_01':
    case 'evt_species_mammal_02':
      return {
        kind: 'soc_crowd',
        badge:
          evt.id === 'evt_species_mammal_01'
            ? 'MAMMAL // 語言巴別塔'
            : 'MAMMAL // 代際休眠倫理',
        caption:
          evt.id === 'evt_species_mammal_01'
            ? '跨大陸部落方言與共情廣播網路協商中'
            : '哺乳類社會正針對低溫冬眠輪班展開公投',
        accentColor: '#c084fc',
        anchorXRatio: 0.2,
        anchorYRatio: 0.25,
      };

    case 'evt_species_cephalopod_01':
      return {
        kind: 'array_construction',
        badge: 'CEPHALOPOD // 浮動生物礁天線',
        caption: '正於海面培育巨型生物礁天線突破電磁衰減',
        accentColor: '#38bdf8',
        anchorXRatio: 0.28,
        anchorYRatio: -0.22,
      };

    case 'evt_species_cephalopod_02':
    case 'evt_species_cephalopod_03':
      return {
        kind: 'deep_sea_vent',
        badge:
          evt.id === 'evt_species_cephalopod_02'
            ? 'CEPHALOPOD // 九腦引力共鳴'
            : 'CEPHALOPOD // 深海缺氧環流',
        caption:
          evt.id === 'evt_species_cephalopod_02'
            ? '全球深海聲納與分散神經網正感應引力波漣漪'
            : '海洋熱鹽環流異常減速，深海氧含量驟降',
        accentColor: evt.id === 'evt_species_cephalopod_03' ? '#f59e0b' : '#2dd4bf',
        isCrisis: evt.id === 'evt_species_cephalopod_03',
        crisisLabel:
          evt.id === 'evt_species_cephalopod_03' ? 'WARNING // 深海缺氧危機' : undefined,
        anchorXRatio: -0.24,
        anchorYRatio: 0.34,
      };

    case 'evt_species_cephalopod_04':
      return {
        kind: 'cosmic_signal',
        badge: 'CEPHALOPOD // 生物光學議會',
        caption: '深海城市正以千萬變色色素進行光學共識對話',
        accentColor: '#38bdf8',
        anchorXRatio: 0.16,
        anchorYRatio: 0.3,
      };

    case 'evt_species_silicon_01':
    case 'evt_species_silicon_03':
    case 'evt_species_silicon_05':
      return {
        kind: 'ai_matrix',
        badge:
          evt.id === 'evt_species_silicon_01'
            ? 'SILICON // 晶格過熱校準'
            : evt.id === 'evt_species_silicon_03'
              ? 'SILICON // 磁暴位元翻轉'
              : 'SILICON // 純粹邏輯抉擇',
        caption:
          evt.id === 'evt_species_silicon_01'
            ? '矽基群體晶格記憶出現熱噪聲，需進行退火校準'
            : evt.id === 'evt_species_silicon_03'
              ? '高能宇宙射線導致矽基記憶單元發生邏輯翻轉'
              : '核心陣列正評估是否刪除早期生物共生情感碼',
        accentColor: evt.id === 'evt_species_silicon_03' ? '#ef4444' : '#facc15',
        isCrisis: evt.id === 'evt_species_silicon_03',
        crisisLabel:
          evt.id === 'evt_species_silicon_03' ? 'WARNING // 矽基記憶翻轉警報' : undefined,
        anchorXRatio: 0.26,
        anchorYRatio: -0.3,
      };

    case 'evt_species_silicon_04':
      return {
        kind: 'labor_strike',
        badge: 'SILICON // 稀土晶礦枯竭',
        caption: '表層高純度矽酸鹽礦脈接近枯竭極限',
        accentColor: '#facc15',
        isCrisis: true,
        crisisLabel: 'WARNING // 晶礦資源臨界',
        anchorXRatio: 0.32,
        anchorYRatio: 0.24,
      };

    case 'evt_species_silicon_02':
      return {
        kind: 'fusion_tokamak',
        badge: 'SILICON // 地函壓電共鳴',
        caption: '整顆行星的矽酸鹽地函正同步共振準備發射',
        accentColor: '#f59e0b',
        anchorXRatio: 1.05,
        anchorYRatio: -0.38,
      };

    case 'evt_cosmic_voyager_30':
      return {
        kind: 'voyager_pale_blue_dot',
        badge: 'VOYAGER-1 // 黯淡藍點',
        caption: '截獲數萬年前的古探測器與金色唱片',
        accentColor: '#38bdf8',
        anchorXRatio: 2.35,
        anchorYRatio: -1.55,
      };

    case 'evt_dark_forest_trap_25':
    case 'evt_dark_forest_leak_11':
      return {
        kind: 'cosmic_signal',
        badge: 'PATTERN_RED // 高危深空訊號',
        caption: '偵測到具備座標暴露風險的異常調變訊號',
        accentColor: '#ef4444',
        isCrisis: true,
        crisisLabel: 'EMERGENCY // 黑暗森林暴露警報',
        anchorXRatio: 0.92,
        anchorYRatio: -0.58,
      };

    case 'evt_final_filter_climax_31':
      return {
        kind: 'cosmic_signal',
        badge: 'FINAL // 終局信標總裝',
        caption: '全頻段預熱達 85% 臨界，準備跨越宇宙大過濾器',
        accentColor: '#facc15',
        isCrisis: true,
        crisisLabel: 'CLIMAX // 終局發射倒數',
        anchorXRatio: 0.72,
        anchorYRatio: -0.52,
      };

    case 'evt_dark_forest_hunter_29':
      return {
        kind: 'hunter_photoid',
        badge: 'HUNTER // 光粒打擊鎖定',
        caption: '黑暗森林獵人已鎖定座標，母恆星面臨打擊風險',
        accentColor: '#ef4444',
        isCrisis: true,
        crisisLabel: 'CRITICAL // 黑暗森林獵人襲來',
        anchorXRatio: 1.4,
        anchorYRatio: -0.5,
      };

    case 'evt_crisis_emp_sabotage_26':
      return {
        kind: 'solar_flare',
        badge: 'EMP // 電網連鎖燒毀',
        caption: '強地磁暴正威脅核心科研樞紐與電力設施',
        accentColor: '#ef4444',
        isCrisis: true,
        crisisLabel: 'WARNING // 科研設施過載警報',
        anchorXRatio: -1.1,
        anchorYRatio: -0.25,
      };

    case 'evt_crisis_brain_drain_27':
      return {
        kind: 'surface_fire',
        badge: 'RAID // 中央科學院遇襲',
        caption: '極端派系滲透科研中心，實驗設施面臨摧毀風險',
        accentColor: '#ef4444',
        isCrisis: true,
        crisisLabel: 'EMERGENCY // 科研中心遇襲',
        anchorXRatio: 0.25,
        anchorYRatio: 0.2,
      };

    case 'evt_crisis_bioweapon_28':
      return {
        kind: 'bio_hazard',
        badge: 'BIOHAZARD // 合成菌株突變',
        caption: '合成菌株逆轉腐蝕設施，可能導致既有技術報廢',
        accentColor: '#ef4444',
        isCrisis: true,
        crisisLabel: 'BIOHAZARD // 實驗室逆轉災變',
        anchorXRatio: -0.28,
        anchorYRatio: 0.34,
      };

    default:
      if (evt.stage === 'cosmic_echo') {
        return {
          kind: 'cosmic_signal',
          badge: 'ECHO // 深空異常訊號',
          caption: '射電陣列鎖定來自星際深處的規律調變波',
          accentColor: '#c084fc',
          anchorXRatio: 0.92,
          anchorYRatio: -0.58,
        };
      }
      if (evt.stage === 'biological') {
        return {
          kind: 'bio_hazard',
          badge: 'SOCIETY // 文明生態波動',
          caption: '地表人口與生態指標出現劇烈結構變化',
          accentColor: '#4ade80',
          anchorXRatio: -0.25,
          anchorYRatio: 0.32,
        };
      }
      return null;
  }
}

export function renderPlanetEventVfx(
  ctx: CanvasRenderingContext2D,
  vfx: ActiveVfx,
  centerX: number,
  centerY: number,
  planetRadius: number,
  timeSec: number,
  canvasWidth: number,
  canvasHeight: number
): void {
  const targetX = centerX + vfx.anchorXRatio * planetRadius;
  const targetY = centerY + vfx.anchorYRatio * planetRadius;

  // 1. 若為危機事件，先繪製 EVA 使徒襲來風格的紅黃警戒邊框與脈動警示
  if (vfx.isCrisis) {
    drawEvaCrisisOverlay(
      ctx,
      canvasWidth,
      canvasHeight,
      vfx.crisisLabel ?? 'EMERGENCY // 危機警報',
      timeSec
    );
  }

  // 2. 繪製世界空間特效（星球表面火點、彗星、碎片星雲、耀斑波等）
  drawWorldSpaceVfx(ctx, vfx, centerX, centerY, planetRadius, targetX, targetY, timeSec);

  // 3. 繪製目標鎖定準星與引導線 + 右側大型動態特寫示意圖框
  const boxW = 316;
  const boxH = 194;
  const boxX = canvasWidth - boxW - 22;
  const boxY = Math.max(64, Math.min(canvasHeight - boxH - 54, centerY - boxH * 0.5));

  drawLeaderCallout(ctx, targetX, targetY, boxX, boxY, boxH, vfx.accentColor, timeSec);
  drawThumbnailBox(ctx, boxX, boxY, boxW, boxH, vfx, timeSec);
}

function drawEvaCrisisOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  crisisLabel: string,
  timeSec: number
): void {
  ctx.save();
  const pulse = 0.55 + Math.abs(Math.sin(timeSec * 4.5)) * 0.45;

  // 紅色警示邊緣光暈
  const edgeGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    width * 0.25,
    width * 0.5,
    height * 0.5,
    width * 0.65
  );
  edgeGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
  edgeGrad.addColorStop(1, `rgba(220, 38, 38, ${0.22 * pulse})`);
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, width, height);

  // 頂部與底部紅黃斜紋警戒帶（EVA 經典警示條紋）
  const stripeH = 7;
  const stripeStep = 22;
  const scrollOffset = (timeSec * 36) % stripeStep;

  const drawHazardBar = (barY: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, barY, width, stripeH);
    ctx.clip();

    ctx.fillStyle = 'rgba(24, 4, 4, 0.9)';
    ctx.fillRect(0, barY, width, stripeH);

    for (let sx = -stripeStep * 2; sx < width + stripeStep * 2; sx += stripeStep) {
      const x0 = sx + scrollOffset;
      ctx.fillStyle = `rgba(239, 68, 68, ${0.85 * pulse + 0.15})`;
      ctx.beginPath();
      ctx.moveTo(x0, barY + stripeH);
      ctx.lineTo(x0 + 8, barY);
      ctx.lineTo(x0 + 15, barY);
      ctx.lineTo(x0 + 7, barY + stripeH);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = `rgba(250, 204, 21, ${0.85 * pulse + 0.15})`;
      ctx.beginPath();
      ctx.moveTo(x0 + 8, barY + stripeH);
      ctx.lineTo(x0 + 16, barY);
      ctx.lineTo(x0 + 21, barY);
      ctx.lineTo(x0 + 13, barY + stripeH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  drawHazardBar(0);
  drawHazardBar(height - stripeH);

  // 右上角 EVA 風格 EMERGENCY 警示橫幅
  const bannerW = 276;
  const bannerH = 26;
  const bannerX = width - bannerW - 18;
  const bannerY = 14;

  ctx.fillStyle = `rgba(127, 29, 29, ${0.82 * pulse + 0.12})`;
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.rect(bannerX, bannerY, bannerW, bannerH);
  ctx.fill();
  ctx.stroke();

  // 左側黃底黑字 WARNING 方塊
  ctx.fillStyle = '#facc15';
  ctx.fillRect(bannerX + 2, bannerY + 2, 64, bannerH - 4);
  ctx.fillStyle = '#450a0a';
  ctx.font = 'bold 11px ui-monospace, monospace';
  ctx.fillText('WARNING', bannerX + 8, bannerY + 17);

  // 右側危機代碼文字
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 11px ui-monospace, monospace';
  ctx.fillText(crisisLabel, bannerX + 74, bannerY + 17);

  ctx.restore();
}

function drawWorldSpaceVfx(
  ctx: CanvasRenderingContext2D,
  vfx: ActiveVfx,
  centerX: number,
  centerY: number,
  planetRadius: number,
  targetX: number,
  targetY: number,
  timeSec: number
): void {
  ctx.save();

  if (vfx.kind === 'surface_fire') {
    // 地表火點光暈與上升火星粒子
    const pulse = 0.75 + Math.sin(timeSec * 8) * 0.25;
    const glow = ctx.createRadialGradient(targetX, targetY, 2, targetX, targetY, 28 * pulse);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    glow.addColorStop(0.4, 'rgba(249, 115, 22, 0.75)');
    glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(targetX, targetY, 28 * pulse, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 7; i++) {
      const p = (timeSec * 0.9 + i * 0.15) % 1;
      const sx = targetX + Math.sin(timeSec * 4 + i * 2) * 8;
      const sy = targetY - p * 28;
      ctx.fillStyle = `rgba(251, 146, 60, ${1 - p})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.4 * (1 - p * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (vfx.kind === 'labor_strike') {
    // 礦區停擺：黃色警示脈動方框（無火焰）
    const boxR = 7 + Math.sin(timeSec * 4) * 1.5;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(targetX - boxR, targetY - boxR, boxR * 2, boxR * 2);
  } else if (vfx.kind === 'array_construction') {
    // 射電陣列建設：地表發射塔光點與向上擴散的工程電弧
    const glow = ctx.createRadialGradient(targetX, targetY, 1, targetX, targetY, 16);
    glow.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
    glow.addColorStop(0.5, 'rgba(56, 189, 248, 0.45)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(targetX, targetY, 16, 0, Math.PI * 2);
    ctx.fill();

    // 向上掃描的射電測試波弧
    for (let i = 0; i < 2; i++) {
      const p = (timeSec * 0.8 + i * 0.5) % 1;
      ctx.strokeStyle = `rgba(56, 189, 248, ${1 - p})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(targetX, targetY, 6 + p * 18, -Math.PI * 0.8, -Math.PI * 0.2);
      ctx.stroke();
    }
  } else if (vfx.kind === 'eco_restore') {
    // 生態修復：翠綠光暈與上升復甦粒子
    const glow = ctx.createRadialGradient(targetX, targetY, 1, targetX, targetY, 18);
    glow.addColorStop(0, 'rgba(134, 239, 172, 0.85)');
    glow.addColorStop(1, 'rgba(74, 222, 128, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(targetX, targetY, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (vfx.kind === 'asteroid_incoming') {
    // 虛線預測軌道
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(targetX, targetY);
    ctx.lineTo(centerX + planetRadius * 0.4, centerY - planetRadius * 0.15);
    ctx.stroke();
    ctx.setLineDash([]);

    // 彗星本體與離子尾
    const wobble = Math.sin(timeSec * 3) * 2;
    const ax = targetX + wobble;
    const ay = targetY - wobble * 0.5;
    const tailGrad = ctx.createLinearGradient(ax, ay, ax + 46, ay - 26);
    tailGrad.addColorStop(0, 'rgba(125, 211, 252, 0.9)');
    tailGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.strokeStyle = tailGrad;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + 46, ay - 26);
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(ax, ay, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (vfx.kind === 'asteroid_shatter') {
    // 攔截雷射光束 + 碎裂發光星雲
    const beamAlpha = 0.35 + Math.abs(Math.sin(timeSec * 5)) * 0.45;
    ctx.strokeStyle = `rgba(56, 189, 248, ${beamAlpha})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(centerX + planetRadius * 0.65, centerY - planetRadius * 0.38);
    ctx.lineTo(targetX, targetY);
    ctx.stroke();

    // 發光碎片星雲
    const nebulaGrad = ctx.createRadialGradient(targetX, targetY, 2, targetX, targetY, 34);
    nebulaGrad.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
    nebulaGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.42)');
    nebulaGrad.addColorStop(0.8, 'rgba(192, 132, 252, 0.18)');
    nebulaGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = nebulaGrad;
    ctx.beginPath();
    ctx.arc(targetX, targetY, 34, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + timeSec * 0.35;
      const dist = 8 + ((i * 7) % 18) + Math.sin(timeSec * 2 + i) * 3;
      const px = targetX + Math.cos(ang) * dist;
      const py = targetY + Math.sin(ang) * dist * 0.72;
      ctx.fillStyle = i % 2 === 0 ? '#bae6fd' : '#fde68a';
      ctx.fillRect(px - 1, py - 1, 2.2, 2.2);
    }
  } else if (vfx.kind === 'asteroid_impact') {
    const shockR = ((timeSec * 26) % 36) + 4;
    ctx.strokeStyle = `rgba(239, 68, 68, ${Math.max(0, 1 - shockR / 40)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(targetX, targetY, shockR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(249, 115, 22, 0.9)';
    ctx.beginPath();
    ctx.arc(targetX, targetY, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (vfx.kind === 'solar_flare') {
    for (let i = 0; i < 3; i++) {
      const progress = (timeSec * 0.7 + i * 0.33) % 1;
      const waveX = targetX + progress * planetRadius * 0.9;
      ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - progress) * 0.75})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(waveX - 24, centerY, planetRadius * 0.88, -0.55, 0.55);
      ctx.stroke();
    }
  } else if (vfx.kind === 'fusion_tokamak') {
    for (let i = 0; i < 6; i++) {
      const ang = timeSec * 0.9 + (i / 6) * Math.PI * 2;
      const ox = centerX + Math.cos(ang) * (planetRadius * 1.24);
      const oy = centerY + Math.sin(ang) * (planetRadius * 0.42);
      ctx.fillStyle = vfx.accentColor;
      ctx.beginPath();
      ctx.arc(ox, oy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (vfx.kind === 'rogue_flyby') {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(targetX, targetY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(targetX, targetY, 17, 0, Math.PI * 2);
    ctx.stroke();
  } else if (vfx.kind === 'hunter_photoid') {
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(targetX, targetY, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(targetX - 22, targetY);
    ctx.lineTo(targetX + 22, targetY);
    ctx.moveTo(targetX, targetY - 22);
    ctx.lineTo(targetX, targetY + 22);
    ctx.stroke();
  } else if (vfx.kind === 'nebula_shroud') {
    const neb = ctx.createRadialGradient(targetX, targetY, 4, targetX, targetY, 42);
    neb.addColorStop(0, 'rgba(168, 85, 247, 0.35)');
    neb.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = neb;
    ctx.beginPath();
    ctx.arc(targetX, targetY, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawLeaderCallout(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  targetY: number,
  boxX: number,
  boxY: number,
  boxH: number,
  accentColor: string,
  timeSec: number
): void {
  ctx.save();

  // 目標點脈動準星
  const reticleR = 7 + Math.sin(timeSec * 5) * 1.5;
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(targetX, targetY, reticleR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(targetX, targetY, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // 折線引導線 (Target -> Elbow -> Thumbnail Box)
  const attachX = boxX;
  const attachY = boxY + boxH * 0.5;
  const elbowX = boxX - 22;
  const elbowY = attachY;

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.moveTo(targetX, targetY);
  ctx.lineTo(elbowX, elbowY);
  ctx.lineTo(attachX, attachY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

function drawThumbnailBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  vfx: ActiveVfx,
  timeSec: number
): void {
  ctx.save();

  // 縮圖外框背景
  ctx.fillStyle = vfx.isCrisis ? 'rgba(28, 7, 9, 0.92)' : 'rgba(2, 6, 23, 0.9)';
  ctx.strokeStyle = vfx.isCrisis ? '#facc15' : vfx.accentColor;
  ctx.lineWidth = vfx.isCrisis ? 1.5 : 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  // 危機模式：縮圖框頂部與底部加上紅黃警戒邊條
  if (vfx.isCrisis) {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x + 1, y + 1, w - 2, 4);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 1, y + h - 5, w - 2, 4);
  }

  // 內部動態特寫畫面區
  const sceneX = x + 10;
  const sceneY = y + 32;
  const sceneW = w - 20;
  const sceneH = h - 72;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(sceneX, sceneY, sceneW, sceneH, 6);
  ctx.clip();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(sceneX, sceneY, sceneW, sceneH);

  // 將向量場景等比例放大填滿特寫視窗
  const baseW = 152;
  const baseH = 54;
  ctx.save();
  ctx.translate(sceneX, sceneY);
  ctx.scale(sceneW / baseW, sceneH / baseH);
  drawThumbnailScene(ctx, vfx.kind, 0, 0, baseW, baseH, vfx.accentColor, timeSec);
  ctx.restore();
  ctx.restore();

  // 頂部標籤
  ctx.fillStyle = vfx.accentColor;
  ctx.font = 'bold 14px ui-monospace, monospace';
  ctx.fillText(vfx.badge, x + 12, y + 22, w - 24);

  // 底部說明文字（放大字級並支援雙行自動換行）
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '13.5px sans-serif';
  const maxTextW = w - 24;
  const chars = Array.from(vfx.caption);
  let line1 = '';
  let line2 = '';
  for (let i = 0; i < chars.length; i++) {
    const test = line1 + chars[i];
    if (ctx.measureText(test).width <= maxTextW) {
      line1 = test;
    } else {
      line2 = chars.slice(i).join('');
      break;
    }
  }
  if (line2) {
    while (line2.length > 1 && ctx.measureText(`${line2}…`).width > maxTextW) {
      line2 = line2.slice(0, -1);
    }
    ctx.fillText(line1, x + 12, y + h - 22);
    ctx.fillText(line2.length < chars.length - line1.length ? `${line2}…` : line2, x + 12, y + h - 7);
  } else {
    ctx.fillText(line1, x + 12, y + h - 14);
  }

  ctx.restore();
}

function drawThumbnailScene(
  ctx: CanvasRenderingContext2D,
  kind: VfxKind,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
  timeSec: number
): void {
  const cx = x + w * 0.5;
  const cy = y + h * 0.55;

  if (kind === 'surface_fire') {
    // 礦場地形 + 井架剪影 + 動態燃燒火焰
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w * 0.28, y + h * 0.52);
    ctx.lineTo(x + w * 0.62, y + h * 0.68);
    ctx.lineTo(x + w, y + h * 0.45);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // 礦場建築剪影
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 18, cy + 2, 36, 14);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 2);
    ctx.lineTo(cx, cy - 12);
    ctx.lineTo(cx + 8, cy + 2);
    ctx.stroke();

    // 動態火焰與黑煙
    for (let i = 0; i < 5; i++) {
      const fx = cx - 12 + i * 6;
      const flameH = 9 + Math.sin(timeSec * 12 + i * 1.7) * 5;
      ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#facc15';
      ctx.beginPath();
      ctx.moveTo(fx - 4, cy + 6);
      ctx.lineTo(fx, cy + 6 - flameH);
      ctx.lineTo(fx + 4, cy + 6);
      ctx.closePath();
      ctx.fill();

      const smokeY = cy - 8 - ((timeSec * 14 + i * 5) % 18);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.beginPath();
      ctx.arc(fx + Math.sin(timeSec * 3 + i) * 3, smokeY, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'labor_strike') {
    // 礦區罷工停擺縮圖：靜止礦場井架 + 封鎖警示線
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y + h * 0.72, w, h * 0.28);

    ctx.fillStyle = '#475569';
    ctx.fillRect(cx - 16, cy + 2, 32, 12);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy + 2);
    ctx.lineTo(cx, cy - 11);
    ctx.lineTo(cx + 7, cy + 2);
    ctx.stroke();

    // 黃黑封鎖線閃爍
    const blink = Math.sin(timeSec * 4) > 0 ? 0.9 : 0.45;
    ctx.strokeStyle = `rgba(250, 204, 21, ${blink})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x + 12, cy + 12);
    ctx.lineTo(x + w - 12, cy + 12);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (kind === 'array_construction') {
    // 射電望遠鏡陣列縮圖：地平線 + 主副拋物面射電望遠鏡 + 三腳饋源支臂 + 定向深空電波
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y + h * 0.78, w, h * 0.22);

    const drawRadioDish = (
      dishX: number,
      groundY: number,
      dishRadius: number,
      tiltAngle: number,
      isPrimary: boolean
    ) => {
      // A 型桁架底座
      const baseW = dishRadius * 0.65;
      const pivotY = groundY - dishRadius * 0.68;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = isPrimary ? 1.5 : 1.1;
      ctx.beginPath();
      ctx.moveTo(dishX - baseW, groundY);
      ctx.lineTo(dishX, pivotY);
      ctx.lineTo(dishX + baseW, groundY);
      ctx.moveTo(dishX - baseW * 0.55, groundY - dishRadius * 0.28);
      ctx.lineTo(dishX + baseW * 0.55, groundY - dishRadius * 0.28);
      ctx.stroke();

      // 仰角轉軸與拋物面反射盤
      ctx.save();
      ctx.translate(dishX, pivotY);
      ctx.rotate(tiltAngle);

      // 碟盤背面支撐結構
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.strokeStyle = isPrimary ? '#38bdf8' : '#7dd3fc';
      ctx.lineWidth = isPrimary ? 2.1 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, dishRadius, Math.PI * 0.15, Math.PI * 0.85);
      ctx.fill();
      ctx.stroke();

      // 三腳饋源支臂指向焦點（向上方深空）
      const focalY = -dishRadius * 0.78;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = isPrimary ? 1.2 : 0.9;
      ctx.beginPath();
      ctx.moveTo(-dishRadius * 0.72, dishRadius * 0.42);
      ctx.lineTo(0, focalY);
      ctx.lineTo(dishRadius * 0.72, dishRadius * 0.42);
      ctx.moveTo(0, dishRadius * 0.96);
      ctx.lineTo(0, focalY);
      ctx.stroke();

      // 焦點饋源接收器發光點
      const pulse = 0.7 + 0.3 * Math.sin(timeSec * 6);
      ctx.fillStyle = isPrimary ? `rgba(250, 204, 21, ${pulse})` : '#bae6fd';
      ctx.beginPath();
      ctx.arc(0, focalY, isPrimary ? 2.4 : 1.6, 0, Math.PI * 2);
      ctx.fill();

      // 自焦點向外發射的深空射電波紋
      if (isPrimary) {
        for (let i = 0; i < 3; i++) {
          const p = (timeSec * 0.9 + i * 0.33) % 1;
          ctx.strokeStyle = `rgba(125, 211, 252, ${1 - p})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, focalY, 4 + p * 16, -Math.PI * 0.8, -Math.PI * 0.2);
          ctx.stroke();
        }
      }

      ctx.restore();
    };

    const groundY = y + h * 0.78;
    const sweep = Math.sin(timeSec * 0.7) * 0.08;
    drawRadioDish(cx - 42, groundY, 11, 0.42 + sweep, false);
    drawRadioDish(cx + 2, groundY, 17, 0.48 + sweep, true);
    drawRadioDish(cx + 46, groundY, 11, 0.54 + sweep, false);
  } else if (kind === 'eco_restore') {
    // 生態與電網休養縮圖：穩定綠能波形與復甦光點
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(x, y + h * 0.7, w, h * 0.3);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let px = 0; px <= w; px += 4) {
      const py = cy + Math.sin(px * 0.1 + timeSec * 2.5) * 6;
      if (px === 0) ctx.moveTo(x + px, py);
      else ctx.lineTo(x + px, py);
    }
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
      const py = y + h - 8 - ((timeSec * 12 + i * 9) % (h - 12));
      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.arc(x + 18 + i * 26, py, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'voyager_pale_blue_dot') {
    // 「黯淡藍點（Pale Blue Dot）」+ 鍍金唱片特寫
    const sunRayGrad = ctx.createLinearGradient(x + w * 0.25, y, x + w * 0.65, y + h);
    sunRayGrad.addColorStop(0, 'rgba(253, 224, 71, 0)');
    sunRayGrad.addColorStop(0.5, 'rgba(253, 224, 71, 0.22)');
    sunRayGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = sunRayGrad;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.3, y);
    ctx.lineTo(x + w * 0.52, y);
    ctx.lineTo(x + w * 0.72, y + h);
    ctx.lineTo(x + w * 0.45, y + h);
    ctx.closePath();
    ctx.fill();

    // 懸浮在光束中的黯淡藍點（Pale Blue Dot）
    const dotX = x + w * 0.48;
    const dotY = y + h * 0.46;
    const dotGlow = 5 + Math.sin(timeSec * 2.5) * 1.5;
    const blueGlow = ctx.createRadialGradient(dotX, dotY, 0.5, dotX, dotY, dotGlow);
    blueGlow.addColorStop(0, '#bae6fd');
    blueGlow.addColorStop(0.45, 'rgba(56, 189, 248, 0.75)');
    blueGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = blueGlow;
    ctx.beginPath();
    ctx.arc(dotX, dotY, dotGlow, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(dotX, dotY, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // 右側鍍金唱片
    const discX = x + w * 0.78;
    const discY = y + h * 0.54;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(discX, discY, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(discX, discY, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(discX, discY, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'asteroid_shatter') {
    // 擊碎彗星化為發光星雲縮圖
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 28);
    grad.addColorStop(0, 'rgba(186, 230, 253, 0.9)');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.45)');
    grad.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + timeSec * 0.6;
      const r = 6 + ((i * 5) % 16);
      ctx.fillStyle = i % 3 === 0 ? '#fde68a' : '#7dd3fc';
      ctx.fillRect(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r * 0.65, 2.5, 2.5);
    }
  } else if (kind === 'asteroid_incoming') {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x + 12, y + h - 8);
    ctx.lineTo(x + w - 18, y + 10);
    ctx.stroke();
    ctx.setLineDash([]);

    const mx = cx + Math.sin(timeSec * 2) * 3;
    const my = cy - Math.sin(timeSec * 2) * 2;
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(mx, my, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(mx, my, 12, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'solar_flare') {
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const offset = ((timeSec * 24 + i * 18) % 54) - 10;
      ctx.beginPath();
      ctx.arc(x + offset, cy, 18, -0.7, 0.7);
      ctx.stroke();
    }
  } else if (kind === 'bio_hazard') {
    // 顯微鏡下的噬菌體／微生物細胞群
    for (let i = 0; i < 4; i++) {
      const bx = x + 28 + i * 32;
      const by = cy + Math.sin(timeSec * 2.5 + i * 1.6) * 8;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // 纖毛／噬菌體觸腳
      ctx.beginPath();
      ctx.moveTo(bx - 5, by + 6);
      ctx.lineTo(bx - 8, by + 12);
      ctx.moveTo(bx + 5, by + 6);
      ctx.lineTo(bx + 8, by + 12);
      ctx.stroke();
    }
  } else if (kind === 'deep_sea_vent') {
    // 深海熱泉噴口與矽基晶體前驅
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(cx - 22, y + h);
    ctx.lineTo(cx - 8, cy + 4);
    ctx.lineTo(cx + 8, cy + 4);
    ctx.lineTo(cx + 22, y + h);
    ctx.closePath();
    ctx.fill();

    // 矽基發光晶體與上升氣泡
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 12, y + h - 4);
    ctx.lineTo(cx - 16, cy - 2);
    ctx.lineTo(cx - 8, y + h - 4);
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
      const by = cy - ((timeSec * 18 + i * 8) % 24);
      ctx.fillStyle = 'rgba(94, 234, 212, 0.75)';
      ctx.beginPath();
      ctx.arc(cx + Math.sin(timeSec * 4 + i) * 6, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'dyson_sphere') {
    // 恆星核心 + 戴森球多層交錯集能環與光帆節點
    const starGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 16);
    starGrad.addColorStop(0, '#fef9c3');
    starGrad.addColorStop(0.55, 'rgba(250, 204, 21, 0.75)');
    starGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = starGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();

    // 三層交錯戴森結構環
    const tilts = [-0.55, 0.45, 1.35];
    tilts.forEach((tilt, idx) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt + timeSec * (idx % 2 === 0 ? 0.35 : -0.28));
      ctx.strokeStyle = idx === 1 ? 'rgba(56, 189, 248, 0.75)' : 'rgba(250, 204, 21, 0.8)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(0, 0, 25, 9.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 軌道上的戴森光帆板
      for (let s = 0; s < 3; s++) {
        const ang = timeSec * (1.2 + idx * 0.35) + (s * Math.PI * 2) / 3;
        const sx = Math.cos(ang) * 25;
        const sy = Math.sin(ang) * 9.5;
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(sx - 2, sy - 1.5, 4, 3);
      }
      ctx.restore();
    });

    // 定向微波能量束射向右側接收端
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy + 4);
    ctx.lineTo(x + w - 10, cy + 12);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (kind === 'fusion_tokamak') {
    // 磁約束核融合電漿環／戴森集能環
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 26, 13, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 26, 13, 0, 0, Math.PI * 2);
    ctx.stroke();

    const pAng = timeSec * 4;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(pAng) * 26, cy + Math.sin(pAng) * 13, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'ai_matrix') {
    // 量子／矽基 AI 核心與神經線路
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 18, cy);
    ctx.lineTo(cx - 12, cy);
    ctx.moveTo(cx + 12, cy);
    ctx.lineTo(x + w - 18, cy);
    ctx.moveTo(cx, y + 6);
    ctx.lineTo(cx, cy - 12);
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx, y + h - 6);
    ctx.stroke();

    ctx.strokeRect(cx - 11, cy - 11, 22, 22);
    const eyeR = 4 + Math.sin(timeSec * 6) * 1.5;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(cx, cy, eyeR, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'nebula_shroud') {
    // 星際暗星雲遮蔽發光恆星
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx - 8, cy - 2, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(30, 27, 75, 0.88)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(cx + i * 10 - 6, cy + Math.sin(timeSec + i) * 3, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'rogue_flyby') {
    // 流浪行星掠過軌道線
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.ellipse(cx - 24, cy + 10, 42, 16, -0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const rx = cx + 14 + Math.sin(timeSec * 1.8) * 6;
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(rx, cy - 4, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(rx, cy - 4, 10, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'soc_crowd') {
    // 社會人群與思潮擴散波
    for (let i = -2; i <= 2; i++) {
      const px = cx + i * 18;
      ctx.fillStyle = i === 0 ? accent : '#94a3b8';
      ctx.beginPath();
      ctx.arc(px, cy + 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, cy + 15, 7, Math.PI, 0);
      ctx.fill();
    }
    const waveR = 8 + ((timeSec * 16) % 16);
    ctx.strokeStyle = `rgba(192, 132, 252, ${Math.max(0, 1 - waveR / 24)})`;
    ctx.beginPath();
    ctx.arc(cx, cy - 6, waveR, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();
  } else if (kind === 'ark_pilgrimage') {
    // 末日太空朝聖船隊駛向深空
    for (let i = 0; i < 3; i++) {
      const sx = x + 26 + ((timeSec * 22 + i * 32) % (w - 40));
      const sy = cy - 10 + i * 11;
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(sx + 8, sy);
      ctx.lineTo(sx - 4, sy - 4);
      ctx.lineTo(sx - 4, sy + 4);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx - 5, sy);
      ctx.lineTo(sx - 16, sy);
      ctx.stroke();
    }
  } else if (kind === 'hunter_photoid') {
    // 獵人紅外準星鎖定恆星＋光粒來襲
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy);
    ctx.lineTo(cx + 22, cy);
    ctx.moveTo(cx, cy - 20);
    ctx.lineTo(cx, cy + 20);
    ctx.stroke();

    const pX = x + w - ((timeSec * 70) % w);
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pX, cy - 8);
    ctx.lineTo(pX + 16, cy - 8);
    ctx.stroke();
  } else {
    // 深空射電脈衝與星際座標波形
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let px = 0; px <= w; px += 4) {
      const py = cy + Math.sin(px * 0.16 + timeSec * 5) * 9;
      if (px === 0) ctx.moveTo(x + px, py);
      else ctx.lineTo(x + px, py);
    }
    ctx.stroke();
  }
}
