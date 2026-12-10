/* PV FIT AI — motor de cálculos (puro, testável em Node). */
(function (root) {
  const D = root.PVD || (typeof require !== 'undefined' ? require('./data.v8.js') : null);
  const S = {};
  const pad = n => String(n).padStart(2, '0');
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  S.mean = mean;
  S.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  S.r1 = x => Math.round(x * 10) / 10;
  S.roundTo = (x, s) => (s > 0 ? Math.round(x / s) * s : Math.round(x));

  /* ---------- Datas (locais) ---------- */
  S.iso = d => { d = d instanceof Date ? d : new Date(d); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  S.parse = s => { const [y, m, dd] = s.split('-').map(Number); return new Date(y, m - 1, dd); };
  S.addDays = (s, n) => { const d = S.parse(s); d.setDate(d.getDate() + n); return S.iso(d); };
  S.diffDays = (a, b) => Math.round((S.parse(a) - S.parse(b)) / 864e5);
  S.weekday = s => S.parse(s).getDay(); // 0 = domingo
  S.weekStart = s => S.addDays(s, -((S.weekday(s) + 6) % 7)); // segunda-feira

  /* ---------- Energia ---------- */
  S.bmr = p => {
    const w = +p.weight, h = +p.height, a = +p.age, male = p.sex !== 'f';
    const mifflin = 10 * w + 6.25 * h - 5 * a + (male ? 5 : -161);
    const bf = +p.bf || 0;
    const katch = bf > 3 && bf < 60 ? 370 + 21.6 * w * (1 - bf / 100) : null;
    return katch ? { value: katch, method: 'Katch-McArdle', mifflin, katch } : { value: mifflin, method: 'Mifflin-St Jeor', mifflin, katch: null };
  };

  S.targets = p => {
    const b = S.bmr(p);
    const act = D.ACT[p.act] || D.ACT.moderado;
    const g = D.GOALS[S.goalOf(p)] || D.GOALS.definicao;
    const w = +p.weight;
    const tdee = b.value * act.f;
    let kcal = tdee * (1 + g.adj) + (+p.kcalAdj || 0);
    const floor = Math.max(b.value, p.sex === 'f' ? 1200 : 1500);
    const floored = kcal < floor;
    if (floored) kcal = floor;
    kcal = Math.round(kcal / 10) * 10;
    const prot = Math.round(g.p * w);
    let fat = Math.round(Math.max(g.f * w, 0.2 * kcal / 9));
    let carb = Math.round((kcal - prot * 4 - fat * 9) / 4);
    if (carb < 80) { fat = Math.round(Math.max(0.6 * w, (kcal - prot * 4 - 320) / 9)); carb = Math.round((kcal - prot * 4 - fat * 9) / 4); }
    const fib = Math.round(14 * kcal / 1000);
    const explain = [
      `TMB (${b.method}): ${Math.round(b.value)} kcal` + (b.katch ? ` — usa seu % de gordura (${p.bf}%).` : ' — fórmula para quando o % de gordura não é conhecido.'),
      `Gasto diário estimado (TDEE) = TMB × ${act.f} (${act.n}) = ${Math.round(tdee)} kcal.`,
      `Objetivo "${g.n}": ${g.adj === 0 ? 'manutenção' : (g.adj > 0 ? '+' : '') + Math.round(g.adj * 100) + '%'} → ${kcal} kcal` + (+p.kcalAdj ? ` (inclui ajuste aprovado de ${p.kcalAdj > 0 ? '+' : ''}${p.kcalAdj} kcal).` : '.'),
      `Proteína: ${g.p} g/kg × ${w} kg = ${prot} g. Gordura: ${(fat / w).toFixed(1)} g/kg (mínimo 20% das kcal) = ${fat} g. Carboidratos: o restante = ${carb} g.`,
      `Fibras: 14 g a cada 1000 kcal = ${fib} g.`
    ];
    if (floored) explain.push('A meta foi limitada para não ficar abaixo da sua TMB/mínimo seguro.');
    return { bmr: Math.round(b.value), method: b.method, factor: act.f, tdee: Math.round(tdee), kcal, p: prot, c: carb, f: fat, fib, explain, floored };
  };

  /* ---------- Fase automática (o app decide cutting / definição / recomposição / ganho) ---------- */
  S.autoGoal = p => {
    const male = p.sex !== 'f';
    const w = +p.weight, h = +p.height;
    const bmi = w / Math.pow(h / 100, 2);
    let bf = +p.bf || null, bfSrc = bf ? 'informado' : null;
    if (!bf) { const nb = S.navyBF(p.sex, h, +p.waist, +p.neck, +p.hip); if (nb) { bf = nb; bfSrc = 'estimado pelas medidas (método da Marinha dos EUA)'; } }
    const off = male ? 0 : 8;
    let goal, why;
    if (bf) {
      if (bf > 20 + off) { goal = 'cutting'; why = `Percentual de gordura de ${bf}% (${bfSrc}) está acima de ${20 + off}%: reduzir gordura é o que mais aproxima o shape em V e a definição abdominal.`; }
      else if (bf > 15 + off) { goal = 'definicao'; why = `Com ${bf}% de gordura (${bfSrc}), um déficit moderado revela a musculatura sem sacrificar o desempenho.`; }
      else if (bf > 11 + off) { goal = 'recomp'; why = `Com ${bf}% de gordura (${bfSrc}), a recomposição (déficit leve + proteína alta + progressão de cargas) permite perder gordura e ganhar músculo ao mesmo tempo.`; }
      else { goal = 'ganho'; why = `Com ${bf}% de gordura (${bfSrc}) você já está magro: um superávit leve maximiza o ganho de massa com pouca gordura.`; }
    } else if (+p.waist) {
      const r = +p.waist / h;
      if (r > 0.53) { goal = 'cutting'; why = `Relação cintura/altura de ${r.toFixed(2)} (acima de 0,53) indica gordura abdominal acima do ideal.`; }
      else if (r > 0.48) { goal = 'definicao'; why = `Relação cintura/altura de ${r.toFixed(2)}: um déficit moderado deve deixar a cintura mais fina e o abdômen mais visível.`; }
      else if (r > 0.45) { goal = 'recomp'; why = `Relação cintura/altura de ${r.toFixed(2)}: boa composição, ideal para recomposição.`; }
      else { goal = 'ganho'; why = `Relação cintura/altura de ${r.toFixed(2)}: cintura fina, momento de ganhar massa com superávit leve.`; }
    } else {
      if (bmi >= 27) { goal = 'cutting'; why = `IMC de ${bmi.toFixed(1)} sugere excesso de gordura (o IMC não diferencia músculo; informe cintura e pescoço para mais precisão).`; }
      else if (bmi >= 23.5) { goal = 'definicao'; why = `IMC de ${bmi.toFixed(1)} com 3 anos de treino: um déficit moderado tende a revelar definição. Informe cintura e pescoço para o app refinar a decisão.`; }
      else if (bmi >= 21) { goal = 'recomp'; why = `IMC de ${bmi.toFixed(1)}: faixa boa para recomposição corporal.`; }
      else { goal = 'ganho'; why = `IMC de ${bmi.toFixed(1)}: há espaço para ganhar massa com superávit leve.`; }
    }
    const tw = +p.targetWeight;
    if (tw && Math.abs(tw - w) >= 2) {
      const wantsLoss = tw < w;
      const isLoss = ['cutting', 'definicao'].includes(goal);
      const isGain = goal === 'ganho';
      if (wantsLoss && isGain) { goal = 'recomp'; why += ` Como sua meta é ${tw} kg (abaixo do atual), o app escolheu recomposição em vez de superávit.`; }
      if (!wantsLoss && isLoss && goal !== 'cutting') { goal = 'recomp'; why += ` Como sua meta é ${tw} kg (acima do atual), o app escolheu recomposição em vez de déficit.`; }
    }
    return { goal, why, bf, bmi: S.r1(bmi) };
  };
  S.goalOf = p => (p.goalMode === 'auto' || !p.goal ? S.autoGoal(p).goal : p.goal);

  /* ---------- Hidratação ---------- */
  S.water = (p, ctx) => {
    ctx = ctx || {};
    if (+p.waterManual > 0) return { ml: +p.waterManual, parts: [['Meta definida manualmente', +p.waterManual]], manual: true };
    const w = +p.weight;
    const parts = [['Base: 35 ml × ' + w + ' kg', Math.round(35 * w)]];
    if (ctx.training) parts.push(['Treino: 500 ml por hora (' + (p.sessionMin || 75) + ' min)', Math.round((p.sessionMin || 75) / 60 * 500)]);
    const heat = { normal: 0, quente: 400, muito: 700 }[p.heat || 'normal'] || 0;
    if (heat) parts.push(['Clima quente', heat]);
    const sw = { baixa: 0, media: 250, alta: 500 }[p.sweat || 'media'] || 0;
    if (sw) parts.push(['Sudorese ' + ({ media: 'média', alta: 'alta' }[p.sweat || 'media']), sw]);
    let ml = parts.reduce((s, x) => s + x[1], 0);
    ml = Math.min(5000, Math.round(ml / 50) * 50);
    return { ml, parts, capped: ml === 5000 };
  };

  /* ---------- Alimentos ---------- */
  S.foodsMap = (custom, supps, prices) => {
    const m = {};
    D.FOODS.forEach(f => { m[f.id] = prices && prices[f.id] && +prices[f.id].rkg > 0 ? Object.assign({}, f, { pr: +prices[f.id].rkg, prMine: prices[f.id] }) : f; });
    (custom || []).forEach(f => { m[f.id] = Object.assign({ grp: 'custom', step: 5, src: 'Cadastro próprio', ez: 1, pr: 0 }, f, prices && prices[f.id] && +prices[f.id].rkg > 0 ? { pr: +prices[f.id].rkg, prMine: prices[f.id] } : {}); });
    (supps || []).forEach(s => {
      const d = +s.dose || 1;
      m['sup:' + s.id] = { id: 'sup:' + s.id, n: s.n, grp: 'sup', kcal: (+s.kcal || 0) / d * 100, p: (+s.p || 0) / d * 100, c: (+s.c || 0) / d * 100, f: (+s.f || 0) / d * 100, fib: 0, step: 1, unit: s.unit || 'g', hm: ['dose', d], src: 'Rótulo informado', ez: 1, pr: 0 };
    });
    return m;
  };
  S.mac = (food, g) => {
    const k = (+g || 0) / 100;
    if (!food) return { kcal: 0, p: 0, c: 0, f: 0, fib: 0 };
    return { kcal: food.kcal * k, p: food.p * k, c: food.c * k, f: food.f * k, fib: (food.fib || 0) * k };
  };
  S.add = (a, b) => ({ kcal: a.kcal + b.kcal, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f, fib: (a.fib || 0) + (b.fib || 0) });
  S.zero = () => ({ kcal: 0, p: 0, c: 0, f: 0, fib: 0 });
  S.sumItems = (items, F) => items.reduce((acc, it) => S.add(acc, it.m ? it.m : S.mac(F[it.f], it.g)), S.zero());
  const MAXG = { prot: 300, carb: 450, fruta: 300, gord: 60, lat: 400, leg: 250, veg: 300, sup: 100, custom: 400 };
  S.maxG = f => ({ macarrao: 180, aveia: 120, pao_frances: 200, pao_integral: 200, mel: 40, azeite: 25, amendoim: 40, ovo: 250, clara: 300, whey: 60, abacate: 150 })[f.id] || MAXG[f.grp] || 400;
  S.step = f => f.step || 5;
  S.qty = (f, g) => {
    const gg = Math.round(g);
    const unit = f.unit || 'g';
    let hm = '';
    if (f.hm && f.hm[1] > 0) {
      const n = g / f.hm[1];
      const nr = Math.round(n * 2) / 2;
      if (nr > 0) hm = '≈ ' + String(nr).replace('.', ',') + ' ' + f.hm[0] + (nr > 1 && !/s$/.test(f.hm[0]) && f.hm[0].split(' ').length === 1 ? 's' : '');
    }
    return { txt: gg + ' ' + unit, hm };
  };

  /* ---------- Plano alimentar ---------- */
  function pickFood(id, role, F, exclude, prefer) {
    const pf = prefer && prefer[id];
    if (pf && F[pf] && !exclude.has(pf)) return pf;
    if (F[id] && !exclude.has(id)) return id;
    const orig = F[id];
    if (!orig) return null;
    const key = role === 'x' ? 'kcal' : role;
    const c = Object.values(F).filter(f => f.grp === orig.grp && !exclude.has(f.id) && f.grp !== 'sup' && f[key] > 0)
      .sort((a, b) => Math.abs(a[key] - orig[key]) - Math.abs(b[key] - orig[key]));
    return c.length ? c[0].id : null;
  }
  S.solveTemplate = (tpl, target, F, ctx) => {
    ctx = ctx || {};
    const exclude = ctx.exclude || new Set();
    const suppItems = ctx.suppItems || [];
    const hasProtSupp = suppItems.some(s => F[s.f] && F[s.f].p * s.g / 100 >= 10);
    const items = suppItems.map(s => ({ f: s.f, g: s.g, sup: true }));
    let acc = S.sumItems(items, F);
    const roles = [];
    const inTpl = new Set();
    tpl.it.forEach(t => {
      if (t.f === 'whey' && hasProtSupp) return; // proteína já vem do suplemento incluído na dieta
      const id = pickFood(t.f, t.r, F, exclude, ctx.prefer);
      if (!id) return;
      inTpl.add(id);
      if (t.r === 'x') { items.push({ f: id, g: t.g }); acc = S.add(acc, S.mac(F[id], t.g)); }
      else roles.push({ f: id, r: t.r });
    });
    (ctx.extra || []).forEach(x => { if (!F[x[0]] || exclude.has(x[0]) || inTpl.has(x[0])) return; items.push({ f: x[0], g: x[1], health: true }); acc = S.add(acc, S.mac(F[x[0]], x[1])); });
    const rem = { p: target.p - acc.p, c: target.c - acc.c, f: target.f - acc.f };
    ['p', 'c', 'f'].forEach(role => {
      roles.filter(x => x.r === role).forEach(x => {
        const food = F[x.f];
        const per = food[role] / 100;
        let g = rem[role] > 0 && per > 0 ? rem[role] / per : 0;
        g = S.clamp(g, 0, S.maxG(food));
        g = S.roundTo(g, S.step(food));
        if (g > 0) {
          items.push({ f: x.f, g });
          const m = S.mac(food, g);
          rem.p -= m.p; rem.c -= m.c; rem.f -= m.f;
        }
      });
    });
    const tot = S.sumItems(items, F);
    return { items, tot, rem, roles: roles.map(r => r.r) };
  };

  /* Dia reorganizado: refeições já comidas entram com o que foi registrado e as que faltam
     são recalculadas com o que sobrou das metas (o que passou num lugar sai das próximas). */
  S.buildDay = (targets, cfg, F) => {
    cfg = cfg || {};
    const eatenIds = new Set(cfg.eatenIds || []);
    if (!eatenIds.size) return S.buildDayBase(targets, cfg, F);
    const all = (cfg.meals || D.MEALS.map(m => Object.assign({}, m, { on: !m.off }))).filter(m => m.on !== false);
    const skc = all.reduce((s, m) => s + m.kc, 0) || 1, sp = all.reduce((s, m) => s + m.p, 0) || 1;
    const origT = m => { const kc = m.kc / skc, ps = m.p / sp, t = { p: targets.p * ps, f: targets.f * kc, kcal: targets.kcal * kc }; t.c = Math.max(0, (t.kcal - t.p * 4 - t.f * 9) / 4); return t; };
    const cons = cfg.consumed || S.zero();
    const rest = all.filter(m => !eatenIds.has(m.id));
    const T = { p: Math.max(0, targets.p - cons.p), c: Math.max(0, targets.c - cons.c), f: Math.max(0, targets.f - cons.f) };
    T.kcal = T.p * 4 + T.c * 4 + T.f * 9;
    const restPlan = rest.length ? S.buildDayBase(T, Object.assign({}, cfg, { meals: rest }), F) : { meals: [], tot: S.zero() };
    const mac = it => (it.m ? it.m : S.mac(F[it.f], it.g));
    const eaten = all.filter(m => eatenIds.has(m.id)).map(m => { const items = ((cfg.eatenItems || {})[m.id] || []).map(x => Object.assign({}, x)); return { id: m.id, n: m.n, t: m.t, vi: 0, tplName: 'Você comeu', prep: '', items, tot: items.reduce((a, it) => S.add(a, mac(it)), S.zero()), target: origT(m), override: false, swap: null, eaten: true }; });
    const out = eaten.concat(restPlan.meals.map(m => Object.assign(m, { planTarget: origT(all.find(x => x.id === m.id)) }))).sort((a, b) => (a.t < b.t ? -1 : 1));
    const extra = { kcal: cons.kcal - eaten.reduce((a, m) => a + m.tot.kcal, 0), p: cons.p - eaten.reduce((a, m) => a + m.tot.p, 0), c: cons.c - eaten.reduce((a, m) => a + m.tot.c, 0), f: cons.f - eaten.reduce((a, m) => a + m.tot.f, 0), fib: (cons.fib || 0) - eaten.reduce((a, m) => a + (m.tot.fib || 0), 0) };
    return { meals: out, tot: S.add(cons, restPlan.tot), rebalanced: true, consumed: cons, extra };
  };
  S.buildDayBase = (targets, cfg, F) => {
    cfg = cfg || {};
    const exclude = new Set(cfg.exclude || []);
    const meals = (cfg.meals || D.MEALS.map(m => Object.assign({}, m, { on: !m.off }))).filter(m => m.on !== false);
    const skc = meals.reduce((s, m) => s + m.kc, 0) || 1, sp = meals.reduce((s, m) => s + m.p, 0) || 1;
    const supps = (cfg.supps || []).filter(s => s.diet);
    const ids = meals.map(m => m.id);
    const suppBy = {};
    const fallback = ['pos', 'lanche2', 'lanche1', 'cafe', 'ceia'].find(x => ids.includes(x)) || ids[0];
    supps.forEach(s => {
      const mid = ids.includes(s.meal) ? s.meal : fallback;
      (suppBy[mid] = suppBy[mid] || []).push({ f: 'sup:' + s.id, g: +s.dose || 1 });
    });
    const variant = cfg.variant || {}, overrides = cfg.overrides || {};
    const base = meals.map(m => {
      const kc = m.kc / skc, ps = m.p / sp;
      const t = { p: targets.p * ps, f: targets.f * kc };
      t.kcal = targets.kcal * kc;
      t.c = Math.max(0, (t.kcal - t.p * 4 - t.f * 9) / 4);
      return { m, t };
    });
    const solveAll = adj => base.map((b, i) => {
      const tpls = D.TEMPLATES[b.m.id] || [];
      const vi = S.clamp(+variant[b.m.id] || 0, 0, Math.max(0, tpls.length - 1));
      if (overrides[b.m.id]) {
        const items = overrides[b.m.id].map(x => Object.assign({}, x));
        return { b, vi, tpl: null, items, tot: S.sumItems(items, F), roles: [], override: true };
      }
      const tpl = tpls[vi];
      const t = adj ? { p: b.t.p + adj[i].p, c: b.t.c + adj[i].c, f: b.t.f + adj[i].f } : b.t;
      if (!tpl) { const items = (suppBy[b.m.id] || []).slice(); return { b, vi, tpl: null, items, tot: S.sumItems(items, F), roles: [] }; }
      const hctx = { exclude, prefer: cfg.prefer, extra: (cfg.extra || {})[b.m.id] };
      const r = S.solveTemplate(tpl, t, F, Object.assign({ suppItems: suppBy[b.m.id] }, hctx));
      let swap = null;
      if ((suppBy[b.m.id] || []).length) {
        // Mostra o que o suplemento substituiu: mesma refeição resolvida sem ele.
        const r0 = S.solveTemplate(tpl, t, F, hctx), ch = [];
        r0.items.forEach(x => { if (x.sup) return; const now = r.items.find(y => y.f === x.f && !y.sup); const g1 = now ? now.g : 0; if (Math.abs(g1 - x.g) >= 5) ch.push({ f: x.f, from: x.g, to: g1 }); });
        r.items.forEach(y => { if (!y.sup && !r0.items.some(x => x.f === y.f)) ch.push({ f: y.f, from: 0, to: y.g }); });
        swap = { sups: suppBy[b.m.id].map(x => x.f), changes: ch };
      }
      return { b, vi, tpl, items: r.items, tot: r.tot, roles: r.roles, swap };
    });
    let res = solveAll(null);
    let adj = base.map(() => ({ p: 0, c: 0, f: 0 }));
    const errOf = rr => { const tt = rr.reduce((a, r) => S.add(a, r.tot), S.zero()); return Math.abs(targets.p - tt.p) / 3 + Math.abs(targets.c - tt.c) / 6 + Math.abs(targets.f - tt.f) / 3; };
    let best = res, bestErr = errOf(res);
    for (let pass = 0; pass < 12; pass++) {
      const tot = res.reduce((a, r) => S.add(a, r.tot), S.zero());
      const diff = { p: targets.p - tot.p, c: targets.c - tot.c, f: targets.f - tot.f };
      if (Math.abs(diff.p) < 3 && Math.abs(diff.c) < 6 && Math.abs(diff.f) < 3) break;
      ['p', 'c', 'f'].forEach(k => {
        const w = res.map(r => (r.roles.includes(k) ? (k === 'p' ? r.b.t.p : r.b.t.kcal) : 0));
        const ws = w.reduce((s, x) => s + x, 0);
        if (ws > 0) res.forEach((r, i) => { adj[i][k] += diff[k] * w[i] / ws; });
      });
      res = solveAll(adj);
      const e = errOf(res); if (e < bestErr) { best = res; bestErr = e; }
    }
    res = best;
    const out = res.map(r => ({
      id: r.b.m.id, n: r.b.m.n, t: r.b.m.t, vi: r.vi, tplName: r.tpl ? r.tpl.n : (r.override ? 'Personalizada' : ''),
      prep: r.tpl ? r.tpl.prep : '', items: r.items, tot: r.tot, target: r.b.t, override: !!r.override, swap: r.swap || null
    }));
    return { meals: out, tot: out.reduce((a, m) => S.add(a, m.tot), S.zero()) };
  };

  /* ---------- Substituições ---------- */
  S.BASIS = { prot: 'p', carb: 'c', fruta: 'c', leg: 'c', lat: 'p', gord: 'f', veg: 'kcal', custom: 'kcal', sup: 'p' };
  S.SUB_GROUPS = { carb: ['carb', 'fruta'], fruta: ['fruta', 'carb'], prot: ['prot'], lat: ['lat', 'prot'], leg: ['leg'], gord: ['gord'], veg: ['veg'], custom: ['custom', 'carb', 'prot'], sup: ['prot'] };
  S.substitutes = (foodId, g, F, o) => {
    o = o || {};
    const orig = F[foodId];
    if (!orig) return [];
    const mode = o.mode || 'auto';
    const basis = ['kcal', 'p', 'c'].includes(mode) ? mode : (S.BASIS[orig.grp] || 'kcal');
    const groups = S.SUB_GROUPS[orig.grp] || [orig.grp];
    const exclude = new Set(o.exclude || []);
    const pantry = new Set(o.pantry || []);
    const om = S.mac(orig, g);
    let list = Object.values(F).filter(f => f.id !== foodId && groups.includes(f.grp) && !exclude.has(f.id));
    if (o.pantryOnly) list = list.filter(f => pantry.has(f.id));
    const res = [];
    list.forEach(f => {
      if (!(f[basis] > 0) || !(orig[basis] > 0)) return;
      let q = g * orig[basis] / f[basis];
      q = S.roundTo(q, Math.max(5, S.step(f)));
      if (q <= 0 || q > S.maxG(f) * 2.5) return;
      const m = S.mac(f, q);
      const diff = { kcal: m.kcal - om.kcal, p: m.p - om.p, c: m.c - om.c, f: m.f - om.f };
      const score = Math.abs(diff.kcal) / 9 + Math.abs(diff.p) + Math.abs(diff.c) * 0.6 + Math.abs(diff.f) * 1.2 + (f.grp === orig.grp ? 0 : 6);
      res.push({ f: f.id, g: q, m, diff, score, cost: (f.pr || 0) * q / 1000, ez: f.ez || 2, home: pantry.has(f.id) });
    });
    if (mode === 'custo') res.sort((a, b) => a.cost - b.cost || a.score - b.score);
    else if (mode === 'preparo') res.sort((a, b) => a.ez - b.ez || a.score - b.score);
    else res.sort((a, b) => a.score - b.score);
    return res.slice(0, o.n || 6);
  };

  /* Lista de compras: agrega itens de vários dias. */
  S.shopping = (days, F) => {
    const agg = {};
    days.forEach(d => d.meals.forEach(m => m.items.forEach(it => {
      if (!F[it.f] || F[it.f].grp === 'sup') return;
      agg[it.f] = (agg[it.f] || 0) + it.g;
    })));
    return Object.keys(agg).map(id => ({ f: id, g: agg[id], cost: (F[id].pr || 0) * agg[id] / 1000 }))
      .sort((a, b) => (F[a.f].grp > F[b.f].grp ? 1 : -1));
  };

  /* Lista de compras por período: soma o cardápio de 7 dias e escala para 15 ou 30 dias.
     Arroz, feijão e lentilha aparecem cozidos (como no cardápio) com a quantidade crua aproximada para comprar. */
  S.RAW = { arroz: 2.5, arroz_int: 2.5, feijao: 2.5, feijao_preto: 2.5, lentilha: 2.5 };
  /* Preço que você pagou → R$ por kg do alimento como ele aparece no cardápio (cozido, quando for o caso). */
  S.UNIT_G = { ovo: 50, pao_frances: 50, atum: 120 };
  S.priceToRkg = (food, paid, qty, unit) => {
    paid = +paid; qty = +qty; if (!(paid > 0) || !(qty > 0)) return null;
    const g = { kg: 1000, g: 1, L: 1000, ml: 1, un: S.UNIT_G[food.id] || (food.hm ? food.hm[1] : 0), duzia: 12 * (S.UNIT_G[food.id] || 50) }[unit] * qty;
    if (!(g > 0)) return null;
    const rkg = paid / (g / 1000);
    return S.RAW[food.id] ? rkg / S.RAW[food.id] : rkg;
  };
  /* Gasto real: soma das compras registradas ÷ soma dos dias que cada compra cobre. */
  S.spendStats = purchases => {
    const ps = (purchases || []).filter(p => +p.v > 0 && +p.dias > 0);
    if (!ps.length) return null;
    const tot = ps.reduce((a, p) => a + +p.v, 0), days = ps.reduce((a, p) => a + +p.dias, 0), day = tot / days;
    return { n: ps.length, tot, days, day, week: day * 7, d15: day * 15, month: day * 30 };
  };
  S.shoppingFor = (weekDays, F, nDays) => {
    const k = (nDays || 7) / Math.max(1, weekDays.length);
    return S.shopping(weekDays, F).map(x => { const g = x.g * k; return { f: x.f, g, raw: S.RAW[x.f] ? g / S.RAW[x.f] : null, cost: x.cost * k }; });
  };
  S.buyUnit = (f, g) => {
    if (f.id === 'ovo') { const u = Math.ceil(g / 50); return u >= 12 ? `${u} ovos (≈ ${String(Math.ceil(u / 12 * 2) / 2).replace('.', ',')} dúzias)` : `${u} ovos`; }
    if (f.id === 'pao_frances') return `${Math.ceil(g / 50)} pães`;
    if (f.unit === 'ml') return g >= 1000 ? `${String(Math.ceil(g / 1000)).replace('.', ',')} L` : `${Math.round(g)} ml`;
    if (f.id === 'atum') return `${Math.ceil(g / 120)} latas (120 g drenado)`;
    return g >= 1000 ? `${String(S.r1(g / 1000)).replace('.', ',')} kg` : `${Math.round(g / 10) * 10} g`;
  };

  /* "Falta X de proteína/carbo/gordura/fibra/kcal": opções de alimento com a quantidade que fecha a meta,
     penalizando as que estouram as calorias (ou outros macros) que ainda restam no dia. */
  S.GAP_GROUPS = { p: ['prot', 'lat', 'leg', 'sup', 'custom'], c: ['carb', 'fruta', 'leg', 'custom'], f: ['gord', 'lat', 'custom'], fib: ['leg', 'veg', 'fruta', 'carb', 'custom'], kcal: ['carb', 'fruta', 'gord', 'lat', 'prot', 'leg', 'custom'] };
  /* "Fechar o dia": combinação de até 4 alimentos (proteína, carboidrato, gordura e, se for fibra, vegetal)
     cujas gramas são calculadas juntas por mínimos quadrados não negativos, para chegar perto de TODOS os
     macros que faltam sem estourar nenhum (tolerância: o maior entre 5 g e 10% do que falta; kcal 5%). */
  const solveLin = (A, b) => { // Gauss com pivô; A n×n
    const n = b.length, M = A.map((r, i) => r.concat(b[i]));
    for (let c = 0; c < n; c++) {
      let piv = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      if (Math.abs(M[piv][c]) < 1e-12) return null;
      [M[c], M[piv]] = [M[piv], M[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j]; }
    }
    return M.map((r, i) => r[n] / r[i]);
  };
  /* min Σ w_k (t_k − Σ_i x_i a_ik)²  com 0 ≤ x_i ≤ cap_i (x em unidades de 100 g) */
  const nnls = (cols, t, w, caps) => {
    const n = cols.length, K = t.length; let best = null;
    const cost = x => t.reduce((a, tk, k) => { const v = cols.reduce((s, c, i) => s + x[i] * c[k], 0); return a + w[k] * (tk - v) * (tk - v); }, 0);
    for (let mask = 1; mask < (1 << n); mask++) {
      const idx = []; for (let i = 0; i < n; i++) if (mask & (1 << i)) idx.push(i);
      const A = idx.map(i => idx.map(j => cols[i].reduce((s, v, k) => s + w[k] * v * cols[j][k], 0)));
      const b = idx.map(i => cols[i].reduce((s, v, k) => s + w[k] * v * t[k], 0));
      const sol = solveLin(A, b); if (!sol) continue;
      const x = new Array(n).fill(0); let ok = true;
      idx.forEach((i, j) => { x[i] = sol[j]; if (x[i] < -1e-9) ok = false; x[i] = Math.min(Math.max(0, x[i]), caps[i]); });
      if (!ok) continue;
      const c = cost(x); if (!best || c < best.c) best = { x, c };
    }
    return best;
  };
  S.dayTol = (t, k) => (k === 'kcal' ? Math.max(60, t * 0.05) : Math.max(5, t * 0.1));
  S.dayTolTotal = (t, k) => (k === 'kcal' ? Math.max(60, t * 0.04) : Math.max(5, t * 0.05)); // margem no total do dia
  S.closeDay = (rem, F, opts) => {
    opts = opts || {};
    const ex = new Set(opts.exclude || []), pantry = new Set(opts.pantry || []), focus = opts.focus || 'p';
    const T = { p: Math.max(0, rem.p), c: Math.max(0, rem.c), f: Math.max(0, rem.f), fib: Math.max(0, rem.fib || 0) };
    T.kcal = Math.max(0, rem.kcal);
    const keys = ['p', 'c', 'f'].concat(focus === 'fib' ? ['fib'] : []);
    const ok = f => f && !ex.has(f.id) && f.kcal > 0;
    const hasProtSupp = Object.values(F).some(f => f.grp === 'sup' && f.p > 50);
    const all = Object.values(F).filter(ok);
    const top = (list, score, n) => list.sort((a, b) => score(b) - score(a)).slice(0, n);
    const P = top(all.filter(f => (['prot', 'lat'].includes(f.grp) || (f.grp === 'sup' && f.p > 50)) && f.p * 4 / f.kcal > 0.45 && !(f.id === 'whey' && hasProtSupp)), f => f.p * 4 / f.kcal + (pantry.has(f.id) ? 0.05 : 0), 8);
    const Cc = top(all.filter(f => ['carb', 'fruta', 'leg'].includes(f.grp) && f.c * 4 / f.kcal > 0.5), f => (focus === 'fib' ? (f.fib || 0) / f.kcal * 40 : 0) + f.c * 4 / f.kcal - (f.f * 9 / f.kcal) + (pantry.has(f.id) ? 0.05 : 0), 8);
    const G = top(all.filter(f => f.grp === 'gord'), f => f.f * 9 / f.kcal, 4);
    const Vg = focus === 'fib' ? top(all.filter(f => f.grp === 'veg' && (f.fib || 0) > 1.5), f => f.fib / f.kcal, 3) : [];
    const slots = [T.p > 3 ? P : [null], T.c > 5 || focus === 'fib' ? Cc.concat([null]) : [null], T.f > 3 ? G.concat([null]) : [null], Vg.length ? Vg.concat([null]) : [null]];
    const w = keys.map(k => (k === focus ? 2 : 1) / Math.pow(Math.max(T[k], k === 'fib' ? 5 : 10), 2));
    const tv = keys.map(k => T[k]);
    const res = [];
    slots[0].forEach(pf => slots[1].forEach(cf => slots[2].forEach(gf => slots[3].forEach(vf => {
      const foods = [pf, cf, gf, vf].filter(Boolean); if (!foods.length) return;
      const big = T.kcal > 900 ? 2 : 1; // muita coisa faltando: porções de até 2 refeições
      const cap = foods.map(f => Math.min(S.maxG(f) * big, (S.PORTION_F[f.id] || (S.PORTION[f.grp] || 250) * 1.5) * big) / 100);
      const sol = nnls(foods.map(f => keys.map(k => f[k] || 0)), tv, w, cap); if (!sol) return;
      const items = foods.map((f, i) => ({ f: f.id, g: Math.round(sol.x[i] * 100 / S.step(f)) * S.step(f) })).filter(x => x.g >= (F[x.f].grp === 'gord' ? 8 : F[x.f].grp === 'sup' ? 10 : 25));
      if (!items.length) return;
      const tot = items.reduce((a, x) => S.add(a, S.mac(F[x.f], x.g)), S.zero());
      let pen = 0; const chk = {};
      ['p', 'c', 'f', 'kcal'].concat(focus === 'fib' ? ['fib'] : []).forEach(k => { const d = tot[k] - T[k], tol = S.dayTol(T[k], k); chk[k] = { got: tot[k], want: T[k], d, ok: Math.abs(d) <= tol || (d < 0 && T[k] - tot[k] <= tol) }; pen += Math.pow(d / Math.max(tol, 1), 2) * (d > tol ? 4 : 1) * (k === focus ? 2 : 1); });
      pen += items.length * 0.15 - items.filter(x => pantry.has(x.f)).length * 0.1;
      res.push({ items: items.map(x => Object.assign(x, { m: S.mac(F[x.f], x.g), qty: S.qty(F[x.f], x.g) })), tot, chk, pen, allOk: Object.values(chk).every(c => c.ok) });
    }))));
    res.sort((a, b) => a.pen - b.pen);
    const out = [], seen = new Set();
    for (const r of res) { const k = r.items[0].f; if (seen.has(k)) continue; seen.add(k); out.push(r); if (out.length >= (opts.n || 3)) break; }
    return out;
  };
  /* Troca dentro de uma refeição: o item escolhido fica com a quantidade dada e os outros itens ajustáveis
     da refeição são recalculados juntos para a refeição voltar às metas de P, C e G. */
  S.rebalanceMeal = (items, fixedIdx, target, F) => {
    const fixed = new Set(fixedIdx);
    const adj = items.map((_, i) => i).filter(i => !fixed.has(i) && F[items[i].f] && !items[i].sup && !items[i].m && !['veg', 'sup'].includes(F[items[i].f].grp));
    const tot0 = items.filter((_, i) => !adj.includes(i)).reduce((a, it) => S.add(a, it.m ? it.m : S.mac(F[it.f], it.g)), S.zero());
    if (!adj.length) return items.map(x => Object.assign({}, x));
    // cada item ajustável fica entre 50% e 170% do que era (nenhum alimento some da refeição)
    const keys = ['p', 'c', 'f'], lo = adj.map(i => items[i].g * 0.5 / 100), hi = adj.map(i => Math.min(S.maxG(F[items[i].f]), items[i].g * 1.7) / 100);
    const cols = adj.map(i => keys.map(k => F[items[i].f][k] || 0));
    const t = keys.map((k, kk) => Math.max(0, target[k] - tot0[k]) - cols.reduce((a, c, j) => a + c[kk] * lo[j], 0));
    const w = keys.map(k => 1 / Math.pow(Math.max(target[k], 8), 2));
    const sol = nnls(cols, t, w, hi.map((h, j) => Math.max(0, h - lo[j])));
    const out = items.map(x => Object.assign({}, x));
    if (sol) adj.forEach((i, j) => { const st = S.step(F[out[i].f]); out[i].g = Math.round((lo[j] + sol.x[j]) * 100 / st) * st; });
    return out.filter(x => x.m || x.g >= 5);
  };
  S.PORTION_F = { queijo_minas: 90, mussarela: 50, amendoim: 30, azeite: 15, abacate: 150, ovo: 150, clara: 200, aveia: 80, mel: 25, pao_frances: 100, pao_integral: 100, atum: 120 };
  S.PORTION = { prot: 200, lat: 300, carb: 250, fruta: 250, leg: 200, gord: 40, veg: 200, custom: 250 }; // porção máxima razoável por vez
  /* Combinação de até 3 alimentos diferentes (porções normais) que fecha a meta quando um só não basta. */
  S.gapCombo = (key, need, rem, F, opts) => {
    const out = [], ex = new Set((opts && opts.exclude) || []), r = Object.assign({}, rem);
    let left = need;
    for (let i = 0; i < 3 && left > (key === 'kcal' ? 40 : key === 'fib' ? 1 : 3); i++) {
      const o = S.gapFoods(key, left, r, F, Object.assign({}, opts, { exclude: Array.from(ex), n: 1 }))[0];
      if (!o) break;
      out.push(o); ex.add(o.f); left -= o.m[key];
      ['kcal', 'p', 'c', 'f'].forEach(k => { r[k] -= o.m[k]; });
    }
    const tot = out.reduce((a, o) => S.add(a, o.m), S.zero());
    return { items: out, tot, cover: Math.min(1, tot[key] / need) };
  };
  S.gapFoods = (key, need, rem, F, opts) => {
    opts = opts || {};
    if (!(need > 0)) return [];
    const ex = new Set(opts.exclude || []), pantry = new Set(opts.pantry || []);
    const hasProtSupp = Object.values(F).some(f => f.grp === 'sup' && f.p > 50);
    const cands = Object.values(F).filter(f => S.GAP_GROUPS[key].includes(f.grp) && !ex.has(f.id) && (f[key] || 0) > (key === 'kcal' ? 50 : key === 'fib' ? 1.5 : 3) && !(f.id === 'whey' && hasProtSupp) && !(f.grp === 'sup' && key !== 'p'));
    const kc = Math.max(0, rem.kcal);
    const out = cands.map(f => {
      let g = need / (f[key] / 100);
      const mx = f.grp === 'sup' ? (f.hm ? f.hm[1] * 2 : 60) : Math.min(S.maxG(f), S.PORTION_F[f.id] || S.PORTION[f.grp] || 250);
      g = S.clamp(g, 0, mx);
      g = Math.max(S.step(f), S.roundTo(g, f.grp === 'sup' && f.hm ? f.hm[1] / 2 : S.step(f)));
      const m = S.mac(f, g), cover = Math.min(1, m[key] / need);
      let pen = 0;
      if (key !== 'kcal') pen += Math.max(0, m.kcal - kc) / Math.max(150, kc || 150);
      ['p', 'c', 'f'].filter(x => x !== key).forEach(x => { pen += 0.5 * Math.max(0, m[x] - Math.max(0, rem[x])) / Math.max(20, Math.max(0, rem[x]) || 20); });
      const ideal = { p: 4, c: 4, f: 9 }[key];
      if (ideal) pen += 0.12 * Math.max(0, m.kcal / (Math.max(1, m[key]) * ideal) - 1);
      const score = cover - pen + (pantry.has(f.id) ? 0.08 : 0) - (f.ez || 1) * 0.01;
      return { f: f.id, g, m, cover, score, pantry: pantry.has(f.id), qty: S.qty(f, g) };
    }).sort((a, b) => b.score - a.score);
    const pick = [], per = {};
    for (const o of out) { const gr = F[o.f].grp; if ((per[gr] || 0) >= 2) continue; per[gr] = (per[gr] || 0) + 1; pick.push(o); if (pick.length >= (opts.n || 4)) break; }
    return pick;
  };

  /* ---------- Treino / progressão ---------- */
  S.parseReps = r => { const m = String(r).match(/(\d+)\s*[-–]\s*(\d+)/); if (m) return [+m[1], +m[2]]; const n = parseInt(r, 10) || 10; return [n, n]; };
  S.e1rm = (kg, reps, rir) => { kg = +kg || 0; reps = +reps || 0; if (!kg || !reps) return 0; const eff = Math.min(15, reps + (+rir || 0)); return kg * (1 + eff / 30); };
  S.bodyKg = 75; // atualizado pelo app com o peso atual (exercícios de peso corporal)
  S.effLoad = (ex, kg) => (ex && ex.bw ? S.bodyKg + (+kg || 0) : +kg || 0);
  /* Séries de trabalho: tudo menos aquecimento. Drop set guarda as quedas em s.drops [{kg, reps}];
     rest-pause guarda as mini-séries em s.mini [reps, ...] (mesma carga). A série principal (kg × reps)
     é a usada na progressão de carga; o volume soma tudo. */
  S.working = sets => (sets || []).filter(s => s.t !== 'w' && +s.reps > 0);
  S.setVol = s => (+s.kg || 0) * (+s.reps || 0) + (s.drops || []).reduce((a, d) => a + (+d.kg || 0) * (+d.reps || 0), 0) + (s.mini || []).reduce((a, r) => a + (+s.kg || 0) * (+r || 0), 0);
  S.setReps = s => (+s.reps || 0) + (s.drops || []).reduce((a, d) => a + (+d.reps || 0), 0) + (s.mini || []).reduce((a, r) => a + (+r || 0), 0);
  S.setTxt = (s, fk) => {
    fk = fk || (v => String(S.r1(+v || 0)).replace('.', ','));
    let t = fk(s.kg) + '×' + s.reps;
    const dr = (s.drops || []).filter(d => +d.reps > 0);
    if (dr.length) t += dr.map(d => ' → ' + fk(d.kg) + '×' + d.reps).join('');
    const mi = (s.mini || []).filter(r => +r > 0);
    if (mi.length) t += mi.map(r => '+' + r).join('');
    return t;
  };
  S.bestOf = (sets, ex) => {
    const ws = S.working(sets);
    if (!ws.length) return 0;
    return Math.max(...ws.map(s => S.e1rm(S.effLoad(ex, s.kg), s.reps, 0)));
  };
  /* Prescrição do dia por exercício (dupla progressão), como um personal:
     retorna carga exata, variação em kg vs. a última sessão e meta de repetições por série.
     opts.inc: incremento disponível na academia (kg). opts.base: carga atual informada {kg, reps, rir} quando ainda não há histórico. */
  S.progress = (ex, entries, plan, opts) => {
    opts = opts || {};
    const [lo, hi] = S.parseReps(plan.reps);
    const inc = +opts.inc > 0 ? +opts.inc : (ex.inc || 0);
    const tr = plan.rir != null && plan.rir !== '' ? +plan.rir : 2;
    const n = +plan.sets > 0 ? +plan.sets : 3;
    const unit = ex.iso ? 's' : 'reps';
    const k = v => String(S.r1(v)).replace('.', ',');
    const L = v => (ex.bw && !(+v) ? 'peso corporal' : k(v) + ' kg');
    const per = ex.eq === 'halter' ? ' por halter' : ex.uni ? ' por lado' : '';
    let hist = (entries || []).filter(e => S.working(e.sets).length);
    let fromBase = false;
    if (!hist.length && opts.base && +opts.base.reps > 0 && opts.base.kg !== '' && opts.base.kg != null && +opts.base.kg >= 0) {
      const b = opts.base;
      hist = [{ date: 'base', sets: Array.from({ length: n }, () => ({ t: 'v', kg: +b.kg, reps: +b.reps, rir: b.rir == null ? '' : b.rir })) }];
      fromBase = true;
    }
    const stag = S.stagnation(hist, ex);
    const fill = v => Array.from({ length: n }, () => v);
    const res = (o) => Object.assign({ load: o.kg == null ? null : L(o.kg), stag, fromBase, inc, lo, hi, unit, per, delta: o.kg != null && o.lastKg != null ? S.r1(o.kg - o.lastKg) : 0 }, o);
    const last = hist[hist.length - 1];
    const ws = last ? S.working(last.sets) : [];
    if (!ws.length) return res({ act: 'start', kg: null, lastKg: null, targets: fill(hi), title: 'Calibrar a carga hoje', short: 'calibrar', why: `Ainda não há histórico. Escolha uma carga com a qual você faça ${hi} ${unit} deixando ~${tr} repetições em reserva (RIR ${tr}). Dica: informe suas cargas atuais em Treino → "Informar cargas atuais" para o app prescrever desde o primeiro dia.` });
    const top = Math.max(...ws.map(s => +s.kg || 0));
    const ts = ws.filter(s => (+s.kg || 0) === top);
    const rirs = ts.map(s => s.rir).filter(x => x !== '' && x != null).map(Number);
    const avgRir = rirs.length ? mean(rirs) : null;
    const allHi = ts.every(s => +s.reps >= hi);
    const allLo = ts.every(s => +s.reps >= lo);
    const lastTxt = (fromBase ? 'carga informada: ' : '') + `${L(top)} × ${ts.map(s => s.reps).join(', ')}`;
    const repsPer = i => (ts[i] ? +ts[i].reps : +ts[ts.length - 1].reps);
    if (ex.iso || !inc) {
      if (allHi) return res({ act: 'reps', kg: top, lastKg: top, targets: fill(ex.iso ? hi + 10 : hi + 2), title: ex.iso ? 'Aumente 10 s por série' : 'Aumente a dificuldade', short: ex.iso ? '+10 s' : '+2 reps', why: `Você chegou ao topo da faixa (${lastTxt}). ${ex.iso ? 'Some 10–15 s por série.' : 'Faça +2 repetições por série ou adicione carga (anilha/halter) e volte para ' + lo + ' reps.'}` });
      return res({ act: 'reps', kg: top, lastKg: top, targets: fill(0).map((_, i) => Math.min(hi, repsPer(i) + (ex.iso ? 5 : 1))), title: ex.iso ? 'Some 5 s por série' : 'Some 1 repetição por série', short: ex.iso ? '+5 s' : '+1 rep', why: `Última: ${lastTxt}. Busque +1 ${ex.iso ? 'pequeno acréscimo de tempo' : 'repetição'} em cada série até chegar a ${hi}.` });
    }
    if (avgRir !== null && avgRir >= tr + 2 && allLo) {
      const nk = top + inc * 2;
      return res({ act: 'up', kg: nk, lastKg: top, targets: fill(lo + 1 <= hi ? lo + 1 : lo), title: `Aumente ${k(inc * 2)} kg hoje: ${k(top)} → ${L(nk)}${per}`, short: `+${k(inc * 2)} kg`, why: `Na última sessão (${lastTxt}) sobraram em média ${k(avgRir)} repetições em reserva, acima do alvo (RIR ${tr}). A carga está leve: suba 2 incrementos e faça ${lo}–${hi} ${unit}.` });
    }
    if (allHi) {
      if (avgRir !== null && avgRir < tr - 1) return res({ act: 'hold', kg: top, lastKg: top, targets: fill(hi), title: `Mantenha ${L(top)}${per} e consolide`, short: 'manter', why: `Você chegou a ${hi} ${unit} (${lastTxt}), mas no limite (RIR médio ${k(avgRir)}; alvo ${tr}). Repita a carga buscando ${hi} reps com mais folga; aí sim o app manda subir.` });
      return res({ act: 'up', kg: top + inc, lastKg: top, targets: fill(lo), title: `Aumente ${k(inc)} kg hoje: ${k(top)} → ${L(top + inc)}${per}`, short: `+${k(inc)} kg`, why: `Todas as séries com ${L(top)} chegaram a ${hi} ${unit}, o topo da faixa ${lo}–${hi}${avgRir !== null ? ', com RIR ' + k(avgRir) : ''}. Pela dupla progressão é hora de subir ${k(inc)} kg e recomeçar perto de ${lo} ${unit}.` });
    }
    if (allLo) {
      const tg = fill(0).map((_, i) => Math.min(hi, repsPer(i) + 1));
      return res({ act: 'reps', kg: top, lastKg: top, targets: tg, title: `Mantenha ${L(top)}${per} e some 1 repetição`, short: '+1 rep', why: `Última: ${lastTxt}. Você está dentro da faixa ${lo}–${hi}: mantenha a carga e busque ${tg.join(' · ')} ${unit}. Quando todas as séries chegarem a ${hi}, o app manda aumentar ${k(inc)} kg.` });
    }
    const prev = hist[hist.length - 2];
    const prevBelow = prev && S.working(prev.sets).some(s => (+s.kg || 0) >= top && +s.reps < lo);
    if (prevBelow) {
      const nk = Math.max(0, S.roundTo(top * 0.9, inc));
      const fk = nk === top ? Math.max(0, top - inc) : nk;
      return res({ act: 'down', kg: fk, lastKg: top, targets: fill(Math.round((lo + hi) / 2)), title: `Reduza ${k(top - fk)} kg hoje: ${k(top)} → ${L(fk)}${per}`, short: `−${k(top - fk)} kg`, why: `Duas sessões seguidas abaixo de ${lo} ${unit} com ${L(top)}. Reduza ~10%, execute com técnica limpa dentro da faixa e reconstrua. Confira também sono, calorias e recuperação.` });
    }
    return res({ act: 'hold', kg: top, lastKg: top, targets: fill(lo), title: `Mantenha ${L(top)}${per} e entre na faixa`, short: 'manter', why: `Última: ${lastTxt}, abaixo de ${lo} ${unit}. Uma sessão ruim pode ser sono, alimentação ou fadiga: repita a carga e busque ${lo} ${unit} em todas as séries antes de pensar em subir.` });
  };
  S.stagnation = (entries, ex) => {
    const b = entries.map(e => S.bestOf(e.sets, ex)).filter(x => x > 0);
    if (b.length < 5) return false;
    const before = Math.max(...b.slice(0, -3));
    return Math.max(...b.slice(-3)) <= before;
  };
  S.sessionVolume = s => (s.ex || []).reduce((a, e) => a + S.working(e.sets).reduce((x, st) => x + S.setVol(st), 0), 0);
  S.sessionSets = s => (s.ex || []).reduce((a, e) => a + S.working(e.sets).length, 0);
  S.volumeByMuscle = (sessions, EX) => {
    const v = {};
    Object.keys(D.MUSCLES).forEach(m => { v[m] = 0; });
    sessions.forEach(s => (s.ex || []).forEach(e => {
      const ex = EX[e.id]; if (!ex) return;
      const n = S.working(e.sets).length;
      ex.prim.forEach(m => { v[m] += n; });
      ex.sec.forEach(m => { v[m] += n * 0.5; });
    }));
    return v;
  };
  S.plannedVolume = (dayList, EX, perWeek) => {
    const v = {};
    Object.keys(D.MUSCLES).forEach(m => { v[m] = 0; });
    const f = dayList.length ? (perWeek || dayList.length) / dayList.length : 0;
    dayList.forEach(d => d.ex.forEach(e => {
      const ex = EX[e[0]]; if (!ex) return;
      ex.prim.forEach(m => { v[m] += e[1] * f; });
      ex.sec.forEach(m => { v[m] += e[1] * 0.5 * f; });
    }));
    return v;
  };
  /* Adapta um dia do programa a equipamento e restrições. */
  S.adaptDay = (day, equip, restr) => {
    const allow = (D.EQUIP[equip] || D.EQUIP.full).allow;
    const avoid = new Set();
    (restr || []).forEach(r => (D.RESTRICT[r] ? D.RESTRICT[r].avoid : []).forEach(x => avoid.add(x)));
    const ok = id => D.EX[id] && allow.includes(D.EX[id].eq) && !avoid.has(id);
    const used = new Set();
    const ex = day.ex.map(e => {
      let id = e[0], swapped = null;
      if (!ok(id)) {
        const alt = (D.EX[id].alts || []).find(a => ok(a) && !used.has(a)) || D.EXERCISES.find(x => ok(x.id) && !used.has(x.id) && x.prim[0] === D.EX[id].prim[0]);
        if (alt) { swapped = id; id = alt.id || alt; }
      }
      used.add(id);
      return [id, e[1], e[2], e[3], e[4], swapped, e[6] || null];
    });
    return Object.assign({}, day, { ex });
  };

  /* ---------- Foco do usuário: mais volume para os músculos prioritários ---------- */
  S.SESSION_SETS = { 45: 16, 60: 21, 75: 25, 90: 29 };
  S.FOCUS_WANT = { forearm: 8, lowback: 6, traps: 12, adductors: 10, calves: 14, chest: 14, biceps: 18, triceps: 18, quads: 18, hams: 16, glutes: 16, midback: 14, delt_front: 10 };
  /* faixa semanal de séries quando o músculo é foco: [mínimo, alvo] */
  S.focusRange = m => { const tg = D.VOLUME_TARGET[m] || D.VOLUME_TARGET.default; const w = S.FOCUS_WANT[m] || (D.VOLUME_TARGET[m] ? tg[1] : 16); return [Math.max(tg[0], w - 6), w]; };
  S.applyFocus = (days, order, prio, opts) => {
    opts = opts || {};
    const out = {}, changes = [];
    order.forEach(k => { out[k] = Object.assign({}, days[k], { ex: days[k].ex.map(e => e.slice()) }); });
    const allow = (D.EQUIP[opts.equip] || D.EQUIP.full).allow, avoid = new Set();
    (opts.restr || []).forEach(r => (D.RESTRICT[r] ? D.RESTRICT[r].avoid : []).forEach(x => avoid.add(x)));
    const ok = id => D.EX[id] && allow.includes(D.EX[id].eq) && !avoid.has(id);
    const cap = S.SESSION_SETS[opts.sessionMin] || 25;
    const daySets = k => out[k].ex.reduce((a, e) => a + e[1], 0);
    const vol = () => S.plannedVolume(order.map(k => out[k]), D.EX, opts.perWeek);
    const LOWER = ['quads', 'hams', 'glutes', 'calves', 'adductors', 'lowback'];
    (prio || []).filter(m => !['abs', 'obliques'].includes(m)).forEach(m => {
      const tg = D.VOLUME_TARGET[m] || D.VOLUME_TARGET.default;
      const want = S.focusRange(m)[1];
      const f = order.length ? (opts.perWeek || order.length) / order.length : 1;
      // 1) +1 série nos exercícios que já trabalham o músculo (até 5 séries)
      let guard = 0;
      while (vol()[m] < want - 1 && guard++ < 12) {
        const cand = []; order.forEach(k => out[k].ex.forEach((e, i) => { if (D.EX[e[0]] && D.EX[e[0]].prim[0] === m && e[1] < 5) cand.push([k, i]); }));
        if (!cand.length) break;
        cand.sort((a, b) => (daySets(a[0]) >= cap) - (daySets(b[0]) >= cap) || out[a[0]].ex[a[1]][1] - out[b[0]].ex[b[1]][1]);
        // treino cheio: tira 1 série de um músculo que NÃO é foco e continua acima da manutenção (realoca o volume)
        const v = vol(), pset = new Set(prio);
        const donorIn = k => { const ds = out[k].ex.map((e, j) => [e, j]).filter(([e]) => { const x = D.EX[e[0]]; if (!x || S.isCore(e[0]) || e[1] <= 2) return false; const dm = x.prim[0]; const t2 = D.VOLUME_TARGET[dm] || D.VOLUME_TARGET.default; return !pset.has(dm) && v[dm] - f >= Math.min(t2[0], 8); }); ds.sort((p1, p2) => v[D.EX[p2[0][0]].prim[0]] - v[D.EX[p1[0][0]].prim[0]] || p2[0][1] - p1[0][1]); return ds[0] ? ds[0][1] : -1; };
        const pick = cand.find(([k]) => daySets(k) < cap || donorIn(k) >= 0);
        if (!pick) break;
        const [k, i] = pick;
        if (daySets(k) >= cap) { const dj = donorIn(k); out[k].ex[dj][1]--; changes.push({ k, t: 'less', id: out[k].ex[dj][0], m: D.EX[out[k].ex[dj][0]].prim[0] }); }
        out[k].ex[i][1]++; changes.push({ k, t: 'set', id: out[k].ex[i][0], m });
      }
      // 2) ainda abaixo: novo exercício para o músculo no dia mais adequado
      guard = 0;
      while (vol()[m] < want - 2 && guard++ < 3) {
        const trains = k => out[k].ex.filter(e => D.EX[e[0]] && (D.EX[e[0]].prim.includes(m) || D.EX[e[0]].sec.includes(m))).length;
        const isLowerDay = k => out[k].ex.filter(e => D.EX[e[0]] && LOWER.includes(D.EX[e[0]].prim[0])).length > out[k].ex.length / 2;
        const fits = order.filter(k => daySets(k) + 3 <= cap + 1 && (LOWER.includes(m) ? isLowerDay(k) : !isLowerDay(k)));
        if (!fits.length) break;
        fits.sort((a, b) => trains(b) - trains(a) || daySets(a) - daySets(b));
        const k = fits.find(x => !out[x].ex.some(e => D.EX[e[0]] && D.EX[e[0]].prim[0] === m && !D.EX[e[0]].c && changes.some(c => c.t === 'ex' && c.k === x && c.m === m))) || fits[0];
        const have = new Set(Object.values(out).flatMap(d => d.ex.map(e => e[0])));
        const hasComp = out[k].ex.some(e => D.EX[e[0]] && D.EX[e[0]].prim[0] === m && D.EX[e[0]].c);
        const pool = D.EXERCISES.filter(x => x.prim[0] === m && ok(x.id) && !have.has(x.id) && !x.iso).sort((a, b) => (hasComp ? (a.c ? 1 : 0) - (b.c ? 1 : 0) : (b.c ? 1 : 0) - (a.c ? 1 : 0)));
        const x = pool[0]; if (!x) break;
        const reps = x.c ? '8-12' : '12-15', rest = x.c ? 120 : 60, rir = x.c ? 2 : 1;
        // entra antes do bloco de abdômen (que fica no fim)
        const coreAt = out[k].ex.findIndex(e => S.isCore(e[0]));
        const row = [x.id, 3, reps, rest, rir, null, null];
        if (coreAt >= 0) out[k].ex.splice(coreAt, 0, row); else out[k].ex.push(row);
        changes.push({ k, t: 'ex', id: x.id, m });
        void f;
      }
    });
    return { days: out, changes, vol: vol() };
  };

  /* ---------- Abdômen / core e técnicas avançadas ---------- */
  S.isCore = id => { const x = D.EX[id]; return !!x && (x.prim.includes('abs') || x.prim.includes('obliques')); };
  /* Séries semanais de abdômen (primário 1, secundário 0,5) previstas no programa. */
  S.coreSets = (days, order, perWeek) => {
    const list = order.map(k => days[k]).filter(Boolean);
    const f = list.length ? (perWeek || list.length) / list.length : 0;
    let abs = 0, obl = 0;
    list.forEach(d => d.ex.forEach(e => { const x = D.EX[e[0]]; if (!x) return; if (x.prim.includes('abs')) abs += e[1] * f; else if (x.sec.includes('abs')) abs += e[1] * 0.5 * f; if (x.prim.includes('obliques')) obl += e[1] * f; else if (x.sec.includes('obliques')) obl += e[1] * 0.5 * f; }));
    return { abs: S.r1(abs), obl: S.r1(obl) };
  };
  /* Garante abdômen 3–4x por semana: adiciona um bi-set de core no fim dos dias sem core
     até atingir a meta semanal (padrão 18 séries de abdômen quando o abdômen é prioridade). Não mexe nos outros exercícios. */
  S.ensureCore = (days, order, opts) => {
    opts = opts || {};
    const target = opts.absMin || 18, out = {}, added = [];
    order.forEach(k => { out[k] = Object.assign({}, days[k], { ex: days[k].ex.map(e => e.slice()) }); });
    let bi = 0;
    const noCore = order.filter(k => !out[k].ex.some(e => S.isCore(e[0])));
    for (const k of noCore) {
      if (S.coreSets(out, order, opts.perWeek).abs >= target) break;
      const blk = D.CORE_BLOCKS[bi++ % D.CORE_BLOCKS.length];
      const rows = blk.map((b, j) => [b[0], b[1], b[2], 45, 1, null, j === 0 ? 'bi' : null]);
      const ad = S.adaptDay({ ex: rows }, opts.equip, opts.restr).ex.filter(e => !out[k].ex.some(x => x[0] === e[0]));
      if (ad.length === 2) ad[0][6] = 'bi'; else ad.forEach(e => { e[6] = null; });
      ad.forEach(e => out[k].ex.push(e));
      added.push({ k, ids: ad.map(e => e[0]) });
    }
    return { days: out, added, sets: S.coreSets(out, order, opts.perWeek) };
  };
  /* Técnicas sugeridas por dia (só para intermediário/avançado): 1 drop set no último isolador do músculo
     prioritário, 1 rest-pause em outro isolador e bi-set em pares de braço (bíceps + tríceps) e de core. */
  S.applyTechniques = (ex, level) => {
    const rows = ex.map(e => { const r = e.slice(); while (r.length < 7) r.push(null); return r; });
    if (level === 'iniciante') return rows;
    const iso = i => { const x = D.EX[rows[i][0]]; return x && !x.c && !x.bw && !x.iso && !S.isCore(rows[i][0]); };
    const has = t => rows.some(r => r[6] === t);
    const pair = (a, b) => { const A = D.EX[rows[a][0]], B = D.EX[rows[b][0]]; if (!A || !B || A.c || B.c) return false; const g = x => x.prim[0]; const arms = ['biceps', 'triceps']; return (arms.includes(g(A)) && arms.includes(g(B)) && g(A) !== g(B)) || (S.isCore(A.id) && S.isCore(B.id)); };
    for (let i = 0; i < rows.length - 1; i++) {
      if (rows[i][6] || rows[i + 1][6] === 'bi' || (i > 0 && rows[i - 1][6] === 'bi')) continue;
      if (pair(i, i + 1)) { rows[i][6] = 'bi'; i++; }
    }
    const pri = ['delt_side', 'lats', 'chest_up', 'quads', 'delt_rear', 'calves'];
    const cand = rows.map((r, i) => i).filter(i => iso(i) && !rows[i][6] && !(i > 0 && rows[i - 1][6] === 'bi'));
    const rank = i => { const p = pri.indexOf(D.EX[rows[i][0]].prim[0]); return p < 0 ? 99 : p; };
    const order = cand.slice().sort((a, b) => rank(a) - rank(b) || b - a);
    if (order.length && !has('d') && rank(order[0]) < 99) rows[order[0]][6] = 'd';
    const rest = order.filter(i => !rows[i][6] && rank(i) < 99 && D.EX[rows[i][0]].prim[0] !== D.EX[rows[order[0]][0]].prim[0]);
    if (rest.length && !has('rp')) rows[rest[0]][6] = 'rp';
    return rows;
  };
  /* Quedas sugeridas para o drop set (−25% e −45%, arredondadas ao incremento). */
  S.dropPlan = (kg, inc) => { kg = +kg || 0; const st = +inc > 0 ? +inc : 1; if (!kg) return [{ kg: '', reps: '' }, { kg: '', reps: '' }]; return [0.75, 0.55].map(f => ({ kg: Math.max(0, S.roundTo(kg * f, st)), reps: '' })); };

  /* ---------- Exames (Central Saúde) ---------- */
  S.labRef = (lab, sex) => lab[sex === 'F' ? 'refF' : 'refM'] || lab.ref || null;
  /* Classifica um resultado: ok (verde), att (amarelo), bad (vermelho).
     ref (opcional) = faixa impressa no laudo [mín, máx], que prevalece nos exames sem faixa de diretriz. */
  const validRef = r => (r && r.length === 2 && r.every(x => x !== '' && x != null && !isNaN(+x)) ? r.map(Number) : null);
  S.labEval = (labId, value, opts) => {
    opts = opts || {};
    const lab = D.LAB[labId];
    if (!lab || value === '' || value == null) return null;
    if (lab.kind === 'qual') { const o = lab.opts[value]; return o ? Object.assign({ basis: 'resultado', fx: null, food: null, dir: null }, o) : null; }
    const v = +String(value).replace(',', '.');
    if (isNaN(v)) return null;
    const sex = opts.sex === 'F' ? 'F' : 'M';
    const bands = lab[sex === 'F' ? 'bandsF' : 'bandsM'] || lab.bands;
    const lref = validRef(opts.ref);
    let out;
    if (bands) {
      let b = bands.find(x => v < x.max) || bands[bands.length - 1];
      if (lab.refHighFromLab && lref && v > lref[1] && b.s === 'ok') b = bands[bands.length - 1];
      out = { s: b.s, l: b.l, why: b.why, how: b.how, fx: b.fx || null, supp: b.supp || null, improve: !!b.improve, basis: 'diretriz', src: lab.src };
    } else {
      const ref = lref || S.labRef(lab, sex);
      if (!ref) return { s: 'ok', l: 'Registrado', why: '', how: '', basis: 'sem referência', dir: null, food: null };
      const [lo, hi] = ref, basis = lref ? 'laudo' : 'típica';
      if (v < lo) { const far = lo > 0 && v < lo * 0.75; out = { s: far ? 'bad' : 'att', l: far ? 'Bem abaixo da referência' : 'Abaixo da referência', why: lab.low.why, how: lab.low.how, fx: lab.fxLow || null, basis, ref }; }
      else if (v > hi) { const far = v > hi * 1.25; out = { s: far ? 'bad' : 'att', l: far ? 'Bem acima da referência' : 'Acima da referência', why: lab.high.why, how: lab.high.how, fx: lab.fxHigh || null, basis, ref }; }
      else out = { s: 'ok', l: 'Dentro da referência', why: 'Valor dentro da faixa de referência' + (lref ? ' do seu laudo.' : ' típica de adultos.'), how: 'Mantenha seus hábitos.', basis, ref };
    }
    if (lab.maxSev === 'att' && out.s === 'bad') { out.s = 'att'; out.l = out.l.replace('Bem ', '').replace(/^a/, 'A'); }
    const ok = S.labOkRange(labId, { sex, ref: lref });
    out.dir = ok ? (v < ok[0] ? 'low' : v > ok[1] ? 'high' : null) : null;
    out.food = (out.s !== 'ok' || out.improve) && lab.food ? lab.food[out.dir || (lab.better === 'up' ? 'low' : 'high')] || null : null;
    return out;
  };
  /* Texto da coluna "Normal" */
  S.labNorm = (labId, sex, ref) => {
    const lab = D.LAB[labId]; if (!lab) return '';
    const f = x => (Math.abs(x) >= 10000 ? x.toLocaleString('pt-BR') : String(x).replace('.', ','));
    const lref = validRef(ref);
    if (lab.kind === 'qual') { const k = Object.keys(lab.opts).find(x => lab.opts[x].s === 'ok'); return k ? lab.opts[k].l.replace(' (negativo)', '') : ''; }
    if (lref && !lab.bands && !lab.bandsM) return lref[0] === 0 ? 'Até ' + f(lref[1]) : f(lref[0]) + ' a ' + f(lref[1]);
    if (lab.bands || lab.bandsM) return (sex === 'F' ? lab.normF : lab.normM) || lab.norm || '';
    const r = S.labRef(lab, sex); return r ? (r[0] === 0 ? 'Até ' + f(r[1]) : f(r[0]) + ' a ' + f(r[1])) : '';
  };
  /* Resultado mais recente de cada exame, já classificado, e os ajustes de dieta que ele pede. */
  S.labSummary = (exams, sex) => {
    const latest = {};
    (exams || []).slice().sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)).forEach(ex => (ex.res || []).forEach(r => { if (D.LAB[r.id] && r.v !== '' && r.v != null) latest[r.id] = Object.assign({ d: ex.d, examId: ex.id }, r); }));
    const items = Object.keys(latest).map(id => { const r = latest[id]; const ev = S.labEval(id, r.v, { sex, ref: r.ref }); return Object.assign({ lab: D.LAB[id] }, r, { ev }); }).filter(x => x.ev);
    const rank = { bad: 0, att: 1, ok: 2 };
    items.sort((a, b) => rank[a.ev.s] - rank[b.ev.s] || D.LABS.indexOf(a.lab) - D.LABS.indexOf(b.lab));
    const fx = Array.from(new Set(items.filter(i => i.ev.fx && i.ev.s !== 'ok').map(i => i.ev.fx)));
    const count = { ok: 0, att: 0, bad: 0 }; items.forEach(i => { count[i.ev.s]++; });
    return { items, fx, count };
  };
  /* Evolução dos exames: distância até a faixa verde (0 = dentro) e comparação com o exame anterior. */
  S.labOkRange = (labId, opts) => {
    opts = opts || {}; const lab = D.LAB[labId]; if (!lab || lab.kind === 'qual') return null;
    const bands = lab[opts.sex === 'F' ? 'bandsF' : 'bandsM'] || lab.bands;
    if (bands) { let lo = null, hi = null, prev = -Infinity; bands.forEach(b => { if (b.s === 'ok') { if (lo === null) lo = prev; hi = b.max; } prev = b.max; }); return lo === null ? null : [lo, hi]; }
    const r = opts.ref && opts.ref.length === 2 && opts.ref.every(x => x !== '' && x != null) ? opts.ref.map(Number) : S.labRef(lab, opts.sex);
    return r ? [r[0], r[1]] : null;
  };
  S.labDist = (labId, v, opts) => { const r = S.labOkRange(labId, opts); v = +v; if (!r) return 0; if (v < r[0]) return (r[0] - v) / Math.max(Math.abs(r[0]), 1e-9); if (v > r[1]) return (v - r[1]) / Math.max(Math.abs(r[1]), 1e-9); return 0; };
  S.labHistory = (exams, labId) => (exams || []).flatMap(ex => (ex.res || []).filter(r => r.id === labId && r.v !== '' && r.v != null).map(r => ({ d: ex.d, v: +String(r.v).replace(',', '.'), ref: r.ref }))).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  S.labTrend = (labId, prev, cur, opts) => {
    opts = opts || {};
    const rank = { bad: 0, att: 1, ok: 2 };
    const ep = S.labEval(labId, prev.v, Object.assign({}, opts, { ref: prev.ref })), ec = S.labEval(labId, cur.v, Object.assign({}, opts, { ref: cur.ref }));
    if (!ep || !ec) return null;
    const pct = prev.v ? (cur.v - prev.v) / Math.abs(prev.v) * 100 : 0;
    let dir;
    if (rank[ec.s] !== rank[ep.s]) dir = rank[ec.s] > rank[ep.s] ? 'better' : 'worse';
    else {
      const dp = S.labDist(labId, prev.v, Object.assign({}, opts, { ref: prev.ref })), dc = S.labDist(labId, cur.v, Object.assign({}, opts, { ref: cur.ref }));
      const lab = D.LAB[labId];
      if (dp === 0 && dc === 0) dir = Math.abs(pct) < 3 || !lab.better ? 'stable' : (lab.better === 'up') === (pct > 0) ? 'better' : 'worse';
      else if (Math.abs(dc - dp) < 0.02) dir = 'stable';
      else dir = dc < dp ? 'better' : 'worse';
    }
    return { dir, pct: S.r1(pct), from: ep, to: ec };
  };
  /* Comparação de todos os exames que têm pelo menos 2 resultados. */
  S.labEvolution = (exams, sex) => {
    const ids = Array.from(new Set((exams || []).flatMap(e => (e.res || []).map(r => r.id)))).filter(id => D.LAB[id] && D.LAB[id].kind !== 'qual');
    return ids.map(id => { const h = S.labHistory(exams, id); if (h.length < 2) return null; const t = S.labTrend(id, h[h.length - 2], h[h.length - 1], { sex }); return t ? Object.assign({ id, lab: D.LAB[id], hist: h, prev: h[h.length - 2], cur: h[h.length - 1] }, t) : null; }).filter(Boolean);
  };
  S.healthDiet = fxIds => {
    const prefer = {}, extra = {}, used = [];
    (fxIds || []).forEach(id => { const f = D.HEALTH_FX[id]; if (!f) return; used.push(id); Object.assign(prefer, f.prefer || {}); Object.keys(f.extra || {}).forEach(m => { extra[m] = (extra[m] || []).concat(f.extra[m].filter(x => !(extra[m] || []).some(y => y[0] === x[0]))); }); });
    return { prefer, extra, used };
  };

  /* ---------- Análise de evolução: execução x prescrição ---------- */
  /* Para cada sessão, recalcula a prescrição que valia naquele dia (só com o histórico anterior)
     e mede quanto dela foi cumprido: carga (feita ÷ prescrita) × repetições (feitas ÷ meta). */
  S.compliance = (sessions, EX, opts) => {
    opts = opts || {};
    const hist = {}, out = {};
    sessions.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.start || 0) - (b.start || 0))).forEach(s => {
      const items = [];
      (s.ex || []).forEach(e => {
        const x = EX[e.id]; if (!x) return;
        const prior = hist[e.id] || [];
        const ws = S.working(e.sets);
        const plan = e.plan || { sets: ws.length || 3, reps: x.c ? '8-10' : '10-15', rir: 2 };
        const r = S.progress(x, prior, plan, { inc: (opts.incs || {})[e.id], base: (opts.base || {})[e.id] });
        if (r.act !== 'start' && ws.length) {
          const top = Math.max(...ws.map(z => +z.kg || 0));
          const n = Math.min(ws.length, r.targets.length);
          let done = 0, want = 0;
          for (let i = 0; i < n; i++) {
            done += S.e1rm(S.effLoad(x, ws[i].kg), +ws[i].reps, 0);
            want += S.e1rm(S.effLoad(x, r.kg == null ? ws[i].kg : r.kg), r.targets[i], 0);
          }
          const ratio = want > 0 ? Math.min(1, done / want) : 1;
          items.push({ id: e.id, act: r.act, expKg: r.kg, kg: top, targets: r.targets.slice(0, n), reps: ws.slice(0, n).map(z => +z.reps), ratio, met: ratio >= 0.98 });
        }
        hist[e.id] = prior.concat([{ date: s.date, sets: e.sets }]);
      });
      out[s.id] = { items, ratio: items.length ? mean(items.map(i => i.ratio)) : null };
    });
    return out;
  };
  /* Semanas (segunda a domingo), da mais antiga para a atual. % do esperado =
     40% frequência (treinos feitos ÷ planejados) + 30% volume (séries válidas ÷ planejadas) + 30% progressão (cumprimento da prescrição). */
  S.monthStart = s => s.slice(0, 8) + '01';
  S.addMonths = (s, n) => { const d = S.parse(S.monthStart(s)); d.setMonth(d.getMonth() + n); return S.iso(d); };
  S.weekly = o => S.periods(Object.assign({ unit: 'week', n: o.weeks }, o));
  S.periods = o => {
    const comp = S.compliance(o.sessions, o.EX, o);
    const res = [];
    const month = o.unit === 'month';
    const cur = month ? S.monthStart(o.today) : S.weekStart(o.today);
    for (let w = o.n - 1; w >= 0; w--) {
      const ws = month ? S.addMonths(cur, -w) : S.addDays(cur, -7 * w);
      const we = month ? S.addDays(S.addMonths(ws, 1), -1) : S.addDays(ws, 6), end = we < o.today ? we : o.today;
      const ss = o.sessions.filter(x => x.date >= ws && x.date <= we);
      const begin = o.startDate && o.startDate > ws ? o.startDate : ws;
      let planned = 0;
      for (let d = begin; d <= end; d = S.addDays(d, 1)) if (o.isTrainDay(d) && !(d === o.today && !ss.some(x => x.date === d))) planned++;
      if (o.startDate && we < o.startDate && !ss.length) { res.push({ ws, we, before: true, partial: false, planned: 0, done: 0, setsDone: 0, plannedSets: 0, freq: null, vol: null, prog: null, score: null, volumeKg: 0, prs: 0, met: 0, judged: 0, cardioMin: 0, cardioKcal: 0, cardioN: 0 }); continue; }
      const done = ss.length;
      const setsDone = ss.reduce((a, x) => a + S.sessionSets(x), 0);
      const plannedSets = ss.reduce((a, x) => a + (x.ex || []).reduce((b, e) => b + ((e.plan && +e.plan.sets) || S.working(e.sets).length), 0), 0) + Math.max(0, planned - done) * (o.setsPerSession || 0);
      const freq = planned ? Math.min(1, done / planned) : (done ? 1 : null);
      const vol = plannedSets ? Math.min(1, setsDone / plannedSets) : null;
      const pr = ss.map(x => comp[x.id] && comp[x.id].ratio).filter(v => v != null);
      const prog = pr.length ? mean(pr) : null;
      const parts = [[freq, 0.4], [vol, 0.3], [prog, 0.3]].filter(p => p[0] != null);
      const wsum = parts.reduce((a, p) => a + p[1], 0);
      const score = wsum ? parts.reduce((a, p) => a + p[0] * p[1], 0) / wsum : null;
      const items = ss.flatMap(x => (comp[x.id] || { items: [] }).items);
      res.push({
        ws, we, partial: we > o.today, planned, done, setsDone, plannedSets,
        freq, vol, prog, score, volumeKg: ss.reduce((a, x) => a + S.sessionVolume(x), 0),
        prs: ss.reduce((a, x) => a + (x.prs || []).length, 0), met: items.filter(i => i.met).length, judged: items.length,
        cardioMin: (o.cardio || []).filter(c => c.d >= ws && c.d <= we).reduce((a, c) => a + (+c.min || 0), 0),
        cardioKcal: (o.cardio || []).filter(c => c.d >= ws && c.d <= we).reduce((a, c) => a + (+c.kcal || 0), 0),
        cardioN: (o.cardio || []).filter(c => c.d >= ws && c.d <= we).length
      });
    }
    return { weeks: res, periods: res, comp };
  };
  /* Treino a treino: cada sessão x prescrição e x a vez anterior do mesmo exercício. */
  S.bySession = (sessions, EX, comp) => {
    const sorted = sessions.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.start || 0) - (b.start || 0)));
    const lastBest = {};
    return sorted.map(s => {
      const planned = (s.ex || []).reduce((b, e) => b + ((e.plan && +e.plan.sets) || S.working(e.sets).length), 0);
      const sets = S.sessionSets(s);
      const vol = planned ? Math.min(1, sets / planned) : null;
      const prog = comp[s.id] ? comp[s.id].ratio : null;
      const parts = [[vol, 0.5], [prog, 0.5]].filter(p => p[0] != null), ws = parts.reduce((a, p) => a + p[1], 0);
      const ex = (s.ex || []).map(e => {
        const x = EX[e.id]; if (!x) return null;
        const b = S.bestOf(e.sets, x), prev = lastBest[e.id];
        if (b > 0) lastBest[e.id] = b;
        return { id: e.id, best: b, prev: prev || null, pct: prev ? (b - prev) / prev * 100 : null };
      }).filter(Boolean);
      return { s, sets, planned, vol, prog, score: ws ? parts.reduce((a, p) => a + p[0] * p[1], 0) / ws : null, volumeKg: S.sessionVolume(s), ex, up: ex.filter(e => e.pct != null && e.pct >= 1).length, down: ex.filter(e => e.pct != null && e.pct <= -1).length };
    });
  };
  /* Tendência por exercício no período: melhor marca do início x do fim (1RM estimado, ou reps no peso corporal). */
  S.exerciseTrends = (sessions, EX, from, to) => {
    const by = {};
    sessions.filter(s => s.date >= from && s.date <= to).sort((a, b) => (a.date < b.date ? -1 : 1)).forEach(s => (s.ex || []).forEach(e => {
      const x = EX[e.id]; if (!x) return;
      const b = S.bestOf(e.sets, x); if (!(b > 0)) return;
      const w = S.working(e.sets);
      (by[e.id] = by[e.id] || []).push({ d: s.date, b, kg: Math.max(...w.map(z => +z.kg || 0)), reps: Math.max(...w.map(z => +z.reps || 0)) });
    }));
    return Object.keys(by).filter(id => by[id].length >= 2).map(id => {
      const a = by[id], first = a[0], last = a[a.length - 1];
      const half = Math.max(1, Math.floor(a.length / 2));
      const early = mean(a.slice(0, half).map(x => x.b)), late = mean(a.slice(-half).map(x => x.b));
      const pct = (late - early) / early * 100;
      return { id, n: a.length, first, last, pct, status: pct >= 2 ? 'up' : pct <= -2 ? 'down' : 'flat', bw: !!EX[id].bw };
    }).sort((a, b) => b.pct - a.pct);
  };

  /* ---------- Recuperação / prontidão ---------- */
  S.sleepHours = (bed, wake) => {
    if (!bed || !wake) return null;
    const [bh, bm] = bed.split(':').map(Number), [wh, wm] = wake.split(':').map(Number);
    let m = (wh * 60 + wm) - (bh * 60 + bm);
    if (m <= 0) m += 1440;
    return S.r1(m / 60);
  };
  S.readiness = r => {
    if (!r) return { score: null, parts: [], advice: 'Registre seu sono e como se sente para calcular a prontidão.' };
    const parts = [];
    const h = r.sleepH != null ? +r.sleepH : S.sleepHours(r.bed, r.wake);
    if (h != null) parts.push({ n: 'Duração do sono', v: h >= 8 ? 100 : S.clamp((h - 4) / 4 * 100, 0, 100), w: 35, note: h + ' h' });
    if (r.q) parts.push({ n: 'Qualidade do sono', v: (r.q - 1) / 4 * 100, w: 20, note: r.q + '/5' });
    if (r.sore) parts.push({ n: 'Dor muscular', v: (5 - r.sore) / 4 * 100, w: 15, note: r.sore + '/5 (5 = muita dor)' });
    if (r.stress) parts.push({ n: 'Estresse', v: (5 - r.stress) / 4 * 100, w: 15, note: r.stress + '/5' });
    if (r.energy) parts.push({ n: 'Disposição', v: (r.energy - 1) / 4 * 100, w: 15, note: r.energy + '/5' });
    if (!parts.length) return { score: null, parts, advice: 'Registre seu sono e como se sente para calcular a prontidão.' };
    const ws = parts.reduce((s, p) => s + p.w, 0);
    const score = Math.round(parts.reduce((s, p) => s + p.v * p.w, 0) / ws);
    let advice;
    if (score >= 75) advice = 'Boa prontidão: treine normalmente e busque a progressão sugerida.';
    else if (score >= 50) advice = 'Prontidão moderada: faça o treino, mas mantenha RIR 2 (sem falha) e priorize técnica.';
    else advice = 'Prontidão baixa: reduza 1 série por exercício e evite falha, ou troque por cardio leve/mobilidade. Priorize sono hoje.';
    return { score, parts, advice, hours: h };
  };

  /* ---------- Índice de performance diário ---------- */
  S.perfIndex = x => {
    const parts = [];
    let kc = 0;
    if (x.kcalT > 0 && x.kcal > 0) { const off = Math.abs(x.kcal - x.kcalT) / x.kcalT; kc = off <= 0.1 ? 15 : Math.max(0, 15 * (1 - (off - 0.1) / 0.3)); }
    const pr = x.pT > 0 ? Math.min(1, (x.p || 0) / x.pT) * 15 : 0;
    parts.push({ n: 'Alimentação', v: kc + pr, max: 30, note: `Calorias dentro de ±10% da meta (15) + proteína atingida (15)` });
    parts.push({ n: 'Hidratação', v: x.waterT > 0 ? Math.min(1, (x.water || 0) / x.waterT) * 20 : 0, max: 20, note: '% da meta de água' });
    let tr, tn;
    if (x.trainDay) { tr = (x.trainDone || 0) * 25; tn = x.trainDone >= 1 ? 'Treino concluído' : (x.trainDone > 0 ? 'Treino em andamento' : 'Treino planejado pendente'); }
    else { tr = 25; tn = 'Descanso planejado (não penaliza)'; }
    parts.push({ n: 'Treino', v: tr, max: 25, note: tn });
    let sl = 0;
    if (x.sleepH != null) sl = (x.sleepH >= 7 ? 1 : S.clamp((x.sleepH - 4) / 3, 0, 1)) * 9 + (x.sleepQ ? (x.sleepQ - 1) / 4 * 6 : 3);
    parts.push({ n: 'Sono', v: sl, max: 15, note: x.sleepH != null ? `${x.sleepH} h${x.sleepQ ? ', qualidade ' + x.sleepQ + '/5' : ''}` : 'Sem registro de sono' });
    parts.push({ n: 'Consistência', v: (x.consistency || 0) * 10, max: 10, note: 'Dias com registros nos últimos 7' });
    parts.forEach(p => { p.v = Math.round(p.v * 10) / 10; });
    return { score: Math.round(parts.reduce((s, p) => s + p.v, 0)), parts };
  };

  /* ---------- Corpo ---------- */
  S.movingAvg = (pts, win) => {
    win = win || 7;
    const s = pts.slice().sort((a, b) => (a.d < b.d ? -1 : 1));
    return s.map(p => { const w = s.filter(q => q.d <= p.d && S.diffDays(p.d, q.d) < win); return { d: p.d, v: mean(w.map(q => q.v)) }; });
  };
  S.navyBF = (sex, h, waist, neck, hip) => {
    if (!h || !waist || !neck) return null;
    let bf;
    if (sex === 'f') { if (!hip) return null; bf = 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.22100 * Math.log10(h)) - 450; }
    else { if (waist - neck <= 0) return null; bf = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(h)) - 450; }
    return S.r1(S.clamp(bf, 2, 60));
  };

  /* ---------- Check-in semanal ---------- */
  S.weekAvg = (weights, end) => {
    const w = weights.filter(x => x.d <= end && S.diffDays(end, x.d) < 7).map(x => +x.kg);
    return w.length ? mean(w) : null;
  };
  S.analyzeWeek = (o) => {
    const g = D.GOALS[o.goal] || D.GOALS.definicao;
    const today = o.today;
    const a0 = S.weekAvg(o.weights, today), a1 = S.weekAvg(o.weights, S.addDays(today, -7)), a2 = S.weekAvg(o.weights, S.addDays(today, -14));
    const items = [];
    const ci = o.checkin || {};
    let pct = null, pctPrev = null, status = 'sem-dados';
    const lossGoal = g.rate[1] <= 0.1;
    if (a0 && a1) {
      pct = (a0 - a1) / a1 * 100;
      if (a2) pctPrev = (a1 - a2) / a2 * 100;
      const out = v => (v < g.rate[0] ? -1 : v > g.rate[1] ? 1 : 0);
      const o0 = out(pct), o1 = pctPrev == null ? null : out(pctPrev);
      status = o0 === 0 ? 'no-ritmo' : o0 < 0 ? 'abaixo' : 'acima';
      const adh = ci.adherence != null ? +ci.adherence : null;
      const rateTxt = `${g.rate[0] > 0 ? '+' : ''}${g.rate[0]}% a ${g.rate[1] > 0 ? '+' : ''}${g.rate[1]}% do peso por semana`;
      if (o0 === 0) items.push({ id: 'ok', t: 'Manter o plano', why: `A média de peso variou ${pct.toFixed(2)}% na semana, dentro da faixa esperada para ${g.n} (${rateTxt}). Não há motivo para mudar.` });
      else if (adh !== null && adh < 80) items.push({ id: 'adh', t: 'Melhorar a adesão antes de mudar a dieta', why: `O ritmo saiu da faixa (${pct.toFixed(2)}%/sem), mas a adesão alimentar foi de ${adh}%. Ajustar calorias agora seria tratar o sintoma errado: foque em seguir o plano por mais uma semana.` });
      else if (o1 !== o0) items.push({ id: 'wait', t: 'Observar mais uma semana', why: `O ritmo desta semana (${pct.toFixed(2)}%) saiu da faixa (${rateTxt}), mas uma semana isolada pode ser retenção de líquido, sal ou intestino. Se repetir na próxima, o app sugere ajuste.` });
      else {
        const delta = o0 < 0 ? 150 : -150;
        const why = o0 < 0
          ? (lossGoal ? `Duas semanas perdendo mais rápido que o ideal (${pct.toFixed(2)}% e ${pctPrev.toFixed(2)}%). Perda rápida aumenta o risco de perder massa magra.` : `Duas semanas ganhando menos que o esperado (${pct.toFixed(2)}% e ${pctPrev.toFixed(2)}%).`)
          : (lossGoal ? `Duas semanas acima da faixa de perda (${pct.toFixed(2)}% e ${pctPrev.toFixed(2)}%) com boa adesão.` : `Duas semanas ganhando mais rápido que o ideal (${pct.toFixed(2)}% e ${pctPrev.toFixed(2)}%), o que tende a acumular mais gordura.`);
        items.push({ id: 'kcal', t: `Ajustar ${delta > 0 ? '+' : ''}${delta} kcal/dia`, why: why + ' Ajuste gradual sugerido; aplicado apenas com sua aprovação.', action: { kind: 'kcal', delta } });
      }
    } else items.push({ id: 'data', t: 'Registre o peso por mais dias', why: 'Para analisar tendências, o app precisa de pelo menos 2 semanas de pesagens (idealmente 3–7 por semana, em jejum, após ir ao banheiro).' });
    if (ci.hunger >= 4 && lossGoal) items.push({ id: 'hunger', t: 'Controlar a fome', why: 'Fome alta: priorize alimentos volumosos (vegetais, frutas, feijão), mantenha proteína em todas as refeições e distribua os carboidratos perto do treino.' });
    if (ci.energy && ci.energy <= 2) items.push({ id: 'energy', t: 'Energia baixa', why: 'Coloque mais carboidrato no pré e pós-treino e revise o sono. Se persistir junto com queda de desempenho, considere reduzir o déficit.' });
    if (ci.sleep && ci.sleep <= 2) items.push({ id: 'sleep', t: 'Priorizar o sono', why: 'Sono ruim prejudica recuperação, fome e desempenho. Meta: 7–9 h, horário regular, menos telas e cafeína à noite.' });
    if (ci.gym && ci.gym <= 2 && lossGoal) items.push({ id: 'perf', t: 'Desempenho caindo no déficit', why: 'Considere +100 a 150 kcal nos dias de treino ou uma semana de recuperação (−40% do volume).' });
    if (ci.pain >= 4) items.push({ id: 'pain', t: 'Dores musculares altas', why: 'Sugere fadiga acumulada: avalie uma semana de recuperação (menos séries, RIR 3–4). Dor articular persistente deve ser avaliada por um profissional.' });
    if (ci.workouts != null && ci.workouts < 80) items.push({ id: 'freq', t: 'Treinos abaixo do planejado', why: 'Se a rotina não comporta todos os dias, ajuste a divisão para menos dias (ex.: Upper/Lower 4x) em Treino → Programa.' });
    return { a0, a1, a2, pct, pctPrev, status, items, rate: g.rate };
  };

  /* ---------- Cardio ---------- */
  S.cardioKcal = (type, min, kg, intensity) => {
    const c = D.CARDIO[type] || D.CARDIO.caminhada;
    const m = { leve: 0.8, moderada: 1, intensa: 1.25 }[intensity || 'moderada'] || 1;
    return Math.round(c.met * m * kg * (min / 60));
  };
  /* Estimativa de gasto do cardio, do método mais preciso para o menos preciso:
     1) frequência cardíaca média (equação de Keytel et al., 2005), 2) velocidade (equações ACSM para caminhada/corrida),
     3) METs (Compendium). A calibração pessoal (relógio ÷ estimativa) é aplicada aos métodos 2 e 3. */
  S.cardioEstimate = o => {
    const kg = +o.kg || 75, min = +o.min || 0, h = min / 60;
    if (!(min > 0)) return { kcal: 0, method: 'met' };
    let kcal = null, method = null;
    const hr = +o.hr, age = +o.age;
    if (hr >= 80 && hr <= 220 && age > 0) {
      const perMin = o.sex === 'f' ? (-20.4022 + 0.4472 * hr - 0.1263 * kg + 0.074 * age) / 4.184 : (-55.0969 + 0.6309 * hr + 0.1988 * kg + 0.2017 * age) / 4.184;
      if (perMin > 0) { kcal = perMin * min; method = 'fc'; }
    }
    if (kcal == null && +o.km > 0 && ['corrida', 'caminhada', 'esteira'].includes(o.type)) {
      const v = +o.km / h, mpm = v * 1000 / 60, run = o.type === 'corrida' || v >= 8;
      const grade = (+o.incl || 0) / 100;
      const vo2 = run ? 0.2 * mpm + 0.9 * mpm * grade + 3.5 : 0.1 * mpm + 1.8 * mpm * grade + 3.5;
      kcal = vo2 / 3.5 * kg * h; method = 'velocidade';
    }
    if (kcal == null) { const c = D.CARDIO[o.type] || { met: 5 }; const m = { leve: 0.8, moderada: 1, intensa: 1.25 }[o.int || 'moderada'] || 1; kcal = c.met * m * kg * h; method = 'met'; }
    if (o.calib && method !== 'fc') kcal *= o.calib;
    return { kcal: Math.round(kcal), method, calibrated: !!(o.calib && method !== 'fc') };
  };
  S.CARDIO_METHOD = { informado: 'relógio/aparelho', fc: 'estimado pela FC', velocidade: 'estimado pela velocidade', met: 'estimado (MET)' };
  /* Calibração pessoal: mediana de (kcal do relógio ÷ estimativa do app), com 3+ sessões; limitada a 0,6–1,6. */
  S.cardioCalib = list => {
    const r = (list || []).filter(x => x.kcalSrc === 'informado' && +x.kcalEst > 0 && +x.kcal > 0).map(x => x.kcal / x.kcalEst).sort((a, b) => a - b);
    if (r.length < 3) return null;
    const m = r.length % 2 ? r[(r.length - 1) / 2] : (r[r.length / 2 - 1] + r[r.length / 2]) / 2;
    return { factor: S.clamp(m, 0.6, 1.6), n: r.length };
  };
  S.cardioStats = (list, from, to) => {
    const l = (list || []).filter(c => c.d >= from && c.d <= to);
    const out = { n: l.length, min: 0, kcal: 0, kcalInf: 0, kcalEst: 0, km: 0, by: {} };
    l.forEach(c => {
      const k = +c.kcal || 0;
      out.min += +c.min || 0; out.kcal += k; out.km += +c.km || 0;
      if (c.kcalSrc === 'informado') out.kcalInf += k; else out.kcalEst += k;
      const b = out.by[c.type] = out.by[c.type] || { n: 0, min: 0, kcal: 0, km: 0 };
      b.n++; b.min += +c.min || 0; b.kcal += k; b.km += +c.km || 0;
    });
    return out;
  };
  S.cardioPlan = (goal, readiness, restr, focus) => {
    const knee = (restr || []).includes('joelho');
    const slim = (focus || []).includes('emagrecer');
    const low = knee ? 'bicicleta ou elíptico' : 'caminhada inclinada, bicicleta ou elíptico';
    const deficit = ['cutting', 'definicao', 'recomp'].includes(goal);
    const out = [];
    if (deficit) {
      out.push(`${slim ? '3–4' : '2–3'} sessões de 30–40 min de cardio leve (${low}), de preferência após o treino de superiores ou nos dias de descanso.`);
      if (readiness == null || readiness >= 70) out.push(`1 sessão opcional de HIIT de 15–20 min (${knee ? 'bicicleta' : 'bicicleta ou corrida'}), longe dos treinos de pernas.`);
      out.push('Meta diária de 8.000–10.000 passos: ajuda o gasto calórico sem atrapalhar a recuperação.');
    } else {
      out.push(`2 sessões de 20–30 min de cardio leve (${low}) para saúde cardiovascular, sem comprometer o superávit.`);
      out.push('Mantenha 7.000+ passos por dia.');
    }
    if (readiness != null && readiness < 50) out.unshift('Hoje sua prontidão está baixa: prefira apenas caminhada leve de 20–30 min.');
    out.push('Evite cardio intenso nas 24 h antes do treino de pernas. As calorias exibidas são estimativas (METs), não valores exatos.');
    return out;
  };

  /* ---------- Gamificação ---------- */
  S.level = xp => { const L = Math.floor(Math.sqrt(xp / 120)) + 1; return { level: L, cur: 120 * (L - 1) * (L - 1), next: 120 * L * L }; };
  S.ACH = [
    ['first_workout', 'Primeiro treino', 'Conclua o primeiro treino', x => x.workouts >= 1],
    ['first_week', 'Primeira semana concluída', 'Complete todos os treinos planejados de uma semana', x => x.fullWeeks >= 1],
    ['water_goal', 'Hidratado', 'Atinja a meta de água em um dia', x => x.waterDays >= 1],
    ['water_7', 'Hidratação em dia', 'Meta de água em 7 dias seguidos', x => x.waterStreakMax >= 7],
    ['protein_7', 'Proteína em dia', 'Meta de proteína em 7 dias', x => x.protDays >= 7],
    ['pr_first', 'Novo recorde', 'Bata um recorde pessoal', x => x.prs >= 1],
    ['pr_10', 'Máquina de recordes', '10 recordes pessoais', x => x.prs >= 10],
    ['consistency_4', 'Consistência', '4 semanas completas de treino', x => x.fullWeeks >= 4],
    ['checkin_1', 'Check-in semanal', 'Faça o primeiro check-in', x => x.checkins >= 1],
    ['checkin_4', 'Mês monitorado', '4 check-ins semanais', x => x.checkins >= 4],
    ['cardio_5', 'Resistência em evolução', '5 sessões de cardio', x => x.cardio >= 5],
    ['sleep_7', 'Sono de atleta', '7 noites com 7 h ou mais', x => x.goodSleep >= 7],
    ['workouts_25', '25 treinos', 'Conclua 25 treinos', x => x.workouts >= 25],
    ['level_5', 'Nível 5', 'Alcance o nível 5', x => x.level >= 5]
  ];
  S.gamify = st => {
    const xp = st.workouts * 50 + st.waterDays * 15 + st.protDays * 15 + st.checkins * 30 + st.prs * 20 + st.cardio * 15 + st.sleepDays * 5 + st.logDays * 5;
    const lv = S.level(xp);
    const x = Object.assign({}, st, { level: lv.level });
    return { xp, lv, ach: S.ACH.map(a => ({ id: a[0], n: a[1], d: a[2], got: !!a[3](x) })) };
  };

  root.PVE = S;
  if (typeof module !== 'undefined') module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
