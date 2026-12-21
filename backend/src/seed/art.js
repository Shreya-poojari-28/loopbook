/**
 * Simple illustrated cover cards for seed designs (SVG, converted to PNG by Cloudinary).
 * They make the demo look finished; replace them with real photos through the admin editor.
 */

const SIZE = 800;

const shapes = {
  ball: ({ fg }) => `
    <circle cx="400" cy="360" r="190" fill="${fg}"/>
    <path d="M250 260 Q400 330 550 260 M225 360 Q400 440 575 360 M250 460 Q400 530 550 460" stroke="#fff" stroke-opacity=".45" stroke-width="14" fill="none" stroke-linecap="round"/>`,
  square: ({ fg }) => `
    <rect x="200" y="160" width="400" height="400" rx="18" fill="${fg}"/>
    <rect x="255" y="215" width="290" height="290" rx="14" fill="#F6C344"/>
    <rect x="310" y="270" width="180" height="180" rx="10" fill="#E86A5D"/>
    <rect x="360" y="320" width="80" height="80" rx="8" fill="#fff"/>`,
  bag: ({ fg }) => `
    <path d="M310 250 Q310 140 400 140 Q490 140 490 250" stroke="${fg}" stroke-width="26" fill="none"/>
    <path d="M220 250 H580 L540 570 H260 Z" fill="${fg}"/>
    <path d="M250 320 H550 M245 390 H555 M255 460 H545 M262 520 H538" stroke="#fff" stroke-opacity=".35" stroke-width="10"/>`,
  hat: ({ fg }) => `
    <path d="M220 470 Q220 200 400 200 Q580 200 580 470 Z" fill="${fg}"/>
    <rect x="200" y="450" width="400" height="90" rx="22" fill="${fg}" opacity=".85"/>
    <path d="M250 455 V535 M300 455 V535 M350 455 V535 M400 455 V535 M450 455 V535 M500 455 V535 M550 455 V535" stroke="#fff" stroke-opacity=".35" stroke-width="10"/>
    <circle cx="400" cy="175" r="55" fill="#fff"/>`,
  bee: ({ fg, accent }) => `
    <ellipse cx="330" cy="250" rx="80" ry="55" fill="#fff" opacity=".9"/>
    <ellipse cx="470" cy="250" rx="80" ry="55" fill="#fff" opacity=".9"/>
    <ellipse cx="400" cy="380" rx="200" ry="160" fill="${accent}"/>
    <path d="M330 232 Q300 380 330 530 L380 535 Q350 380 380 225 Z M450 225 Q480 380 450 535 L500 528 Q530 380 500 235 Z" fill="${fg}"/>
    <circle cx="275" cy="360" r="16" fill="${fg}"/>`,
  daisy: ({ fg, accent }) =>
    Array.from({ length: 9 }, (_, i) => {
      const a = (i * 360) / 9;
      return `<ellipse cx="400" cy="230" rx="55" ry="120" fill="${fg}" stroke="#E8DCC0" stroke-width="4" transform="rotate(${a} 400 360)"/>`;
    }).join('') + `<circle cx="400" cy="360" r="85" fill="${accent}"/>`,
  top: ({ fg }) => `
    <path d="M290 160 L320 160 L350 250 H450 L480 160 L510 160 L560 300 V500 H240 V300 Z" fill="${fg}"/>
    <path d="M260 340 H540 M250 400 H550 M250 460 H550" stroke="#fff" stroke-opacity=".45" stroke-width="12" stroke-dasharray="26 16"/>`,
  blanket: ({ fg }) => `
    <rect x="170" y="170" width="460" height="380" rx="24" fill="${fg}"/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M200 ${215 + i * 44} H600" stroke="#fff" stroke-opacity=".4" stroke-width="10" stroke-dasharray="8 12"/>`).join('')}
    <path d="M520 550 Q600 520 630 450" stroke="${fg}" stroke-width="30" fill="none" opacity=".7"/>`,
  bunny: ({ fg, accent }) => `
    <ellipse cx="335" cy="200" rx="40" ry="110" fill="#FFF8EE" stroke="#E9D9C4" stroke-width="6"/>
    <ellipse cx="465" cy="200" rx="40" ry="110" fill="#FFF8EE" stroke="#E9D9C4" stroke-width="6"/>
    <circle cx="400" cy="380" r="160" fill="#FFF8EE" stroke="#E9D9C4" stroke-width="6"/>
    <path d="M335 360 q15 12 30 0 M435 360 q15 12 30 0" stroke="#3A3A3A" stroke-width="7" fill="none" stroke-linecap="round"/>
    <ellipse cx="400" cy="480" rx="80" ry="65" fill="${fg}"/>
    <path d="M400 420 q20 -40 50 -30 q-15 30 -50 30" fill="${accent}"/>`,
  lotus: ({ fg, accent }) => `
    <path d="M400 190 Q470 320 400 460 Q330 320 400 190 Z" fill="${fg}"/>
    <path d="M400 460 Q260 420 230 270 Q350 300 400 460 Z M400 460 Q540 420 570 270 Q450 300 400 460 Z" fill="${fg}" opacity=".8"/>
    <path d="M400 460 Q230 470 170 380 Q300 360 400 460 Z M400 460 Q570 470 630 380 Q500 360 400 460 Z" fill="${fg}" opacity=".6"/>
    <ellipse cx="400" cy="500" rx="230" ry="40" fill="${accent}"/>`,
};

const escapeXml = (text) =>
  text.replace(
    /[<>&'"]/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c],
  );

/** An 800x800 SVG card: background, illustration, title. */
export function coverSvg({ title, art }) {
  const draw = shapes[art.shape];
  if (!draw) throw new Error(`No art for shape "${art.shape}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <rect width="${SIZE}" height="${SIZE}" fill="${art.bg}"/>
  <circle cx="400" cy="370" r="270" fill="#fff" opacity=".35"/>
  ${draw(art)}
  <text x="400" y="690" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="52" font-weight="700" fill="#33302C">${escapeXml(title)}</text>
  <text x="400" y="745" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="#33302C" opacity=".55">Loopbook sample</text>
</svg>`;
}
