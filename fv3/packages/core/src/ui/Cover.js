// Generated product / store artwork. Same title -> same cover, always. No image files needed.
const PALETTES = [
  ['#4F46E5', '#7C3AED', '#FDB022'],
  ['#312E81', '#4F46E5', '#8F85F8'],
  ['#0F0D2E', '#4338CA', '#FDB022'],
  ['#3730A3', '#6366F1', '#FEC84B'],
  ['#1A1747', '#6B5FF2', '#F79009'],
  ['#4338CA', '#9333EA', '#FEDF89'],
  ['#272366', '#4F46E5', '#B6AFFC'],
];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function Pattern({ kind, c, h }) {
  const a = (h % 40) + 20;
  switch (kind) {
    case 0: // rings
      return <g fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="1.2">{[28, 52, 76, 100].map((r) => <circle key={r} cx={150 + (h % 30)} cy={30 + (h % 25)} r={r} />)}</g>;
    case 1: // diagonal bars
      return <g stroke="#fff" strokeOpacity=".12" strokeWidth="10">{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${-20 + i * 42} 130 L${50 + i * 42} -10`} />)}</g>;
    case 2: // dot lattice
      return <g fill="#fff" fillOpacity=".2">{Array.from({ length: 5 }).flatMap((_, y) => Array.from({ length: 11 }).map((__, x) => <circle key={`${x}-${y}`} cx={12 + x * 20} cy={14 + y * 24} r="1.6" />))}</g>;
    case 3: // stacked layers
      return <g fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="1.4">{[0, 1, 2, 3].map((i) => <path key={i} d={`M20 ${88 - i * 14} L100 ${52 - i * 14} L180 ${88 - i * 14} L100 ${124 - i * 14} Z`} />)}</g>;
    case 4: // waves
      return <g fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="1.5">{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M-10 ${38 + i * 18} Q 40 ${10 + i * 18 + a / 4} 90 ${38 + i * 18} T 210 ${38 + i * 18}`} />)}</g>;
    default: // grid
      return <g stroke="#fff" strokeOpacity=".13" strokeWidth="1">{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <path key={i} d={`M${i * 24} 0V130M0 ${i * 16}H220`} />)}</g>;
  }
}

export default function Cover({ seed = 'ForgeVault', initials, className = 'h-36', rounded = 'rounded-2xl', children }) {
  const h = hash(String(seed));
  const [c1, c2, c3] = PALETTES[h % PALETTES.length];
  const kind = (h >> 3) % 6;
  const text = (initials || String(seed).replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('') || 'FV').toUpperCase();
  const angle = 115 + (h % 50);
  return (
    <div className={`relative isolate overflow-hidden ${rounded} ${className}`} style={{ backgroundImage: `linear-gradient(${angle}deg, ${c1}, ${c2})` }}>
      <svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <Pattern kind={kind} c={c3} h={h} />
        <circle cx={170 - (h % 60)} cy={26 + (h % 20)} r="34" fill={c3} fillOpacity=".22" />
        <circle cx={170 - (h % 60)} cy={26 + (h % 20)} r="9" fill={c3} fillOpacity=".9" />
      </svg>
      <span className="absolute bottom-2 left-3.5 font-display text-4xl font-extrabold leading-none tracking-tight text-white/90 drop-shadow-sm">{text}</span>
      {children}
    </div>
  );
}
