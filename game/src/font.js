// Engraved-chart stroke lettering, drawn through the same gfx interface as
// the scene so the browser and the headless screenshot rasterizer agree.
// Glyphs live on a 4x6 grid; each stroke is a polyline of xy digit pairs.

const GLYPHS = {
  A: '062046;1333', B: '0006;0030413203;0333443506', C: '412001052646',
  D: '0006;0030424406', E: '40000646;0333', F: '400006;0333',
  G: '4120010526464323', H: '0006;4046;0343', I: '2026;1040;1646',
  J: '4026060112', K: '0006;40034346', L: '000646',
  M: '0600234046', N: '06004046', O: '103042443616040210',
  P: '060030413303', Q: '103042443616040210;3346', R: '060030413303;2346',
  S: '4110200313344506', T: '1040;2026', U: '000516364640',
  V: '002640', W: '0016223640', X: '0046;4006', Y: '002340;2326',
  Z: '40400646',
  '0': '103042443616040210;4406', '1': '122026;1646', '2': '102041320646',
  '3': '1030413203;0333443506', '4': '300343;4046', '5': '40000333444506',
  '6': '41102006051636443303', '7': '10402326', '8': '103041320310051636444103',
  '9': '16064544341020413303',
  ':': '2122;2425', '.': '2526', ',': '2527', '!': '2024;2526',
  '?': '102041322325;2526', "'": '2022', '-': '1343', '+': '2325;1444',
  '%': '10122110;4006;45463445', '/': '4006', '(': '3021020516',
  ')': '1032424546', '&': '41102003134406;3346', '*': '2026;1046;4006',
  '=': '1343;1444', '>': '134623', '<': '31230223', ' ': '',
};

export function textWidth(text, size, spacing = 0.32) {
  if (!text.length) return 0;
  return text.length * size * (4 / 6 + spacing) - size * spacing;
}

// align: 'left' | 'center' | 'right'; y is the top of the cap height.
export function drawText(gfx, text, x, y, size, color, align = 'left', weight = 0.11) {
  const s = String(text).toUpperCase();
  const unit = size / 6;
  const advance = size * (4 / 6 + 0.32);
  let cx = x;
  if (align === 'center') cx = x - textWidth(s, size) / 2;
  if (align === 'right') cx = x - textWidth(s, size);
  const w = Math.max(1, size * weight);
  for (const ch of s) {
    const glyph = GLYPHS[ch] ?? '';
    for (const stroke of glyph.split(';')) {
      if (!stroke) continue;
      for (let i = 0; i + 3 < stroke.length; i += 2) {
        const x1 = cx + (+stroke[i]) * unit, y1 = y + (+stroke[i + 1]) * unit;
        const x2 = cx + (+stroke[i + 2]) * unit, y2 = y + (+stroke[i + 3]) * unit;
        gfx.line(x1, y1, x2, y2, w, color);
        gfx.circle(x1, y1, w / 2, color);
      }
      const lx = cx + (+stroke[stroke.length - 2]) * unit;
      const ly = y + (+stroke[stroke.length - 1]) * unit;
      gfx.circle(lx, ly, w / 2, color);
    }
    cx += advance;
  }
}
