// Decorative vector artwork. Visibility and light animation follow the homepage banner.
export function ChristmasTrim() {
  return (
    <svg aria-hidden="true" className="season-decor xmas-trim" viewBox="0 0 640 160">
      <defs>
      <radialGradient id="christmas-glow">
      <stop stopColor="#fff8a8"/>
      <stop offset="1" stopColor="#ffbd29" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id="ruby" cx=".35" cy=".25" r=".8">
      <stop stopColor="#ff7365"/>
      <stop offset=".45" stopColor="#d62a34"/>
      <stop offset="1" stopColor="#81182a"/>
      </radialGradient>
      <radialGradient id="brass" cx=".33" cy=".23" r=".85">
      <stop stopColor="#fffbca"/>
      <stop offset=".45" stopColor="#ffd16c"/>
      <stop offset="1" stopColor="#bc7320"/>
      </radialGradient>
      <g id="sprig">
      <path d="M0 0Q42 -7 87 0" fill="none" stroke="#285536" strokeWidth="3"/>
      <path d="M0 -2 q6 -10.6 23 -12.0 Q9 -3.6 0 -2" fill="#145d43"/>
      <path d="M0 -2 q6 10.6 23 12.0 Q9 3.6 0 -2" fill="#145d43"/>
      <path d="M4 -2 q6 -7.6 23 -8.6 Q13 -2.6 4 -2" fill="#087451"/>
      <path d="M4 -2 q6 7.6 23 8.6 Q13 2.6 4 -2" fill="#087451"/>
      <path d="M8 -2 q6 -8.6 23 -9.7 Q17 -2.9 8 -2" fill="#134b38"/>
      <path d="M8 -2 q6 8.6 23 9.7 Q17 2.9 8 -2" fill="#134b38"/>
      <path d="M12 -2 q6 -13.4 23 -15.2 Q21 -4.6 12 -2" fill="#2c8960"/>
      <path d="M12 -2 q6 13.4 23 15.2 Q21 4.6 12 -2" fill="#2c8960"/>
      <path d="M16 -2 q6 -10.0 23 -11.4 Q25 -3.4 16 -2" fill="#145d43"/>
      <path d="M16 -2 q6 10.0 23 11.4 Q25 3.4 16 -2" fill="#145d43"/>
      <path d="M20 -2 q6 -10.7 23 -12.1 Q29 -3.6 20 -2" fill="#087451"/>
      <path d="M20 -2 q6 10.7 23 12.1 Q29 3.6 20 -2" fill="#087451"/>
      <path d="M24 -2 q6 -14.9 23 -16.9 Q33 -5.1 24 -2" fill="#134b38"/>
      <path d="M24 -2 q6 14.9 23 16.9 Q33 5.1 24 -2" fill="#134b38"/>
      <path d="M28 -2 q6 -10.9 23 -12.4 Q37 -3.7 28 -2" fill="#2c8960"/>
      <path d="M28 -2 q6 10.9 23 12.4 Q37 3.7 28 -2" fill="#2c8960"/>
      <path d="M32 -2 q6 -10.9 23 -12.4 Q41 -3.7 32 -2" fill="#145d43"/>
      <path d="M32 -2 q6 10.9 23 12.4 Q41 3.7 32 -2" fill="#145d43"/>
      <path d="M36 -2 q6 -14.4 23 -16.4 Q45 -4.9 36 -2" fill="#087451"/>
      <path d="M36 -2 q6 14.4 23 16.4 Q45 4.9 36 -2" fill="#087451"/>
      <path d="M40 -2 q6 -9.8 23 -11.1 Q49 -3.3 40 -2" fill="#134b38"/>
      <path d="M40 -2 q6 9.8 23 11.1 Q49 3.3 40 -2" fill="#134b38"/>
      <path d="M44 -2 q6 -9.3 23 -10.5 Q53 -3.2 44 -2" fill="#2c8960"/>
      <path d="M44 -2 q6 9.3 23 10.5 Q53 3.2 44 -2" fill="#2c8960"/>
      <path d="M48 -2 q6 -12.2 23 -13.9 Q57 -4.2 48 -2" fill="#145d43"/>
      <path d="M48 -2 q6 12.2 23 13.9 Q57 4.2 48 -2" fill="#145d43"/>
      <path d="M52 -2 q6 -7.1 23 -8.1 Q61 -2.4 52 -2" fill="#087451"/>
      <path d="M52 -2 q6 7.1 23 8.1 Q61 2.4 52 -2" fill="#087451"/>
      <path d="M56 -2 q6 -6.4 23 -7.3 Q65 -2.2 56 -2" fill="#134b38"/>
      <path d="M56 -2 q6 6.4 23 7.3 Q65 2.2 56 -2" fill="#134b38"/>
      <path d="M60 -2 q6 -9.2 23 -10.5 Q69 -3.1 60 -2" fill="#2c8960"/>
      <path d="M60 -2 q6 9.2 23 10.5 Q69 3.1 60 -2" fill="#2c8960"/>
      <path d="M64 -2 q6 -4.1 23 -4.7 Q73 -1.4 64 -2" fill="#145d43"/>
      <path d="M64 -2 q6 4.1 23 4.7 Q73 1.4 64 -2" fill="#145d43"/>
      <path d="M68 -2 q6 -3.8 23 -4.3 Q77 -1.3 68 -2" fill="#087451"/>
      <path d="M68 -2 q6 3.8 23 4.3 Q77 1.3 68 -2" fill="#087451"/>
      <path d="M72 -2 q6 -6.8 23 -7.8 Q81 -2.3 72 -2" fill="#134b38"/>
      <path d="M72 -2 q6 6.8 23 7.8 Q81 2.3 72 -2" fill="#134b38"/>
      </g>
      </defs>
      <path d="M30 29 Q126.5 74.0 223 23" fill="none" stroke="#195541" strokeWidth="1.7"/>
      <g transform="translate(54.125 38.75)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-0.64s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(78.25 45.5)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-1.28s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(102.375 49.25)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-1.92s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(126.5 50.0)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-2.56s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(150.625 47.75)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-3.2s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(174.75 42.5)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-3.84s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(198.875 34.25)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-4.48s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <path d="M223 23 Q309.5 55.5 396 20" fill="none" stroke="#195541" strokeWidth="1.7"/>
      <g transform="translate(244.625 30.0625)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-0.64s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(266.25 35.0)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-1.28s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(287.875 37.8125)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-1.92s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(309.5 38.5)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-2.56s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(331.125 37.0625)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-3.2s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(352.75 33.5)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-3.84s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(374.375 27.8125)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-4.48s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <path d="M396 20 Q494.0 86.5 592 29" fill="none" stroke="#195541" strokeWidth="1.7"/>
      <g transform="translate(420.5 34.6875)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-0.64s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(445.0 45.5)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-1.28s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(469.5 52.4375)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-1.92s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(494.0 55.5)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-2.56s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(518.5 54.6875)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-3.2s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(543.0 50.0)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-3.84s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(567.5 41.4375)">
      <rect x="-2" y="-1" width="4" height="6" fill="#305041"/>
      <circle cy="8" r="15" className="xmas-glow" style={{animationDelay: "-4.48s"}} fill="url(#christmas-glow)"/>
      <ellipse cy="8" rx="3.6" ry="5.5" fill="#fff4b8" stroke="#ffc150" strokeWidth=".9"/>
      </g>
      <g transform="translate(524 93)">
      <path d="M0 -66V0" stroke="#f9d588" strokeWidth="1.6"/>
      <rect x="-4" width="8" height="8" y="-20" fill="#b9852b" rx="2"/>
      <circle r="15" fill="url(#ruby)"/>
      <ellipse cx="-6.45" cy="-6.45" rx="3.0" ry="1.65" transform="rotate(-11)" fill="white" opacity=".7"/>
      </g>
      <g transform="translate(569 117)">
      <path d="M0 -90V0" stroke="#f9d588" strokeWidth="1.6"/>
      <rect x="-4" width="8" height="8" y="-24" fill="#b9852b" rx="2"/>
      <circle r="19" fill="url(#brass)"/>
      <ellipse cx="-8.17" cy="-8.17" rx="3.8000000000000003" ry="2.09" transform="rotate(-11)" fill="white" opacity=".7"/>
      </g>
      <g transform="translate(597 85)">
      <path d="M0 -58V0" stroke="#f9d588" strokeWidth="1.6"/>
      <rect x="-4" width="8" height="8" y="-16" fill="#b9852b" rx="2"/>
      <circle r="11" fill="url(#ruby)"/>
      <ellipse cx="-4.7299999999999995" cy="-4.7299999999999995" rx="2.2" ry="1.21" transform="rotate(-11)" fill="white" opacity=".7"/>
      </g>
      <use href="#sprig" transform="translate(588 31) rotate(164) scale(1.0)"/>
      <use href="#sprig" transform="translate(594 31) rotate(186) scale(0.89)"/>
      <use href="#sprig" transform="translate(600 31) rotate(145) scale(0.78)"/>
      <use href="#sprig" transform="translate(588 31) rotate(125) scale(0.6699999999999999)"/>
      <use href="#sprig" transform="translate(594 31) rotate(106) scale(1.0)"/>
      <use href="#sprig" transform="translate(600 31) rotate(93) scale(0.89)"/>
      <use href="#sprig" transform="translate(588 31) rotate(73) scale(0.78)"/>
      <use href="#sprig" transform="translate(594 31) rotate(60) scale(0.6699999999999999)"/>
      <use href="#sprig" transform="translate(600 31) rotate(207) scale(1.0)"/>
      <circle cx="588" cy="31" r="10" fill="url(#ruby)"/>
      <circle cx="602" cy="27" r="8" fill="url(#ruby)"/>
      <circle cx="597" cy="43" r="9" fill="url(#ruby)"/>
      <circle cx="582" cy="45" r="6" fill="url(#ruby)"/>
      <use href="#sprig" transform="translate(43 32) rotate(0) scale(0.66)"/>
      <use href="#sprig" transform="translate(49 32) rotate(23) scale(0.5874)"/>
      <use href="#sprig" transform="translate(55 32) rotate(54) scale(0.5148)"/>
      <use href="#sprig" transform="translate(43 32) rotate(77) scale(0.4422)"/>
      <use href="#sprig" transform="translate(49 32) rotate(98) scale(0.66)"/>
      <use href="#sprig" transform="translate(55 32) rotate(-20) scale(0.5874)"/>
      <circle cx="43.0" cy="32.0" r="6.6000000000000005" fill="url(#ruby)"/>
      <circle cx="52.24" cy="29.36" r="5.28" fill="url(#ruby)"/>
      <circle cx="48.94" cy="39.92" r="5.94" fill="url(#ruby)"/>
      <circle cx="39.04" cy="41.24" r="3.96" fill="url(#ruby)"/>
      </svg>
  );
}
