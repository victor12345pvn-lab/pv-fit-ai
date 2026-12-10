/* PV FIT AI — utilitários de interface: ícones, formatação, gráficos, mapa anatômico, sheets. */
(function () {
  const PV = window.PV = window.PV || {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  PV.esc = esc;
  PV.$ = (s, r) => (r || document).querySelector(s);
  PV.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  PV.fmt = (n, d) => { if (n == null || isNaN(n)) return '–'; d = d || 0; return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  PV.brl = n => 'R$ ' + PV.fmt(n, 2);
  PV.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  PV.clone = o => JSON.parse(JSON.stringify(o));
  const WD = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const WDS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const MO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  PV.WD = WD; PV.WDS = WDS;
  PV.dLong = s => { const d = PVE.parse(s); return WD[d.getDay()] + ', ' + d.getDate() + ' ' + MO[d.getMonth()]; };
  PV.dShort = s => { const d = PVE.parse(s); return d.getDate() + ' ' + MO[d.getMonth()]; };
  PV.now = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  PV.dur = ms => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0'); };

  /* ---------- Ícones (traço estilo Lucide) ---------- */
  const IC = {
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    dumbbell: '<path d="M14.4 14.4 9.6 9.6"/><path d="M18.66 21.49a2 2 0 1 1-2.83-2.83l-1.77 1.77a2 2 0 1 1-2.83-2.83l6.36-6.36a2 2 0 1 1 2.83 2.83l-1.77 1.77a2 2 0 1 1 2.83 2.83z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.4 12.77a2 2 0 1 1-2.83-2.83l1.77-1.77a2 2 0 1 1-2.83-2.83l2.83-2.83a2 2 0 1 1 2.83 2.83l1.77-1.77a2 2 0 1 1 2.83 2.83z"/>',
    trend: '<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>',
    spark: '<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0L14.06 8.5A2 2 0 0 0 15.5 9.94l6.14 1.58a.5.5 0 0 1 0 .96L15.5 14.06a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/>',
    drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>', minus: '<path d="M5 12h14"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    right: '<path d="m9 18 6-6-6-6"/>', left: '<path d="m15 18-6-6 6-6"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    play: '<path d="M6 3l14 9-14 9z"/>', pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    sliders: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    swap: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>', down: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    scale: '<path d="M12 3v18"/><path d="M7 21h10"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>',
    ruler: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2"/>',
    cal: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    dl: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    ul: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    flask: '<path d="M9 3h6M10 3v6.5L4.5 19A1.5 1.5 0 0 0 5.8 21h12.4a1.5 1.5 0 0 0 1.3-2L14 9.5V3"/><path d="M7.5 15h9"/>',
    paperclip: '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    clip: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8M16 17H8"/>',
    cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    vshape: '<path d="M3 4h18l-9 17z"/><path d="M8 4l4 9 4-9"/>',
    star: '<path d="M11.5 2.3a.5.5 0 0 1 .9 0l2.3 4.7a2 2 0 0 0 1.6 1.1l5.2.8a.5.5 0 0 1 .3.9l-3.8 3.6a2 2 0 0 0-.6 1.9l.9 5.2a.5.5 0 0 1-.8.6l-4.6-2.5a2 2 0 0 0-2 0L5.1 21a.5.5 0 0 1-.8-.6l.9-5.2a2 2 0 0 0-.6-1.9L.9 9.8a.5.5 0 0 1 .3-.9l5.2-.8A2 2 0 0 0 8 7z"/>',
    skip: '<path d="M5 4l10 8-10 8z"/><path d="M19 5v14"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>'
  };
  PV.ic = (n, s, cls) => `<svg class="ic ${cls || ''}" width="${s || 20}" height="${s || 20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;

  /* ---------- Anel de progresso ---------- */
  PV.ring = (pct, size, stroke, color, inner, track) => {
    size = size || 120; stroke = stroke || 10;
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct || 0));
    return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track || 'var(--track)'}" stroke-width="${stroke}"/><circle class="ring-v" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color || 'var(--acc)'}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><div class="ring-in">${inner || ''}</div></div>`;
  };
  PV.bar = (pct, color, h) => `<div class="pbar" style="height:${h || 8}px"><i style="width:${Math.max(0, Math.min(100, (pct || 0) * 100))}%;background:${color || 'var(--acc)'}"></i></div>`;

  /* ---------- Gráficos de linha (SVG em tamanho real) ---------- */
  PV.charts = {};
  const observers = [];
  PV.chart = (key, spec) => { PV.charts[key] = spec; return `<div class="fig" data-chart="${key}" style="height:${spec.h || 180}px"><svg></svg></div>`; };
  PV.mountCharts = () => {
    observers.splice(0).forEach(o => o.disconnect());
    PV.$$('[data-chart]').forEach(box => {
      const spec = PV.charts[box.dataset.chart]; if (!spec) return;
      const svg = box.querySelector('svg');
      const draw = () => drawLine(svg, box.clientWidth, box.clientHeight, spec);
      const ro = new ResizeObserver(draw); ro.observe(box); observers.push(ro);
    });
  };
  function drawLine(svg, W, H, spec) {
    if (!W || !H) return;
    const series = spec.series.filter(s => s.pts && s.pts.length);
    const all = series.flatMap(s => s.pts);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (!all.length) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" class="ch-empty">${esc(spec.empty || 'Sem registros neste período')}</text>`; return; }
    const pl = W < 360 ? 30 : 38, pr = 10, pt = 12, pb = 24;
    const xs = all.map(p => PVE.parse(p.x).getTime());
    let x0 = spec.x0 ? PVE.parse(spec.x0).getTime() : Math.min(...xs), x1 = spec.x1 ? PVE.parse(spec.x1).getTime() : Math.max(...xs);
    if (x1 === x0) { x0 -= 864e5 * 3; x1 += 864e5 * 3; }
    let ys = all.map(p => p.y).concat(spec.ref != null ? [spec.ref] : []);
    let y0 = Math.min(...ys), y1 = Math.max(...ys);
    const padY = (y1 - y0) * 0.15 || Math.abs(y1) * 0.05 || 1;
    y0 = spec.zero ? 0 : y0 - padY; y1 += padY;
    const X = t => pl + (t - x0) / (x1 - x0) * (W - pl - pr);
    const Y = v => pt + (1 - (v - y0) / (y1 - y0)) * (H - pt - pb);
    let g = '';
    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const v = y0 + (y1 - y0) * i / ticks, y = Y(v);
      g += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" class="ch-grid"/><text x="${pl - 6}" y="${y + 4}" text-anchor="end" class="ch-t">${esc(spec.yf ? spec.yf(v) : PV.fmt(v, Math.abs(y1 - y0) < 10 ? 1 : 0))}</text>`;
    }
    const nx = W < 420 ? 3 : 5;
    for (let i = 0; i <= nx; i++) {
      const t = x0 + (x1 - x0) * i / nx;
      g += `<text x="${X(t)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === nx ? 'end' : 'middle'}" class="ch-t">${esc(PV.dShort(PVE.iso(new Date(t))))}</text>`;
    }
    if (spec.ref != null) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(spec.ref)}" y2="${Y(spec.ref)}" class="ch-ref"/><text x="${W - pr}" y="${Y(spec.ref) - 5}" text-anchor="end" class="ch-t ch-reft">${esc(spec.refLabel || '')}</text>`;
    series.forEach(s => {
      const pts = s.pts.slice().sort((a, b) => (a.x < b.x ? -1 : 1)).map(p => [X(PVE.parse(p.x).getTime()), Y(p.y)]);
      const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      if (s.area && pts.length > 1) g += `<path d="${d} L${pts[pts.length - 1][0]} ${H - pb} L${pts[0][0]} ${H - pb} Z" fill="${s.color}" opacity=".12"/>`;
      g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.w || 2.5}" ${s.dash ? 'stroke-dasharray="4 4"' : ''} stroke-linejoin="round" stroke-linecap="round"/>`;
      if (s.dots !== false) pts.forEach(p => { g += `<circle cx="${p[0]}" cy="${p[1]}" r="${pts.length > 40 ? 1.8 : 3}" fill="${s.color}"/>`; });
    });
    svg.innerHTML = g;
  }
  /* Colunas HTML (sem SVG) */
  PV.cols = (bars, o) => {
    o = o || {};
    const max = o.max || Math.max(1e-9, ...bars.map(b => b.v), (o.goal || 0) * 1.18);
    return `<div class="cols" style="height:${o.h || 120}px">${o.goal ? `<div class="cols-goal" style="bottom:${o.goal / max * 100}%"><span>${esc(o.goalLabel || '')}</span></div>` : ''}${bars.map(b => `<div class="col"><div class="col-b"><i style="height:${Math.max(2, b.v / max * 100)}%;background:${b.c || 'var(--acc)'}"></i></div><span>${esc(b.l)}</span></div>`).join('')}</div>`;
  };

  /* ---------- Mapa anatômico (frente e costas) ---------- */
  const FRONT = {
    delt_side: '<ellipse cx="37" cy="49" rx="7" ry="9"/>', delt_front: '<ellipse cx="43" cy="50" rx="4.5" ry="8"/>',
    chest_up: '<path d="M59 41 L46 43 Q42.5 47 45 52 L59 52 Z"/>', chest: '<path d="M59 53 L45 53 Q44 62 50 66 L59 66 Z"/>',
    biceps: '<ellipse cx="35" cy="70" rx="5" ry="11"/>', forearm: '<ellipse cx="31" cy="96" rx="4.8" ry="14" transform="rotate(8 31 96)"/>',
    abs: '<rect x="52.5" y="69" width="6" height="8" rx="2"/><rect x="52.5" y="79" width="6" height="8" rx="2"/><rect x="52.5" y="89" width="6" height="8" rx="2"/><rect x="52.5" y="99" width="6" height="10" rx="2.5"/>',
    obliques: '<path d="M50 68 L45 70 Q43.5 90 48 106 L51 104 Z"/>', traps: '<path d="M55 35 L44 42 L56 42 Z"/>',
    adductors: '<path d="M58 124 L52.5 124 Q52 140 56.5 154 L58.5 152 Z"/>', quads: '<ellipse cx="47.5" cy="147" rx="8" ry="24"/>',
    calves: '<ellipse cx="47.5" cy="196" rx="5.5" ry="17"/>'
  };
  const BACK = {
    delt_rear: '<ellipse cx="38" cy="49" rx="7" ry="8.5"/>', triceps: '<ellipse cx="35" cy="71" rx="5.2" ry="11"/>',
    forearm: '<ellipse cx="31" cy="96" rx="4.8" ry="14" transform="rotate(8 31 96)"/>',
    lats: '<path d="M46 55 Q41 72 48 93 L58 99 L58 70 L52 64 Z"/>', midback: '<path d="M52 46 L59 46 L59 68 L53 63 Z"/>',
    glutes: '<ellipse cx="52" cy="119" rx="8.5" ry="10"/>', hams: '<ellipse cx="48" cy="149" rx="7.5" ry="22"/>',
    calves: '<ellipse cx="48" cy="194" rx="6.5" ry="16"/>'
  };
  const BACK_CENTER = { traps: '<path d="M60 30 L44 44 L60 64 L76 44 Z"/>', lowback: '<rect x="53.5" y="88" width="13" height="18" rx="4"/>' };
  const SIL = '<ellipse cx="60" cy="17" rx="11" ry="13"/><rect x="55" y="28" width="10" height="9" rx="3"/><path d="M42 39 Q60 33 78 39 L82 56 Q77 80 77 106 L76 122 L44 122 L43 106 Q43 80 38 56 Z"/><path d="M33 42 Q26 70 25 112 L33 114 Q38 84 43 58 Z"/><path d="M87 42 Q94 70 95 112 L87 114 Q82 84 77 58 Z"/><circle cx="29" cy="118" r="4.5"/><circle cx="91" cy="118" r="4.5"/><path d="M44 120 L59 122 L57 220 L44 220 Q38 170 40 140 Z"/><path d="M76 120 L61 122 L63 220 L76 220 Q82 170 80 140 Z"/><ellipse cx="49" cy="223" rx="6.5" ry="3.5"/><ellipse cx="71" cy="223" rx="6.5" ry="3.5"/>';
  PV.bodyMap = (hl, o) => {
    o = o || {};
    const fill = m => {
      const v = hl[m];
      if (!v) return 'var(--body2)';
      if (v === 'p') return 'var(--acc)';
      if (v === 's') return 'var(--acc-s)';
      return `color-mix(in srgb, var(--acc) ${Math.round(25 + v * 75)}%, var(--body2))`;
    };
    const half = (map) => Object.keys(map).map(m => `<g fill="${fill(m)}" data-m="${m}">${map[m]}</g>`).join('');
    const fig = (map, center, dx, label) => `<g transform="translate(${dx},0)"><g fill="var(--body)">${SIL}</g>${half(map)}<g transform="translate(120,0) scale(-1,1)">${half(map)}</g>${center ? Object.keys(center).map(m => `<g fill="${fill(m)}">${center[m]}</g>`).join('') : ''}<text x="60" y="242" text-anchor="middle" class="bm-t">${label}</text></g>`;
    return `<svg class="bodymap" viewBox="0 0 250 248" role="img" aria-label="Mapa anatômico dos músculos trabalhados" style="max-height:${o.h || 230}px">${fig(FRONT, null, 0, 'Frente')}${fig(BACK, BACK_CENTER, 130, 'Costas')}</svg>`;
  };

  /* ---------- Sheet (painel inferior), toast, confirmação ---------- */
  PV.sheet = (title, html, o) => {
    o = o || {};
    PV.closeSheet(true);
    const el = document.createElement('div');
    el.className = 'sheet-wrap';
    el.innerHTML = `<div class="sheet-bg" data-a="closeSheet"></div><div class="sheet ${o.tall ? 'tall' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet-h"><div class="grab"></div><h3>${esc(title)}</h3><button class="ib" data-a="closeSheet" aria-label="Fechar">${PV.ic('x')}</button></div><div class="sheet-b">${html}</div></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('on'));
    if (o.onMount) o.onMount(el);
    PV.mountCharts();
    return el;
  };
  PV.closeSheet = instant => {
    PV.$$('.sheet-wrap').forEach(el => { if (instant) el.remove(); else { el.classList.remove('on'); setTimeout(() => el.remove(), 220); } });
  };
  PV.toast = (msg, kind) => {
    let t = PV.$('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.className = 'on ' + (kind || '');
    clearTimeout(PV._tt); PV._tt = setTimeout(() => { t.className = ''; }, 2600);
  };
  PV.confirm = (title, text, okLabel, onOk, danger) => {
    PV.sheet(title, `<p class="mut">${esc(text)}</p><div class="row gap mt"><button class="btn ghost f1" data-a="closeSheet">Cancelar</button><button class="btn ${danger ? 'danger' : 'pri'} f1" id="cfOk">${esc(okLabel)}</button></div>`, {
      onMount: el => { el.querySelector('#cfOk').onclick = () => { PV.closeSheet(); onOk(); }; }
    });
  };
  PV.haptic = ms => { try { navigator.vibrate && navigator.vibrate(ms || 12); } catch (e) { /* sem suporte */ } };
  let actx = null;
  PV.unlockAudio = () => { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } };
  PV.beep = () => {
    try {
      if (!actx) return;
      [0, 0.22, 0.44].forEach((d, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.frequency.value = i === 2 ? 1320 : 880; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, actx.currentTime + d); g.gain.exponentialRampToValueAtTime(0.3, actx.currentTime + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d + 0.18);
        o.connect(g); g.connect(actx.destination); o.start(actx.currentTime + d); o.stop(actx.currentTime + d + 0.2);
      });
    } catch (e) { /* áudio indisponível */ }
  };
  PV.beepSeq = notes => {
    try {
      if (!actx) PV.unlockAudio();
      if (!actx) return;
      if (actx.state === 'suspended') actx.resume();
      notes.forEach(([d, f]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, actx.currentTime + d); g.gain.exponentialRampToValueAtTime(0.35, actx.currentTime + d + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d + 0.22); o.connect(g); g.connect(actx.destination); o.start(actx.currentTime + d); o.stop(actx.currentTime + d + 0.25); });
    } catch (e) { /* áudio indisponível */ }
  };
  /* Markdown mínimo e seguro para o Coach */
  PV.md = txt => {
    const lines = esc(txt).split('\n');
    let out = '', inList = false;
    lines.forEach(l => {
      const b = l.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      if (/^\s*([-•*]|\d+\.)\s+/.test(l)) { if (!inList) { out += '<ul>'; inList = true; } out += '<li>' + b.replace(/^\s*([-•*]|\d+\.)\s+/, '') + '</li>'; }
      else { if (inList) { out += '</ul>'; inList = false; } if (/^#{1,4}\s/.test(l)) out += '<p><b>' + b.replace(/^#{1,4}\s/, '') + '</b></p>'; else if (b.trim()) out += '<p>' + b + '</p>'; }
    });
    if (inList) out += '</ul>';
    return out;
  };
})();
