import { useState, useEffect } from 'react';

const DEFAULT_OPTIONS = [
  { id: 1, text: '電影週' }, { id: 2, text: 'vlog週' }, { id: 3, text: 'plog週' },
  { id: 4, text: 'AI週' }, { id: 5, text: '戒糖週' }, { id: 6, text: '股票週' },
  { id: 7, text: '練習演講週' }, { id: 8, text: '閱讀週' }, { id: 9, text: '畫畫週' },
  { id: 10, text: '學系週' }, { id: 11, text: '脫口秀週' }, { id: 12, text: '冥想週' },
  { id: 13, text: '喝水週' }, { id: 14, text: '多益週' }, { id: 15, text: '情緒週' },
  { id: 16, text: '跳舞週' }, { id: 17, text: '體態週' }, { id: 18, text: '英文週' },
  { id: 19, text: '養生週' }, { id: 20, text: '辯論週' }, { id: 21, text: 'podcast週' },
  { id: 22, text: '辯論週' }, { id: 23, text: 'TED週' }, { id: 24, text: '不吃零食週' },
  { id: 25, text: '睡前拉筋週' }, { id: 26, text: '自由週' }, { id: 27, text: '自由週' },
  { id: 28, text: '自由週' }, { id: 29, text: '自由週' }, { id: 30, text: '自由週' },
];

const COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
  '#98D8C8', '#F06292', '#AED581', '#FFD54F',
  '#4DB6AC', '#7986CB', '#FF8A65', '#BA68C8'
];

interface Option {
  id: number;
  text: string;
}

const polarToCartesian = (centerX: number, centerY: number, radius: number, angleInDegrees: number) => {
  const angleInRadians = (angleInDegrees - 90) * (Math.PI / 180.0);
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  };
};

const safeGetStorage = (key: string, fallback: Option[]): Option[] => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

