// Woven diamond motifs repeat on the star-topped tree and the hanging ornaments.
export function ChristmasTrim() {
  return (
    <svg className="kkc-ornaments" viewBox="0 0 184 154" aria-hidden="true">
      <defs>
        <linearGradient id="kkc-metal" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fff8cd" /><stop offset=".52" stopColor="#ffc85e" />
          <stop offset="1" stopColor="#bd671e" />
        </linearGradient>
        <radialGradient id="kkc-blue" cx=".32" cy=".22" r=".8">
          <stop stopColor="#3376af" /><stop offset="1" stopColor="#06204b" />
        </radialGradient>
        <radialGradient id="kkc-amber" cx=".32" cy=".22" r=".8">
          <stop stopColor="#ffde84" /><stop offset=".57" stopColor="#ff8c21" />
          <stop offset="1" stopColor="#ba4909" />
        </radialGradient>
      </defs>
      {[[23,52,12],[96,98,24],[152,65,16]].map(([x,y,r], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={`M0 ${-y} V${-r}`} stroke="#ffe1a5" strokeWidth="1.6" />
          <rect x="-5" y={-r-6} width="10" height="9" rx="2" fill="url(#kkc-metal)" />
          <circle r={r} fill={i===1 ? "url(#kkc-blue)" : "url(#kkc-amber)"} stroke="#ffe1a5" />
          <g transform={`scale(${r/24})`} stroke="#ffdfa1" strokeWidth="1.6" fill="none">
            <path d="M-23 0l8-8 8 8-8 8zM-11 0L0-11 11 0 0 11zM7 0l8-8 8 8-8 8z" />
            <path d="M-19-13Q0-20 19-13M-19 13Q0 20 19 13" />
            <path fill="#ffe094" d="M-4 0 0-4 4 0 0 4Z" />
          </g>
        </g>
      ))}
      <path d="M54 0V65M132 0V99" stroke="#ffe1a5" strokeWidth="1.3" />
      {[[54,82,18],[132,110,14],[33,119,7],[68,41,6],[96,142,5]].map(([x,y,r]) => (
        <path key={x} className="kkc-shimmer" style={{animationDelay: -x / 40 + "s"}}
          transform={`translate(${x} ${y}) scale(${r/20})`}
          fill="url(#kkc-metal)" stroke="#fff1cc" strokeWidth=".9"
          d="M0-21 4-5 16-13 8-2 20 0 7 3 14 13 3 6 0 21-3 6-14 13-7 3-20 0-8-2-16-13-4-5Z" />
      ))}
    </svg>
  );
}

export function WovenTree() {
  return (
    <svg className="kkc-tree" viewBox="0 0 74 96" aria-hidden="true">
      <path className="kkc-shimmer" fill="#ffdd82" d="M37 0l3 7 8 2-7 4 2 8-6-5-7 5 2-8-7-4 8-2z"/>
      {[1,3,5,7,9].map((length,row) => (
        <g key={row} transform={`translate(${37-(length-1)*3.9}, ${27+row*12})`}>
          {Array.from({length},(_,col) => (
            <path key={col} transform={`translate(${col*7.8},0)`}
              fill={col%2 ? "#ff943e" : "#ffe3a1"} d="M0-6 3.6 0 0 6-3.6 0z"/>
          ))}
        </g>
      ))}
      <path stroke="#ffdb88" strokeWidth="2" fill="none" d="M37 81v8m-14 0h28M8 31h8m-4-4v8m45 5h8m-4-4v8"/>
    </svg>
  );
}
