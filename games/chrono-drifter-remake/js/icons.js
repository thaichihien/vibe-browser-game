/* The game's emblem and icon set (SVG). Filled icons are lists of [path, colour, outline]: outline 0 is
   none, 1 the usual dark line, and above 1 an open stroke of that width. LINE icons are for the command bar. */
const K = '#33231d', S = '#dfe7ec', D = '#9fb0bd', G = '#e2b04e', H = '#f8dc92', R = '#b33a32', B = '#4d8fc4', C = '#bfe4f5', L = '#8cc47a', V = '#4f8f5b';

const FILLED = {
  heart: [['M16 28C6 21 3 16 3 11a6.500 6.500 0 0113-2 6.500 6.500 0 0113 2c0 5-3 10-13 17z', R], ['M8 8a4 4 0 00-2 5', '#f3a08c', 2]],
  rage: [['M17 2c1 6 8 8 8 17a9 9 0 01-18 0c0-5 3-6 4-10 2 1 3 3 3 5 3-3 4-7 3-12z', '#e0662f'], ['M16 15c1 3 4 4 4 8a4 4 0 01-8 0c0-3 3-4 4-8z', H, 0]],
  frost: [['M16 2l5 9-5 19-5-19z', C], ['M16 2l-5 9 5 19z', '#fff', 0], ['M25 12l3 5-5 11-3-9z', B], ['M7 12l-3 5 5 11 3-9z', B]],
  steel: [['M6 10l4-6h12l4 6-10 18z', D], ['M6 10h20L16 28z', S], ['M12 10l4 18L6 10z', '#fff', 0]],
  storm: [['M20 1L5 17h8l-4 14 18-18h-9z', H], ['M20 1L5 17h5z', '#fff8dc', 0]],
  verdant: [['M27 4C12 3 4 10 6 24c13 3 21-5 21-20z', V], ['M27 4C12 3 4 10 6 24z', L, 0], ['M4 29C9 20 15 14 22 9', K, 2]],
  tide: [['M2 24c0-12 8-19 17-17 5 1 8 5 7 9-2-3-6-3-7 0-1 4 4 6 11 5v8H2z', B], ['M6 23c1-8 6-13 12-13', C, 2]],
  forge: [['M13 2h6l1 4 3 1 4-2 3 5-3 3v4l3 3-3 5-4-1-3 2-1 4h-6l-1-4-3-2-4 1-3-5 3-3v-4L2 10l3-5 4 2 3-1z', G], ['M16 11a5 5 0 100 10 5 5 0 000-10z', '#7a4e22']]
};

const draw = ([d, c, m = 1]) => m > 1
  ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="${m}" stroke-linecap="round" stroke-linejoin="round"/>`
  : `<path d="${d}" fill="${c}"${m ? ` stroke="${K}" stroke-width="1.7" stroke-linejoin="round"` : ''}/>`;

export const ICON = Object.fromEntries(Object.entries(FILLED).map(([k, v]) => [k, `<svg class="ic" viewBox="0 0 32 32" aria-hidden="true">${v.map(draw).join('')}</svg>`]));

const line = d => `<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const LINE = {
  attack: line('M20 4l-1 5L9.500 18.500l-4-4L15 5zM4 13l7 7M7.500 16.500L4 20'),
  skill: line('M12 2.500l6 9.500-6 9.500L6 12zM12 8l2.500 4-2.500 4-2.500-4z'),
  guard: line('M12 3l7.500 2.500V12c0 5-3.500 7.700-7.500 9-4-1.300-7.500-4-7.500-9V5.500zM12 8v8'),
  ultimate: line('M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8z'),
  back: line('M14.500 5L7.500 12l7 7'),
  log: line('M6 3.500h12v17H6zM9 8h6M9 12h6M9 16h4'),
  rules: line('M9 9a3 3 0 116 0c0 2-3 2.200-3 4.500M12 17.500v.1M12 2.500a9.500 9.500 0 100 19 9.500 9.500 0 000-19z'),
  settings: line('M4 7h9M17 7h3M4 17h3M11 17h9M15 4.800v4.400M9 14.800v4.400'),
  sound: line('M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11'),
  muted: line('M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5')
};

/** An hourglass holding two eras, with an arrow of time around it. */
export const LOGO = `<svg class="logo" viewBox="0 0 128 128" role="img" aria-label="Huy hiệu Kẻ Trôi Thời Gian"><defs><clipPath id="hg"><path d="M40 28h48c0 20-17 24-17 36s17 16 17 36H40c0-20 17-24 17-36S40 48 40 28z"/></clipPath></defs>
  <circle cx="64" cy="64" r="60" fill="#8f2f26" stroke="${K}" stroke-width="4"/><circle cx="64" cy="64" r="52" fill="none" stroke="#e2b04e" stroke-width="5"/>
  ${[...Array(12)].map((_, i) => `<path d="M64 8v${i % 3 ? 8 : 13}" stroke="#f8dc92" stroke-width="${i % 3 ? 3 : 5}" stroke-linecap="round" transform="rotate(${i * 30} 64 64)"/>`).join('')}
  <path d="M16 78C30 104 84 122 114 74l6 8 1-22-20 9 7 3C86 104 44 100 24 74z" fill="#f8dc92" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <g clip-path="url(#hg)"><path d="M30 20h68v90H30z" fill="#cfe3ef"/><path d="M36 60l14-18 9 10 8-12 24 24v6H36z" fill="#7d9dbf"/><path d="M50 42l-5 7 5-1 4 3 1-4zM67 40l-5 7 6-1 5 3z" fill="#fff"/><path d="M36 100c4-18 18-20 28-30 10 10 24 12 28 30z" fill="#e08a3c"/><path d="M36 102c8-10 18-14 28-22 4 8 10 14 28 22z" fill="#c8562f"/><path d="M62.500 60h3v26h-3z" fill="#f8dc92"/></g>
  <path d="M40 28h48c0 20-17 24-17 36s17 16 17 36H40c0-20 17-24 17-36S40 48 40 28z" fill="none" stroke="${K}" stroke-width="4"/><path d="M47 34c1 11 8 15 12 21" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
  <path d="M34 19h60v11H34zM34 98h60v11H34z" fill="#e2b04e" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M38 22h44M38 101h44" stroke="#fff3cf" stroke-width="3" stroke-linecap="round"/></svg>`;