const safeSetStorage = (key: string, value: Option[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

export default function App() {
  const [options, setOptions] = useState<Option[]>(() => safeGetStorage('wheel_options_data', DEFAULT_OPTIONS));
  const [newOption, setNewOption] = useState('');
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<Option | null>(null);
  const [lastDeleted, setLastDeleted] = useState<Option | null>(null);
  const [showUndo, setShowUndo] = useState(false);

  useEffect(() => {
    safeSetStorage('wheel_options_data', options);
  }, [options]);

  const handleAddOption = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOption.trim() || isSpinning) return;
    setOptions(prev => [...prev, { id: Date.now(), text: newOption.trim() }]);
    setNewOption('');
    setLastDeleted(null);
    setShowUndo(false);
  };

  const handleRemoveOption = (id: number) => {
    if (isSpinning) return;
    const itemToDelete = options.find(opt => opt.id === id);
    setOptions(prev => prev.filter(opt => opt.id !== id));
    if (itemToDelete) setLastDeleted(itemToDelete);
    setShowUndo(true);
  };

  const handleUndo = () => {
    if (!lastDeleted || isSpinning) return;
    setOptions(prev => [...prev, lastDeleted!]);
    setLastDeleted(null);
    setShowUndo(false);
  };

  const handleShuffle = () => {
    if (isSpinning || options.length <= 1) return;
    const shuffled = [...options];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setOptions(shuffled);
    setShowUndo(false);
  };

  const handleReset = () => {
    if (isSpinning) return;
    if (window.confirm('確定要重置回預設的 30 個主題嗎？')) {
      setOptions(DEFAULT_OPTIONS);
      setLastDeleted(null);
      setShowUndo(false);
    }
  };

  const handleSpin = () => {
    if (isSpinning || options.length <= 1) return;
    setIsSpinning(true);
    setWinner(null);
    setShowUndo(false);

    const targetIndex = Math.floor(Math.random() * options.length);
    const sliceAngle = 360 / options.length;
    const centerAngle = targetIndex * sliceAngle + sliceAngle / 2;
    const padding = sliceAngle * 0.1;
    const randomOffset = (Math.random() - 0.5) * (sliceAngle - 2 * padding);
    const currentSpins = Math.floor(rotation / 360);
    const baseRotation = (currentSpins + 6) * 360;
    const newRotation = baseRotation + (360 - centerAngle + randomOffset);

    setRotation(newRotation);
    setTimeout(() => {
      setIsSpinning(false);
      setWinner(options[targetIndex]);
    }, 5000);
  };

  const renderSlice = (index: number, total: number) => {
    if (total === 1) {
      return <circle key="single" cx="50" cy="50" r="50" fill={COLORS[0]} />;
    }
    const sliceAngle = 360 / total;
    const start = polarToCartesian(50, 50, 50, (index + 1) * sliceAngle);
    const end = polarToCartesian(50, 50, 50, index * sliceAngle);
    const largeArcFlag = sliceAngle <= 180 ? '0' : '1';
    const pathData = `M 50 50 L ${start.x} ${start.y} A 50 50 0 ${largeArcFlag} 0 ${end.x} ${end.y} Z`;
    return <path key={`slice-${index}`} d={pathData} fill={COLORS[index % COLORS.length]} stroke="#fff" strokeWidth="0.5" />;
  };

  const renderText = (option: Option, index: number, total: number) => {
    if (total === 1) return null;
    const sliceAngle = 360 / total;
    const textAngle = index * sliceAngle + sliceAngle / 2;
    const isRadial = total > 12;
    const fontSize = total > 24 ? 2.5 : total > 12 ? 3 : total > 8 ? 3.5 : 5;
    const displayText = option.text.length > 8 && !isRadial ? option.text.substring(0, 8) + '...' : option.text;
    return (
      <g key={`text-${index}`} transform={`rotate(${textAngle}, 50, 50)`}>
        {isRadial ? (
          <text x="50" y="6" textAnchor="end" transform="rotate(-90, 50, 6)"
            fill="white" fontSize={fontSize} fontWeight="bold" dominantBaseline="middle">
            {displayText}
          </text>
        ) : (
          <text x="50" y="18" textAnchor="middle" fill="white" fontSize={fontSize} fontWeight="bold" dominantBaseline="middle">
            {displayText}
          </text>
        )}
      </g>
    );
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f1f5f9, #e2e8f0)', padding: '2rem', fontFamily: 'sans-serif', color: '#1e293b' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: '2rem', justifyContent: 'center', alignItems: 'flex-start' }}>

        {/* 左側：轉盤 */}
        <div style={{ flex: '1 1 380px', background: 'white', borderRadius: '1.5rem', padding: '2rem', boxShadow: '0 10px 40px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 'bold', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span>🏆</span> 主題週轉盤
          </h1>

          <div style={{ position: 'relative', width: '100%', maxWidth: '360px', aspectRatio: '1' }}>
            <div style={{ position: 'absolute', top: '-20px', left: '50%', transform: 'translateX(-50%)', zIndex: 20 }}>
              <svg width="36" height="36" viewBox="0 0 24 24">
                <path d="M12 22l-9-16h18z" fill="#ef4444" stroke="white" strokeWidth="2" strokeLinejoin="round" />
              </svg>
            </div>

            <div style={{
              width: '100%', height: '100%', borderRadius: '50%',
              boxShadow: '0 0 0 6px white, 0 8px 32px rgba(0,0,0,0.2)',
              overflow: 'hidden', position: 'relative',
              transform: `rotate(${rotation}deg)`,
              transition: isSpinning ? 'transform 5s cubic-bezier(0.1, 0.9, 0.2, 1)' : 'none',
            }}>
              <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                <g transform="rotate(90, 50, 50)">
                  {options.map((_, i) => renderSlice(i, options.length))}
                  {options.map((opt, i) => renderText(opt, i, options.length))}
                </g>
              </svg>
            </div>

            <div style={{
              position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
              width: '56px', height: '56px', background: 'white', borderRadius: '50%',
              boxShadow: '0 2px 12px rgba(0,0,0,0.15)', border: '4px solid #e2e8f0', zIndex: 10,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{ width: '20px', height: '20px', background: '#e2e8f0', borderRadius: '50%' }} />
            </div>
          </div>

          <button onClick={handleSpin} disabled={isSpinning || options.length <= 1} style={{
            marginTop: '2.5rem', padding: '1rem 3rem', borderRadius: '9999px', fontSize: '1.1rem', fontWeight: 'bold',
            border: 'none', cursor: isSpinning || options.length <= 1 ? 'not-allowed' : 'pointer',
            background: isSpinning || options.length <= 1 ? '#cbd5e1' : 'linear-gradient(135deg, #6366f1, #9333ea)',
            color: isSpinning || options.length <= 1 ? '#94a3b8' : 'white',
            boxShadow: isSpinning || options.length <= 1 ? 'none' : '0 4px 20px rgba(99,102,241,0.4)',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
          }}>
            {isSpinning ? '⟳ 旋轉中...' : '▶ 抽出下週主題！'}
          </button>
        </div>

        {/* 右側：清單 */}
        <div style={{ flex: '1 1 300px', background: 'white', borderRadius: '1.5rem', padding: '1.5rem', boxShadow: '0 10px 40px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column', height: '600px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#475569' }}>候選主題清單</h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={handleReset} disabled={isSpinning} style={{ padding: '0.5rem 0.75rem', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '0.75rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold', color: '#64748b' }}>
                ↺ 重置
              </button>
              <button onClick={handleShuffle} disabled={isSpinning || options.length <= 1} style={{ padding: '0.5rem 0.75rem', background: '#eef2ff', border: '1px solid #c7d2fe', borderRadius: '0.75rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold', color: '#4f46e5' }}>
                ⇄ 打亂
              </button>
            </div>
          </div>

          <form onSubmit={handleAddOption} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
            <input type="text" value={newOption} onChange={e => setNewOption(e.target.value)}
              placeholder="新增更多主題週..." disabled={isSpinning}
              style={{ flex: 1, padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', background: '#f8fafc', fontSize: '0.9rem', outline: 'none' }} />
            <button type="submit" disabled={isSpinning || !newOption.trim()} style={{ padding: '0.75rem 1rem', background: '#6366f1', color: 'white', border: 'none', borderRadius: '0.75rem', cursor: 'pointer', fontSize: '1.2rem' }}>
              +
            </button>
          </form>

          {showUndo && lastDeleted && !isSpinning && (
            <div style={{ marginBottom: '0.75rem', padding: '0.75rem', background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', color: '#92400e' }}>已刪除「{lastDeleted.text}」</span>
              <button onClick={handleUndo} style={{ background: '#fef3c7', border: 'none', borderRadius: '0.5rem', padding: '0.3rem 0.75rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold', color: '#d97706' }}>
                ↩ 復原
              </button>
            </div>
          )}

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {options.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#94a3b8', marginTop: '2rem' }}>清單空空的，快新增幾個選項吧！</p>
            ) : (
              options.map((opt, index) => (
                <div key={opt.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: '#f8fafc', borderRadius: '0.75rem', border: '1px solid #f1f5f9' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
                    <div style={{ width: '14px', height: '14px', borderRadius: '50%', flexShrink: 0, background: COLORS[index % COLORS.length] }} />
                    <span style={{ fontWeight: '500', color: '#334155', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{opt.text}</span>
                  </div>
                  <button onClick={() => handleRemoveOption(opt.id)} disabled={isSpinning} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', fontSize: '1.1rem', padding: '0.25rem 0.5rem' }}>
                    🗑
                  </button>
                </div>
              ))
            )}
          </div>

          <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#94a3b8' }}>
            <span>目前共 {options.length} 個主題</span>
            <span style={{ background: '#dbeafe', color: '#1d4ed8', padding: '0.2rem 0.5rem', borderRadius: '9999px', fontSize: '0.75rem' }}>本機瀏覽器已存檔</span>
          </div>
        </div>
      </div>

      {/* 中獎 Modal */}
      {winner && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)' }}>
          <div style={{ background: 'white', borderRadius: '1.5rem', padding: '2rem', maxWidth: '360px', width: '100%', boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={() => setWinner(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.5rem', color: '#94a3b8' }}>✕</button>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ width: '80px', height: '80px', background: '#fef9c3', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', fontSize: '2.5rem' }}>🏆</div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>下週主題是：</h3>
              <div style={{ fontSize: '1.8rem', fontWeight: '900', color: '#4f46e5', margin: '1.5rem 0', padding: '1rem', background: '#eef2ff', borderRadius: '1rem', border: '1px solid #c7d2fe' }}>
                {winner.text}
              </div>
              <button onClick={() => setWinner(null)} style={{ width: '100%', padding: '1rem', background: '#0f172a', color: 'white', border: 'none', borderRadius: '0.75rem', fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer' }}>
                接受挑戰！
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}