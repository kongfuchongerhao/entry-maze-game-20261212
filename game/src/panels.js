// Full-screen panels: title, how-to-play, pause, harbour-cleared and the
// run-complete ledger. Painted over the live harbour so the maze, chart and
// clock stay visible behind every decision.

import { VIEW_W, VIEW_H, PALETTE, FONT_TITLE, FONT_UI, FONT_NUM } from './config.js';
import { PHASES, formatTime, gradeFor } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, w, h) {
  const x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(4,10,20,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#16293f'); g.addColorStop(1, '#0d1b2e');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.75)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  ctx.strokeStyle = 'rgba(150,190,220,0.3)'; ctx.lineWidth = 1;
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 13); ctx.stroke();
  return { x, y, w, h };
}

function centred(ctx, text, y, font, colour) {
  ctx.font = font; ctx.fillStyle = colour; ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, y);
  ctx.textAlign = 'left';
}

export function drawOverlays(ctx, state, t) {
  if (state.phase === PHASES.TITLE) {
    const p = panel(ctx, 720, 520);
    centred(ctx, "THE LANTERN KEEPER'S MAZE", p.y + 72, `700 40px ${FONT_TITLE}`, PALETTE.parchment);
    centred(ctx, 'The fog has taken the harbour lanes. Your lantern has not.', p.y + 108, `italic 18px ${FONT_TITLE}`, PALETTE.brass);
    const lines = [
      'Three stone harbours stand between you and the lighthouse.',
      'In each one a brass key hides in the far lanes — the gate',
      'at the marked WAY OUT only opens with the key in hand.',
      '',
      'Your chart inks itself in as you walk. Lamp oil drains with',
      'every step, so gather the amber flasks. Fog wraiths patrol',
      'the lanes: a touch costs 6 seconds and throws you back to',
      'your last junction. The clock and the step counter are',
      'always running — beat par, chart it all, keep the light alive.',
    ];
    lines.forEach((line, i) => centred(ctx, line, p.y + 152 + i * 27, `17px ${FONT_UI}`, '#cfdce8'));
  } else if (state.phase === PHASES.HELP) {
    const p = panel(ctx, 760, 560);
    centred(ctx, 'HOW TO PLAY', p.y + 64, `700 34px ${FONT_TITLE}`, PALETTE.parchment);
    const rows = [
      ['Walk', 'WASD / arrow keys, or click any lane and the keeper pathfinds there'],
      ['Goal', 'Find the brass key, then reach the lighthouse WAY OUT gate'],
      ['Chart', 'The minimap fills in every lane you have seen; the gate is always marked'],
      ['Lamp oil', 'Drains as you walk and shrinks your light — amber flasks refill it'],
      ['Wraiths', 'A touch is +6s and back to your last junction; you blink safe for a breath'],
      ['Chart Hint', 'Draws the true path for 3 seconds — costs 8s, three per run (H)'],
      ['Pause / Restart', 'P or Esc pauses; R restarts the harbour; Enter starts / advances'],
      ['Score', '500 a harbour + par time bonus + charted % bonus − steps + spare hints'],
    ];
    rows.forEach(([a, b], i) => {
      const y = p.y + 118 + i * 52;
      ctx.font = `700 17px ${FONT_UI}`; ctx.fillStyle = PALETTE.brass;
      ctx.textAlign = 'right'; ctx.fillText(a, p.x + 190, y);
      ctx.font = `16px ${FONT_UI}`; ctx.fillStyle = '#cfdce8';
      ctx.textAlign = 'left'; ctx.fillText(b, p.x + 212, y);
    });
  } else if (state.phase === PHASES.PAUSED) {
    const p = panel(ctx, 560, 380);
    centred(ctx, 'PAUSED', p.y + 84, `700 40px ${FONT_TITLE}`, PALETTE.parchment);
    centred(ctx, 'The fog waits. It is good at that.', p.y + 124, `italic 18px ${FONT_TITLE}`, PALETTE.brass);
    centred(ctx, `Clock ${formatTime(state.totalTime)} · Steps ${state.totalSteps} · ${state.spec.name}`,
      p.y + 168, `17px ${FONT_NUM}`, '#cfdce8');
  } else if (state.phase === PHASES.LEVEL_DONE) {
    const p = panel(ctx, 640, 440);
    const r = state.levelResults[state.levelResults.length - 1];
    centred(ctx, 'HARBOUR CLEARED', p.y + 76, `700 38px ${FONT_TITLE}`, PALETTE.exitGlow);
    centred(ctx, r.name, p.y + 116, `italic 20px ${FONT_TITLE}`, PALETTE.brass);
    const rows = [
      ['Harbour time', formatTime(r.time)], ['Steps counted', String(r.steps)],
      ['Chart inked', `${Math.round(r.chart * 100)}%`], ['Harbour score', String(r.score)],
      ['Run clock', formatTime(state.totalTime)], ['Run score', String(state.score)],
    ];
    rows.forEach(([a, b], i) => {
      const y = p.y + 166 + i * 36;
      ctx.font = `16px ${FONT_UI}`; ctx.fillStyle = PALETTE.parchmentDim;
      ctx.textAlign = 'right'; ctx.fillText(a, VIEW_W / 2 - 24, y);
      ctx.font = `700 19px ${FONT_NUM}`; ctx.fillStyle = PALETTE.parchment;
      ctx.textAlign = 'left'; ctx.fillText(b, VIEW_W / 2 + 24, y);
    });
  } else if (state.phase === PHASES.WON) {
    const p = panel(ctx, 720, 560);
    centred(ctx, 'THE LIGHT IS LIT', p.y + 70, `700 42px ${FONT_TITLE}`, PALETTE.lantern);
    centred(ctx, 'All three harbours crossed — the way out, found three times.', p.y + 106, `italic 18px ${FONT_TITLE}`, PALETTE.brass);
    const head = ['Harbour', 'Time', 'Steps', 'Chart', 'Score'];
    const colX = [p.x + 70, p.x + 330, p.x + 430, p.x + 520, p.x + 620];
    ctx.font = `700 14px ${FONT_UI}`; ctx.fillStyle = PALETTE.parchmentDim;
    head.forEach((h, i) => { ctx.textAlign = i === 0 ? 'left' : 'right'; ctx.fillText(h, colX[i], p.y + 152); });
    state.levelResults.forEach((r, i) => {
      const y = p.y + 190 + i * 40;
      ctx.font = `16px ${FONT_UI}`; ctx.fillStyle = '#cfdce8'; ctx.textAlign = 'left';
      ctx.fillText(r.name, colX[0], y);
      ctx.font = `700 17px ${FONT_NUM}`; ctx.fillStyle = PALETTE.parchment; ctx.textAlign = 'right';
      ctx.fillText(formatTime(r.time), colX[1], y);
      ctx.fillText(String(r.steps), colX[2], y);
      ctx.fillText(`${Math.round(r.chart * 100)}%`, colX[3], y);
      ctx.fillText(String(r.score), colX[4], y);
    });
    ctx.strokeStyle = 'rgba(232,179,75,0.6)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(p.x + 60, p.y + 322); ctx.lineTo(p.x + p.w - 60, p.y + 322); ctx.stroke();
    centred(ctx, `TOTAL  ${formatTime(state.totalTime)}   ·   ${state.totalSteps} steps   ·   ${state.score} points`,
      p.y + 364, `700 23px ${FONT_NUM}`, PALETTE.parchment);
    centred(ctx, gradeFor(state), p.y + 406, `italic 21px ${FONT_TITLE}`, PALETTE.exitGlow);
    centred(ctx, '3 / 3 harbours · 100% of the run complete', p.y + 440, `15px ${FONT_UI}`, PALETTE.parchmentDim);
  }
}

