import React from 'react';

export type SchematicType =
  | 'eco_restore'    // 生態修復與休養生息（動態生長波紋與綠葉核心）
  | 'radio_boost'    // 射電陣列建設（定向電磁波發射）
  | 'energy_grid'    // 能源與電網調度（脈衝電流方波）
  | 'shield_defense' // 防禦與隔離（六角力場護盾）
  | 'gamble_risk'    // 高風險賭注（不穩定電漿核心震盪）
  | 'social_unity'   // 社會凝聚與外交（雙軌共振環）
  | 'ai_quantum'     // 量子算力與 AI（旋轉幾何矩陣）
  | 'halt_retreat';  // 緊急停機與保守退讓（警告紅框與收斂波）

interface ChoiceSchematicProps {
  type?: SchematicType;
  isHovered?: boolean;
}

export const ChoiceSchematic: React.FC<ChoiceSchematicProps> = ({
  type = 'radio_boost',
  isHovered = false,
}) => {
  return (
    <div
      style={{
        ...schematicStyles.box,
        borderColor: isHovered ? '#38bdf8' : '#1e293b',
        boxShadow: isHovered ? '0 0 12px rgba(56, 189, 248, 0.25)' : 'none',
      }}
    >
      {/* 內嵌純 CSS 微動畫規則 */}
      <style>{`
        @keyframes spinSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pulseRing {
          0% { transform: scale(0.6); opacity: 0.9; }
          100% { transform: scale(1.45); opacity: 0; }
        }
        @keyframes waveDash {
          to { stroke-dashoffset: -24; }
        }
        @keyframes blinkCore {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
      `}</style>

      <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
        {/* 背景微弱網格線 */}
        <circle cx="32" cy="32" r="26" stroke="#1e293b" strokeWidth="1" strokeDasharray="2 3" />

        {/* 1. 生態修復與休養生息 */}
        {type === 'eco_restore' && (
          <g>
            <circle
              cx="32"
              cy="32"
              r="18"
              stroke="#4ade80"
              strokeWidth="1.5"
              style={{
                transformOrigin: '32px 32px',
                animation: `pulseRing ${isHovered ? '1.2s' : '2.4s'} infinite ease-out`,
              }}
            />
            <path
              d="M32 44 C32 30, 44 26, 44 18 C34 18, 30 26, 32 44 Z"
              fill="rgba(74, 222, 128, 0.25)"
              stroke="#4ade80"
              strokeWidth="1.8"
            />
            <path
              d="M32 44 C32 34, 21 31, 21 24 C29 24, 32 30, 32 44 Z"
              fill="rgba(74, 222, 128, 0.15)"
              stroke="#86efac"
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* 2. 射電陣列建設與深空訊號 */}
        {type === 'radio_boost' && (
          <g>
            <path
              d="M20 44 Q32 34 44 44"
              stroke="#38bdf8"
              strokeWidth="2"
              fill="none"
            />
            <line x1="32" y1="39" x2="32" y2="28" stroke="#38bdf8" strokeWidth="2" />
            <circle cx="32" cy="26" r="2.5" fill="#7dd3fc" />
            <path
              d="M22 22 A14 14 0 0 1 42 22"
              stroke="#38bdf8"
              strokeWidth="1.6"
              strokeLinecap="round"
              style={{
                animation: `blinkCore ${isHovered ? '0.8s' : '1.8s'} infinite`,
              }}
            />
            <path
              d="M16 16 A22 22 0 0 1 48 16"
              stroke="#7dd3fc"
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.65"
            />
          </g>
        )}

        {/* 3. 能源與電網調度 */}
        {type === 'energy_grid' && (
          <g>
            <polyline
              points="10,32 22,32 27,18 35,46 41,28 54,28"
              stroke="#facc15"
              strokeWidth="2"
              fill="none"
              strokeDasharray="12 4"
              style={{
                animation: `waveDash ${isHovered ? '0.6s' : '1.4s'} linear infinite`,
              }}
            />
            <circle cx="32" cy="32" r="20" stroke="rgba(250, 204, 21, 0.25)" strokeWidth="1" />
          </g>
        )}

        {/* 4. 防禦護盾與隔離 */}
        {type === 'shield_defense' && (
          <g>
            <polygon
              points="32,12 48,21 48,43 32,52 16,43 16,21"
              stroke="#38bdf8"
              strokeWidth="1.8"
              fill="rgba(56, 189, 248, 0.1)"
              style={{
                transformOrigin: '32px 32px',
                animation: `spinSlow ${isHovered ? '6s' : '16s'} linear infinite`,
              }}
            />
            <circle cx="32" cy="32" r="7" stroke="#bae6fd" strokeWidth="1.8" />
          </g>
        )}

        {/* 5. 高風險賭注（不穩定電漿核） */}
        {type === 'gamble_risk' && (
          <g>
            <polygon
              points="32,13 50,45 14,45"
              stroke="#f59e0b"
              strokeWidth="1.8"
              fill="rgba(245, 158, 11, 0.14)"
            />
            <circle
              cx="32"
              cy="35"
              r="5"
              fill="#fbbf24"
              style={{
                animation: `blinkCore ${isHovered ? '0.4s' : '1s'} infinite`,
              }}
            />
          </g>
        )}

        {/* 6. 社會凝聚與人文共識 */}
        {type === 'social_unity' && (
          <g>
            <circle cx="26" cy="32" r="11" stroke="#c084fc" strokeWidth="1.8" fill="rgba(192, 132, 252, 0.1)" />
            <circle cx="38" cy="32" r="11" stroke="#e879f9" strokeWidth="1.8" fill="rgba(232, 121, 249, 0.1)" />
          </g>
        )}

        {/* 7. 量子算力與 AI 矩陣 */}
        {type === 'ai_quantum' && (
          <g
            style={{
              transformOrigin: '32px 32px',
              animation: `spinSlow ${isHovered ? '4s' : '12s'} linear infinite`,
            }}
          >
            <rect x="20" y="20" width="24" height="24" stroke="#2dd4bf" strokeWidth="1.6" />
            <rect
              x="20"
              y="20"
              width="24"
              height="24"
              stroke="#38bdf8"
              strokeWidth="1.6"
              transform="rotate(45 32 32)"
            />
            <circle cx="32" cy="32" r="3.5" fill="#f8fafc" />
          </g>
        )}

        {/* 8. 緊急停機 / 不可抗力受阻 */}
        {type === 'halt_retreat' && (
          <g>
            <circle cx="32" cy="32" r="16" stroke="#ef4444" strokeWidth="1.8" fill="rgba(239, 68, 68, 0.12)" />
            <line x1="24" y1="24" x2="40" y2="40" stroke="#f87171" strokeWidth="2.2" />
            <line x1="40" y1="24" x2="24" y2="40" stroke="#f87171" strokeWidth="2.2" />
          </g>
        )}
      </svg>
    </div>
  );
};

const schematicStyles: Record<string, React.CSSProperties> = {
  box: {
    width: '64px',
    height: '64px',
    minWidth: '64px',
    borderRadius: '8px',
    backgroundColor: '#020617',
    border: '1px solid #1e293b',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s ease',
  },
};