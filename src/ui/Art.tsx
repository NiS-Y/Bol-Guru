
export function Logo() {
  return <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
    <rect width="34" height="34" rx="9" fill="var(--accent)"/>
    <path d="M8 10l7 7-7 7M19 24h7" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}

export function Waves() {
  return <svg className="waves" viewBox="0 0 1000 360" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({length: 34}, (_, i) =>
      <path key={i} d={`M0 ${240 + i * 4} C230 ${355 - i * 7} 260 ${-120 + i * 13} 535 ${158 + i * 4} S835 ${235 - i * 9} 1020 ${20 + i * 5}`}
        fill="none" stroke="currentColor" strokeWidth="1.1"/>)}
  </svg>;
}
