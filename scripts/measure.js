/*
 * 60-30-10 measurer.
 *
 * Browser: paste this file into the DevTools console (or inject it with Playwright /
 * a browser tool), then run:   ratio603010.measure()
 * Node:    const r = require('./measure.js')  // pure helpers only (parse, contrast, nearest, verdict)
 *
 * measure() reads the role colors from CSS custom properties --c60, --c30, --c10 on :root.
 * Pass them yourself if the project names them differently:
 *   ratio603010.measure({ roles: { c60: '#F3EEE6', c30: '#1F2A36', c10: '#E4572E' } })
 * With no roles at all it reports the 3 largest background colors and treats them as 60/30/10.
 */
(function (root) {
  'use strict';

  // '#abc', '#aabbcc', 'rgb(1, 2, 3)', 'rgba(1, 2, 3, .5)', 'rgb(1 2 3 / 50%)' -> [r, g, b, a]
  function parse(c) {
    c = String(c).trim();
    if (c[0] === '#') {
      let h = c.slice(1);
      if (h.length === 3 || h.length === 4) h = h.split('').map(x => x + x).join('');
      const n = h.match(/../g).map(x => parseInt(x, 16));
      return [n[0], n[1], n[2], n.length > 3 ? n[3] / 255 : 1];
    }
    const m = c.match(/[\d.]+%?/g);
    if (!m || m.length < 3) return null;
    const a = m[3] === undefined ? 1 : m[3].endsWith('%') ? parseFloat(m[3]) / 100 : +m[3];
    return [+m[0], +m[1], +m[2], a];
  }

  // WCAG 2.x relative luminance and contrast ratio
  function luminance(rgb) {
    const [r, g, b] = rgb.slice(0, 3).map(v => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(a, b) {
    const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  }

  function nearest(rgb, roles) {
    let best = null, d = Infinity;
    for (const k in roles) {
      const e = roles[k].slice(0, 3).reduce((s, v, i) => s + (v - rgb[i]) ** 2, 0);
      if (e < d) { d = e; best = k; }
    }
    return best;
  }

  // shares: { c60, c30, c10 } in percent (background area only)
  // Ranges are wider than the rule's exact numbers on purpose: text and icons add
  // c30/c10 pixels that background sampling cannot see.
  const RANGES = { c60: [50, 70], c30: [20, 40], c10: [3, 15] };
  function verdict(shares) {
    const notes = [];
    for (const k in RANGES) {
      const [lo, hi] = RANGES[k], v = shares[k];
      if (v < lo) notes.push(`${k} is ${v}%, below ${lo}%`);
      if (v > hi) notes.push(`${k} is ${v}%, above ${hi}%`);
    }
    return { ok: notes.length === 0, notes };
  }

  // Text/background pairs that a 60-30-10 page uses. min: WCAG AA for body text.
  const PAIRS = [
    ['c30', 'c60', 'body text on page'],
    ['c60', 'c30', 'text on dark blocks'],
    ['c60', 'c10', 'button label on accent'],
    ['c10', 'c60', 'accent text/links on page'],
  ];
  function contrastReport(roles) {
    return PAIRS.map(([fg, bg, use]) => {
      const ratio = Math.round(contrast(roles[fg], roles[bg]) * 100) / 100;
      return { pair: `${fg} on ${bg}`, use, ratio, aa: ratio >= 4.5, aaLarge: ratio >= 3 };
    });
  }

  // ---------- browser only ----------
  function opaqueBg(el) {
    const rgb = parse(getComputedStyle(el).backgroundColor);
    return rgb && rgb[3] > 0.5 ? rgb : null;
  }

  function measure(opts = {}) {
    const step = opts.step || 16;
    const docEl = document.documentElement;
    const W = docEl.clientWidth, H = docEl.scrollHeight;
    const sx = scrollX, sy = scrollY;

    // Painted boxes in DOM order; a later element is treated as painted on top.
    // shortcut: ignores z-index, position:fixed and overflow clipping; good enough for normal flow pages.
    const base = opaqueBg(document.body) || opaqueBg(docEl) || [255, 255, 255, 1];
    const boxes = [];
    for (const el of document.body.querySelectorAll('*')) {
      const bg = opaqueBg(el);
      if (!bg) continue;
      const cs = getComputedStyle(el);
      // opacity is not checked on purpose: scroll-reveal animations park elements at opacity 0 until seen.
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      if (opts.ignore && el.closest(opts.ignore)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      boxes.push({ x0: r.left + sx, y0: r.top + sy, x1: r.right + sx, y1: r.bottom + sy, bg });
    }

    // Count samples per exact color
    const counts = new Map(); let total = 0;
    for (let y = step / 2; y < H; y += step) {
      const row = boxes.filter(b => y >= b.y0 && y < b.y1);
      for (let x = step / 2; x < W; x += step) {
        let bg = base;
        for (let i = row.length - 1; i >= 0; i--) {
          const b = row[i];
          if (x >= b.x0 && x < b.x1) { bg = b.bg; break; }
        }
        const key = bg.slice(0, 3).join(',');
        counts.set(key, (counts.get(key) || 0) + 1); total++;
      }
    }
    const colors = [...counts].map(([k, n]) => ({ rgb: k.split(',').map(Number), share: n / total * 100 }))
      .sort((a, b) => b.share - a.share);

    // Roles: explicit > CSS custom properties > 3 largest colors
    let roles = opts.roles && Object.fromEntries(Object.entries(opts.roles).map(([k, v]) => [k, parse(v)]));
    let source = 'opts.roles';
    if (!roles) {
      const cs = getComputedStyle(docEl);
      const v = ['c60', 'c30', 'c10'].map(k => cs.getPropertyValue('--' + k).trim());
      if (v.every(Boolean)) { roles = { c60: parse(v[0]), c30: parse(v[1]), c10: parse(v[2]) }; source = 'css --c60/--c30/--c10'; }
    }
    if (!roles) {
      const top = colors.slice(0, 3).map(c => c.rgb);
      while (top.length < 3) top.push(top[top.length - 1] || [255, 255, 255]);
      roles = { c60: top[0], c30: top[1], c10: top[2] }; source = 'auto (3 largest backgrounds)';
    }

    const shares = { c60: 0, c30: 0, c10: 0 };
    for (const c of colors) shares[nearest(c.rgb, roles)] += c.share;
    for (const k in shares) shares[k] = Math.round(shares[k] * 10) / 10;

    const result = {
      rolesFrom: source,
      roles: Object.fromEntries(Object.entries(roles).map(([k, v]) => [k, 'rgb(' + v.slice(0, 3).join(', ') + ')'])),
      shares,
      verdict: verdict(shares),
      distinctBackgrounds: colors.length,
      topBackgrounds: colors.slice(0, 6).map(c => ({ color: 'rgb(' + c.rgb.join(', ') + ')', share: Math.round(c.share * 10) / 10 })),
      contrast: contrastReport(roles),
    };
    if (typeof console !== 'undefined' && !opts.quiet) {
      console.log(`60-30-10: ${shares.c60} / ${shares.c30} / ${shares.c10}  ->  ${result.verdict.ok ? 'OK' : result.verdict.notes.join('; ')}`);
      console.table(result.contrast);
    }
    return result;
  }

  const api = { parse, luminance, contrast, nearest, verdict, contrastReport, measure, RANGES };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ratio603010 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
