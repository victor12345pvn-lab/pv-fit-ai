/* PV FIT AI — núcleo do app: estado, dados derivados, Início, Nutrição, Evolução, Perfil e Onboarding. */
{
  const D = PVD, S = PVE, PV = window.PV, St = PV.store;
  const { esc, fmt, ic } = PV;
  const lsGet = k => { try { return localStorage.getItem('pvfit-ui-' + k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem('pvfit-ui-' + k, v); } catch (e) { /* ignore */ } };
  const ui = PV.ui = { tab: lsGet('tab') || 'home', sub: { nutri: 'plano', treino: 'hoje', evol: 'peso' }, page: null, stack: [], range: 30, subMode: 'auto', pantryOnly: false, rep: 'semanal', ob: 0, measKey: 'waist', exHist: null, chatBusy: false };
  const V = PV.V = {}, P = PV.P = {}, A = PV.A = {}, C = PV.C = {};
  PV.form = {};
  const today = PV.today = () => S.iso(new Date());
  /* Dia em edição: permite registrar refeições, água, sono e suplementos de dias anteriores (o resto do app recalcula sozinho). */
  PV.vday = () => { const u = PV.ui; return u && u.vday && u.vday < today() && ((u.tab === 'nutri' && !u.page) || ['agua', 'sono', 'supl'].includes(u.page)) ? u.vday : today(); };
  PV.dayBar = () => {
    const d = PV.vday(), t = today(), dd = S.diffDays(t, d);
    const lbl = dd === 0 ? 'Hoje' : dd === 1 ? 'Ontem' : PV.WD[S.parse(d).getDay()] + ', ' + PV.dShort(d);
    return `<div class="daybar ${dd ? 'past' : ''}"><button class="ib s" data-a="vdayShift" data-v="-1" aria-label="Dia anterior">${PV.ic('left', 16)}</button><label class="f1 c"><b class="sm">${PV.esc(lbl)}</b><input type="date" max="${t}" value="${d}" data-c="vday" aria-label="Escolher dia"></label><button class="ib s" data-a="vdayShift" data-v="1" aria-label="Próximo dia" ${dd ? '' : 'disabled'}>${PV.ic('right', 16)}</button></div>${dd ? `<div class="banner mb" style="border-color:var(--warn)">${PV.ic('cal')}<div class="f1 sm">Você está registrando em <b>${PV.esc(PV.dLong(d))}</b>. Tudo que lançar aqui vai para esse dia e as metas, o índice e as análises são recalculados. <a class="link" data-a="vdayToday">Voltar para hoje</a></div></div>` : ''}`;
  };
  const core = PV.core = () => St.core();
  const prof = PV.prof = () => core().profile;

  /* ---------- Dados derivados ---------- */
  PV.F = () => S.foodsMap(core().customFoods, core().supps, core().prices);
  PV.goalInfo = () => { const p = prof(); return p.goalMode === 'auto' ? S.autoGoal(p) : { goal: p.goal, why: 'Objetivo escolhido manualmente por você.' }; };
  PV.targets = () => S.targets(prof());
  PV.isTrainDay = date => (prof().trainDays || []).includes(S.weekday(date));
  PV.mealsCfg = () => {
    const saved = core().settings.meals;
    const base = D.MEALS.map(m => { const s = saved && saved.find(x => x.id === m.id); return Object.assign({}, m, { on: s ? s.on : !m.off, t: s && s.t ? s.t : m.t }); });
    const tt = prof().trainTime;
    if (tt && !(saved && saved.find(x => x.id === 'pre' && x.tFixed))) {
      const [h, mi] = tt.split(':').map(Number); const mins = h * 60 + mi;
      const f = x => String(Math.floor(((x % 1440) + 1440) % 1440 / 60)).padStart(2, '0') + ':' + String(((x % 60) + 60) % 60).padStart(2, '0');
      const pre = base.find(m => m.id === 'pre'), pos = base.find(m => m.id === 'pos');
      if (pre && !(saved && saved.find(x => x.id === 'pre' && x.t))) pre.t = f(mins - 75);
      if (pos && !(saved && saved.find(x => x.id === 'pos' && x.t))) pos.t = f(mins + (+prof().sessionMin || 75) + 20);
    }
    return base.sort((a, b) => (a.t < b.t ? -1 : 1));
  };
  PV.plan = (date, opt) => {
    const d = St.day(date), all = d.variantAll != null ? d.variantAll : (core().settings.variant || 0);
    const variant = {};
    PV.mealsCfg().forEach(m => { variant[m.id] = d.variant && d.variant[m.id] != null ? d.variant[m.id] : all; });
    const hd = PV.healthDiet(), mealsCfg = PV.mealsCfg();
    const cfg = { meals: mealsCfg, variant, overrides: d.overrides || {}, exclude: core().exclude, supps: core().supps, prefer: hd.prefer, extra: hd.extra };
    if (core().settings.rebalance !== false && opt !== 'base') {
      const log = d.log || [], ids = mealsCfg.filter(m => m.on !== false).map(m => m.id);
      const eatenIds = ids.filter(id => (d.done || {})[id] || log.some(x => x.meal === id));
      if (eatenIds.length || log.length) {
        cfg.eatenIds = eatenIds.length ? eatenIds : [];
        cfg.consumed = PV.consumed(date);
        cfg.eatenItems = {}; eatenIds.forEach(id => { cfg.eatenItems[id] = log.filter(x => x.meal === id).map(x => (x.m ? { name: x.name, m: x.m, logId: x.id } : { f: x.f, g: x.g, logId: x.id, sup: String(x.f || '').startsWith('sup:') })); });
        if (!eatenIds.length) { cfg.eatenIds = ['__none__']; }
      }
    }
    return S.buildDay(PV.targets(), cfg, PV.F());
  };
  PV.exams = () => St.doc('body').exams || [];
  PV.sexCode = () => (prof().sex === 'f' || prof().sex === 'F' || prof().sex === 'feminino' ? 'F' : 'M');
  PV.health = () => S.labSummary(PV.exams(), PV.sexCode());
  PV.healthDiet = () => (core().settings.healthDiet === false ? { prefer: {}, extra: {}, used: [] } : S.healthDiet(PV.health().fx));
  PV.logItems = date => (St.day(date).log || []);
  PV.itemMac = it => it.m ? it.m : S.mac(PV.F()[it.f], it.g);
  PV.consumed = date => PV.logItems(date).reduce((a, it) => S.add(a, PV.itemMac(it)), S.zero());
  PV.water = date => (St.day(date).water || []).reduce((s, w) => s + (+w.ml || 0), 0);
  PV.waterGoal = date => S.water(prof(), { training: PV.isTrainDay(date) });
  PV.weights = () => (St.bodyList('weights') || []).slice().sort((a, b) => (a.d < b.d ? -1 : 1));
  PV.curWeight = () => { const w = PV.weights(); return w.length ? +w[w.length - 1].kg : +prof().weight; };
  PV.sessionsOn = date => St.sessions().filter(s => s.date === date);
  PV.program = () => {
    let pr = core().program;
    if (!pr || !pr.days) { pr = PV.buildProgram(PV.recSplit(PV.focus(), (prof().trainDays || []).length)); St.mut('core', c => { c.program = pr; }); }
    else if (pr.focusKey === undefined) { const fk = PV.focusKey(); St.mut('core', c => { c.program.focusKey = fk; }); pr = core().program; }
    return pr;
  };
  /* Séries semanais mínimas de abdômen: alto só para quem tem foco em abdômen/Shape em V (ou emagrecimento);
     outros focos ficam com a dose de manutenção do core, e o volume vai para o grupo escolhido. */
  PV.absMin = fo => {
    fo = fo || PV.focus(); const cut = ['cutting', 'definicao', 'recomp'].includes(PV.goalInfo().goal);
    if (fo.some(k => ['abdomen', 'shapev'].includes(k))) return cut ? 18 : 14;
    if (fo.some(k => ['emagrecer', 'saude'].includes(k))) return 12;
    return fo.length ? 8 : 10;
  };
  /* Programa = divisão adaptada ao equipamento/restrições + bloco de abdômen (bi-set) nos dias sem core
     + técnicas avançadas sugeridas para intermediário/avançado. */
  /* ---------- FOCO (objetivo estético) ----------
     Opcional: a pessoa escolhe até 3 focos (D.FOCUS) ou só escreve o que quer; o app entende o texto.
     Sem foco = corpo equilibrado. O foco decide a divisão recomendada, o volume extra e a página "Meu foco". */
  PV.FOCUS_WORDS = [['shapev', /shape|\bv\b|formato de v|em v/i], ['pernas', /perna|coxa|quadr[ií]ceps|panturrilha/i], ['gluteos', /gl[uú]te|bumbum|posterior/i], ['bracos', /bra[cç]o|b[ií]ceps|tr[ií]ceps|antebra/i], ['peitoral', /peit/i], ['costas', /costa|dorsa/i], ['ombros', /ombro|deltoide/i], ['abdomen', /abd[oô]m|barriga|tanquinho|cintura/i], ['forca', /for[cç]a|powerlift/i], ['emagrecer', /emagre|perder peso|secar|perder gordura/i], ['saude', /sa[uú]de|postura|dor nas costas/i]];
  PV.focusOf = p => {
    p = p || {};
    if (Array.isArray(p.focus) && p.focus.length) return p.focus.filter(k => D.FOCUS[k]);
    const t = String(p.aesthetic || '');
    if (!t.trim()) return [];
    if (PV.FOCUS_WORDS[0][1].test(t)) return ['shapev'];
    return PV.FOCUS_WORDS.map(([k, re]) => { const m = t.match(re); return m ? [k, m.index] : null; }).filter(Boolean).sort((a, b) => a[1] - b[1]).slice(0, 3).map(x => x[0]);
  };
  PV.focus = () => PV.focusOf(prof());
  PV.focusKey = fo => (fo || PV.focus()).slice().sort().join(',');
  PV.BALANCED = ['lats', 'chest', 'delt_side', 'quads', 'hams', 'glutes', 'abs'];
  PV.prio = fo => { fo = fo || PV.focus(); const s = []; fo.forEach(k => (D.FOCUS[k] ? D.FOCUS[k].prio : []).forEach(m => { if (!s.includes(m)) s.push(m); })); return s.length ? s : PV.BALANCED; };
  PV.focusName = fo => { fo = fo || PV.focus(); return fo.length ? fo.map(k => D.FOCUS[k].n).join(' + ') : 'Corpo equilibrado'; };
  PV.focusTile = () => { const fo = PV.focus(); return fo.length === 1 ? D.FOCUS[fo[0]].n : fo.length ? 'Meu foco' : 'Equilíbrio'; };
  PV.focusIcon = () => { const fo = PV.focus(); return fo[0] === 'shapev' ? 'vshape' : fo.length ? (D.FOCUS[fo[0]].i || 'target') : 'target'; };
  /* divisão recomendada pelo foco e pelos dias disponíveis */
  PV.recSplit = (fo, nDays) => {
    fo = fo || []; nDays = nDays || 5;
    const legs = fo.some(k => ['pernas', 'gluteos'].includes(k));
    if (nDays <= 3) return 'fullbody';
    if (nDays === 4) return 'ul';
    if (nDays >= 6) return legs ? 'pernas' : 'ppl';
    if (legs) return 'pernas';
    const f = fo.find(k => D.FOCUS[k] && D.FOCUS[k].split) ;
    const sp = f ? D.FOCUS[f].split : 'hibrido';
    return ['ul', 'fullbody'].includes(sp) ? 'hibrido' : sp;
  };
  PV.buildProgram = (split, fo) => {
    const sp = D.SPLITS[split] || D.SPLITS.hibrido, p = prof();
    fo = fo || PV.focus();
    const perWeek = (p.trainDays || []).length || sp.days.length;
    let days = {};
    sp.days.forEach(k => { const a = S.adaptDay(D.DAYS[k], p.equip, p.restr); days[k] = { n: a.n, f: a.f, ex: a.ex }; });
    days = S.ensureCore(days, sp.days, { equip: p.equip, restr: p.restr, perWeek, absMin: PV.absMin(fo) }).days;
    if (fo.length) days = S.applyFocus(days, sp.days, PV.prio(fo), { equip: p.equip, restr: p.restr, perWeek, sessionMin: +p.sessionMin || 75 }).days;
    sp.days.forEach(k => { days[k].ex = S.applyTechniques(days[k].ex, p.level); });
    return { split, order: sp.days.slice(), days, custom: false, created: today(), v: 9, focusKey: PV.focusKey(fo) };
  };
  /* Melhorias da v9 para um programa já existente (pede aprovação antes): core + técnicas. */
  PV.programUpgrade = pr => {
    const p = prof(), order = pr.order;
    const r = S.ensureCore(pr.days, order, { equip: p.equip, restr: p.restr, perWeek: (p.trainDays || []).length || order.length, absMin: PV.absMin() });
    const days = r.days, tech = [];
    const hasTech = order.some(k => pr.days[k].ex.some(e => e[6]));
    if (!hasTech) order.forEach(k => { const nx = S.applyTechniques(days[k].ex, p.level); nx.forEach((e, i) => { if (e[6]) tech.push({ k, id: e[0], t: e[6] }); }); days[k].ex = nx; });
    return { days, added: r.added, tech, before: S.coreSets(pr.days, order, (p.trainDays || []).length), after: S.coreSets(days, order, (p.trainDays || []).length) };
  };
  PV.nextDayKey = () => {
    const pr = PV.program(), ss = St.sessions().filter(s => pr.order.includes(s.dayKey));
    if (!ss.length) return pr.order[0];
    const last = ss[ss.length - 1].dayKey;
    return pr.order[(pr.order.indexOf(last) + 1) % pr.order.length];
  };
  PV.exHistory = exId => St.sessions().flatMap(s => (s.ex || []).filter(e => e.id === exId && S.working(e.sets).length).map(e => ({ date: s.date, sets: e.sets, sid: s.id }))).sort((a, b) => (a.date < b.date ? -1 : 1));
  PV.dayHasLog = date => { const d = St.day(date); return !!((d.log && d.log.length) || (d.water && d.water.length) || d.rec || PV.sessionsOn(date).length || (St.bodyList('weights') || []).some(w => w.d === date)); };
  PV.perf = date => {
    const t = PV.targets(), c = PV.consumed(date), d = St.day(date);
    const act = core().active;
    const done = PV.sessionsOn(date).length ? 1 : (act && act.date === date ? 0.5 : 0);
    let cons = 0; for (let i = 0; i < 7; i++) if (PV.dayHasLog(S.addDays(date, -i))) cons++;
    const r = d.rec || {};
    return S.perfIndex({ kcal: c.kcal, kcalT: t.kcal, p: c.p, pT: t.p, water: PV.water(date), waterT: PV.waterGoal(date).ml, trainDay: PV.isTrainDay(date), trainDone: done, sleepH: r.bed ? S.sleepHours(r.bed, r.wake) : (r.sleepH != null ? +r.sleepH : null), sleepQ: r.q, consistency: cons / 7 });
  };
  PV.initials = n => !String(n || '').trim() ? 'PV' : String(n).trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  PV.foodName = it => it.name || (PV.F()[it.f] ? PV.F()[it.f].n : 'Alimento');

  /* ---------- Render ---------- */
  PV.render = () => {
    try { PVE.bodyKg = PV.curWeight() || 75; } catch (e) { /* perfil incompleto */ }
    const root = PV.$('#main');
    if (St.status === 'login' || St.status === 'conectando') { root.innerHTML = P.login ? P.login() : ''; PV.$('#nav').style.display = 'none'; return; }
    if (!core().onboarded) { root.innerHTML = P.onboarding(); PV.$('#nav').style.display = 'none'; PV.mountCharts(); return; }
    PV.$('#nav').style.display = '';
    let html;
    try { html = ui.page ? (P[ui.page.id] ? P[ui.page.id](ui.page.arg) : '') : V[ui.tab](); }
    catch (e) { console.error(e); html = `<div class="card"><h3>Algo deu errado nesta tela</h3><p class="mut sm mt2">${esc(e.message)}</p><button class="btn mt" data-a="nav" data-v="home">Voltar ao início</button></div>`; }
    root.innerHTML = `<div class="fade">${html}</div>`;
    PV.$$('.nav a').forEach(a => a.classList.toggle('on', !ui.page && a.dataset.v === ui.tab));
    PV.mountCharts();
    if (PV.afterRender) PV.afterRender();
  };
  PV.go = (id, arg) => { if (ui.page) ui.stack.push(ui.page); ui.page = { id, arg }; PV.render(); window.scrollTo(0, 0); };
  PV.applyTheme = () => {
    const s = core().settings.theme || 'dark';
    let th = s;
    if (s === 'auto') { const r = document.documentElement.getAttribute('data-theme'); th = r || (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); }
    document.documentElement.setAttribute('data-app-theme', th);
  };

  /* ---------- Componentes compartilhados ---------- */
  PV.head = (title, sub, right) => `<div class="ph"><button class="ib" data-a="back" aria-label="Voltar">${ic('left')}</button><div class="f1"><h1>${esc(title)}</h1>${sub ? `<p class="mut sm">${esc(sub)}</p>` : ''}</div>${right || ''}</div>`;
  PV.tabs = (key, list) => `<div class="tabs" role="tablist">${list.map(([k, l]) => `<button role="tab" class="${ui.sub[key] === k ? 'on' : ''}" data-a="sub" data-v="${key}|${k}">${esc(l)}</button>`).join('')}</div>`;
  PV.scale = (key, val, labels) => `<div class="scale" role="group">${[1, 2, 3, 4, 5].map(i => `<button class="${+val === i ? 'on' : ''}" data-a="fset" data-v="${key}|${i}" aria-label="${esc((labels && labels[i - 1]) || i)}">${i}</button>`).join('')}</div>${labels ? `<div class="row sb xs mut2 mt2"><span>${esc(labels[0])}</span><span>${esc(labels[4])}</span></div>` : ''}`;
  PV.fi = (key, label, val, type, attrs) => `<label class="f">${esc(label)}<input data-c="fin" data-k="${key}" type="${type || 'text'}" value="${esc(val == null ? '' : val)}" ${attrs || ''}></label>`;
  PV.fs = (key, label, val, opts) => `<label class="f">${esc(label)}<select data-c="fin" data-k="${key}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  PV.macLine = m => `<div class="mrow"><span><b>${fmt(m.kcal)}</b> kcal</span><span>P <b>${fmt(m.p)}</b>g</span><span>C <b>${fmt(m.c)}</b>g</span><span>G <b>${fmt(m.f)}</b>g</span>${m.fib != null ? `<span>Fib <b>${fmt(m.fib)}</b>g</span>` : ''}</div>`;
  PV.waterBottle = (pct, size) => {
    const h = size || 190, p = Math.max(0, Math.min(1, pct)), top = 30 + (1 - p) * 150;
    return `<svg width="${h * 0.55}" height="${h}" viewBox="0 0 110 200" aria-label="Garrafa ${Math.round(p * 100)}% cheia"><defs><clipPath id="bt"><path d="M38 8h34v18c0 6 18 12 18 30v128a10 10 0 0 1-10 10H30a10 10 0 0 1-10-10V56c0-18 18-24 18-30z"/></clipPath><linearGradient id="wg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--water)" stop-opacity=".95"/><stop offset="1" stop-color="var(--water)" stop-opacity=".6"/></linearGradient></defs><g clip-path="url(#bt)"><rect x="0" y="0" width="110" height="200" fill="var(--card2)"/><g class="wave"><path d="M-20 ${top} Q 0 ${top - 7} 20 ${top} T 60 ${top} T 100 ${top} T 140 ${top} V 210 H -20 Z" fill="url(#wg)" style="transition:all .8s"/></g><rect x="30" y="40" width="8" height="120" rx="4" fill="#fff" opacity=".08"/></g><path d="M38 8h34v18c0 6 18 12 18 30v128a10 10 0 0 1-10 10H30a10 10 0 0 1-10-10V56c0-18 18-24 18-30z" fill="none" stroke="var(--line)" stroke-width="2.5"/><rect x="36" y="2" width="38" height="10" rx="4" fill="var(--acc)"/></svg>`;
  };

  /* ---------- INÍCIO ---------- */
  V.home = () => {
    const p = prof(), d = today(), t = PV.targets(), c = PV.consumed(d), wg = PV.waterGoal(d).ml, wml = PV.water(d), day = St.day(d);
    const pi = PV.perf(d), rd = S.readiness(day.rec || null), gi = PV.goalInfo();
    const ws = S.addDays(S.weekStart(d), -7 * (ui.weekOff || 0)), sess = St.sessions();
    const week = `<button class="ib s wk-nav" data-a="weekNav" data-v="1" aria-label="Semana anterior">${ic('left', 15)}</button>` + [0, 1, 2, 3, 4, 5, 6].map(i => {
      const ds = S.addDays(ws, i), done = sess.some(s => s.date === ds), tr = PV.isTrainDay(ds), logged = PV.dayHasLog(ds);
      const cls = done ? 'done' : ds === d ? 'today' : tr && ds > d ? 'plan' : !tr ? 'off' : '';
      return `<button class="wd ${cls} ${ds === d ? 'today' : ''}" data-a="dayOpen" data-v="${ds}" aria-label="Ver ${PV.WD[S.weekday(ds)]}, ${PV.dShort(ds)}"><span>${PV.WDS[S.weekday(ds)]}</span><b>${S.parse(ds).getDate()}</b><i class="wd-dot ${logged && ds <= d ? 'on' : ''}"></i></button>`;
    }).join('') + `<button class="ib s wk-nav" data-a="weekNav" data-v="-1" aria-label="Próxima semana" ${(ui.weekOff || 0) === 0 ? 'disabled' : ''}>${ic('right', 15)}</button>`;
    const kpct = t.kcal ? c.kcal / t.kcal : 0, rem = Math.round(t.kcal - c.kcal);
    const pr = PV.program(), act = core().active;
    const nk = PV.nextDayKey(), nd = pr.days[nk];
    const trainToday = PV.isTrainDay(d), doneToday = PV.sessionsOn(d).length > 0;
    const estMin = nd ? Math.round(nd.ex.reduce((s, e) => s + e[1] * (45 + e[3]), 0) / 60 + 10) : 0;
    const plan = PV.plan(d), now = PV.now(), doneM = day.done || {};
    const nm = plan.meals.find(m => !doneM[m.id] && m.t >= now) || plan.meals.find(m => !doneM[m.id]);
    const w = PV.weights(), ma = S.movingAvg(w.map(x => ({ d: x.d, v: +x.kg })), 7);
    const avg7 = ma.length ? ma[ma.length - 1].v : null;
    const prevAvg = ma.filter(x => S.diffDays(d, x.d) >= 7).pop();
    const gm = S.gamify(PV.gameStats());
    const goals = [
      ['drop', 'Água', wml / wg, `${fmt(wml / 1000, 1)} / ${fmt(wg / 1000, 1)} L`, 'var(--water)', 'water'],
      ['target', 'Proteína', c.p / t.p, `${fmt(c.p)} / ${t.p} g`, 'var(--prot)', 'p'],
      ['flame', 'Calorias', Math.min(1, kpct), `${fmt(c.kcal)} / ${fmt(t.kcal)} kcal`, 'var(--carb)', 'kcal'],
      ['zap', 'Carboidratos', c.c / t.c, `${fmt(c.c)} / ${t.c} g`, 'var(--carb)', 'c'],
      ['spark', 'Gorduras', c.f / t.f, `${fmt(c.f)} / ${t.f} g`, 'var(--fat)', 'f'],
      ['food', 'Fibras', c.fib / t.fib, `${fmt(c.fib)} / ${t.fib} g`, 'var(--acc)', 'fib'],
      ['dumbbell', 'Treino', trainToday ? (doneToday ? 1 : act && act.date === d ? 0.5 : 0) : 1, trainToday ? (doneToday ? 'Concluído' : 'Pendente') : 'Descanso planejado', 'var(--acc)'],
      ['moon', 'Sono', rd.hours ? Math.min(1, rd.hours / 8) : 0, rd.hours ? rd.hours + ' h' : 'Sem registro', 'var(--fat)']
    ];
    if (PV.cardioGoal) { const cs = S.cardioStats(St.cardio(), S.weekStart(d), d), cg = PV.cardioGoal(); goals.push(['activity', 'Cardio da semana', cs.min / cg, `${cs.min}/${cg} min · ${fmt(cs.kcal)} kcal`, 'var(--carb)']); }
    const comp = Math.round(goals.reduce((s, g) => s + Math.min(1, g[2] || 0), 0) / goals.length * 100);
    return `
<div class="top"><div class="ava">${esc(PV.initials(p.name))}</div><div class="f1"><div class="hello">Olá, <span>${esc((p.name || '').split(' ')[0] || 'atleta')}</span></div><p class="mut sm">${esc(PV.dLong(d))} · ${esc(D.GOALS[gi.goal].n)}</p></div><button class="ib" data-a="go" data-v="mais" aria-label="Central e ajustes">${ic('grid')}</button></div>
<div class="week">${week}</div>
${PV.syncBanner()}
<div class="card glow tap" data-a="go" data-v="indice">
  <div class="row gap">
    ${PV.ring(pi.score / 100, 112, 11, 'var(--acc)', `<div><div class="num" style="font-size:30px;font-weight:700">${pi.score}</div><div class="xs mut">de 100</div></div>`)}
    <div class="f1"><p class="xs mut b">ÍNDICE DE PERFORMANCE</p><h3 style="margin:2px 0 8px">${pi.score >= 80 ? 'Dia de alto nível' : pi.score >= 55 ? 'No caminho certo' : 'Ainda dá tempo'}</h3>
    ${pi.parts.map(x => `<div class="row gap2 xs" style="margin-top:3px"><span class="f1 mut">${esc(x.n)}</span><b>${fmt(x.v)}</b><span class="mut2">/${x.max}</span></div>`).join('')}</div>
  </div>
  <p class="xs mut mt2 row gap2">${ic('info', 14)} Toque para ver como o índice é calculado</p>
</div>
<div class="card">
  <div class="ch">${ic('flame')}<h3>Nutrição de hoje</h3><a class="link" data-a="nav" data-v="nutri">Plano ${ic('right', 16)}</a></div>
  <div class="row gap" style="align-items:center">
    ${PV.ring(kpct, 132, 12, kpct > 1.1 ? 'var(--warn)' : 'var(--acc)', `<div><div class="num" style="font-size:26px;font-weight:700;line-height:1">${fmt(c.kcal)}</div><div class="xs mut">de ${fmt(t.kcal)} kcal</div><div class="xs b" style="margin-top:4px;color:${rem >= 0 ? 'var(--acc)' : 'var(--warn)'}">${rem >= 0 ? 'restam' : 'acima'} ${fmt(Math.abs(rem))}</div></div>`)}
    <div class="f1 stack" style="--x:0">
      ${[['Proteína', c.p, t.p, 'var(--prot)', 'p'], ['Carboidrato', c.c, t.c, 'var(--carb)', 'c'], ['Gordura', c.f, t.f, 'var(--fat)', 'f']].map(m => `<div class="tap" data-a="gapSheet" data-v="${m[4]}" role="button"><div class="row sb xs"><span class="mut b">${m[0]}</span><span><b>${fmt(m[1])}</b><span class="mut">/${m[2]} g</span></span></div>${PV.bar(m[1] / m[2], m[3], 7)}</div>`).join('')}
    </div>
  </div>
</div>
<div class="grid2 mt">
  ${act ? `<div class="card tap glow" data-a="go" data-v="live" style="margin:0"><div class="ch">${ic('dumbbell')}<h4>Treino em andamento</h4></div><div class="num b">${esc(act.name)}</div><p class="xs mut mt2">${act.ex.filter(e => e.sets.some(s => s.done)).length}/${act.ex.length} exercícios</p><button class="btn pri sm w mt2">${ic('play', 16)} Continuar</button></div>`
      : trainToday && !doneToday ? `<div class="card tap glow" data-a="go" data-v="treinoDia" style="margin:0"><div class="ch">${ic('dumbbell')}<h4>Treino de hoje</h4></div><div class="num b">${esc(nd ? nd.n : '')}</div><p class="xs mut">${esc(nd ? nd.f : '')}</p><p class="xs mut2 mt2">${nd ? nd.ex.length : 0} exercícios · ~${estMin} min</p><button class="btn pri sm w mt2" data-a="startWorkout" data-v="${esc(nk)}">${ic('play', 16)} Iniciar</button></div>`
        : `<div class="card tap" data-a="nav" data-v="treino" style="margin:0"><div class="ch">${ic('dumbbell')}<h4>${doneToday ? 'Treino concluído' : 'Descanso planejado'}</h4></div><p class="sm">${doneToday ? 'Ótimo trabalho hoje. Foque em comer bem e dormir.' : 'Recuperação também é treino.'}</p><button class="btn sm w mt2" data-a="${doneToday ? 'go' : 'cardioSheet'}" data-v="${doneToday ? 'treinoDia' : ''}">${ic('activity', 15)} ${doneToday ? 'Cardio de hoje' : 'Registrar cardio'}</button><p class="xs mut mt2">Próximo: <b>${esc(nd ? nd.n : '')}</b></p></div>`}
  <div class="card" style="margin:0"><div class="ch">${ic('drop')}<h4>Água</h4></div><div class="row gap"><div class="f1"><div class="num" style="font-size:22px;font-weight:700">${fmt(wml / 1000, 2)}<span class="xs mut"> L</span></div><p class="xs mut">meta ${fmt(wg / 1000, 1)} L</p></div>${PV.waterBottle(wml / wg, 70)}</div><div class="row gap2 mt2"><button class="btn sm f1" data-a="water" data-v="250">+250</button><button class="btn sm f1" data-a="water" data-v="500">+500</button></div></div>
</div>
${!act && nd && (trainToday && !doneToday) ? `<div class="card mt"><div class="ch">${ic('trend')}<h3>Cargas de hoje · ${esc(nd.n)}</h3><a class="link" data-a="go" data-v="treinoDia">Detalhes ${ic('right', 16)}</a></div>${PV.rxList ? PV.rxList(nd.ex, true) : ''}<p class="xs mut mt2">Prescrição pela dupla progressão, com base no seu último treino.</p></div>` : ''}
${nm ? `<div class="card mt"><div class="ch">${ic('food')}<h3>Próxima refeição</h3><span class="time">${esc(nm.t)}</span></div><div class="b">${esc(nm.n)} <span class="mut sm">· ${esc(nm.tplName)}</span></div><p class="sm mut mt2">${nm.items.map(i => esc(PV.foodName(i)) + ' ' + Math.round(i.g) + (PV.F()[i.f] && PV.F()[i.f].unit === 'ml' ? ' ml' : ' g')).join(' · ')}</p>${PV.macLine(nm.tot)}<div class="acts"><button class="btn pri sm" data-a="markMeal" data-v="${nm.id}">${ic('check', 16)} Marcar como feita</button><button class="btn sm" data-a="mealSwap" data-v="${nm.id}">${ic('swap', 16)} Trocar</button></div></div>` : ''}
<div class="grid2 mt">
  <div class="card tap" data-a="go" data-v="peso" style="margin:0"><div class="ch">${ic('scale')}<h4>Peso</h4></div><div class="num" style="font-size:22px;font-weight:700">${fmt(PV.curWeight(), 1)}<span class="xs mut"> kg</span></div><p class="xs mut">média 7d: ${avg7 ? fmt(avg7, 1) + ' kg' : '–'}</p>${avg7 && prevAvg ? `<p class="xs ${avg7 - prevAvg.v <= 0 ? 'up' : 'dn'} b">${avg7 - prevAvg.v > 0 ? '+' : ''}${fmt(avg7 - prevAvg.v, 1)} kg na semana</p>` : '<p class="xs mut2">Registre para ver a tendência</p>'}<button class="btn sm w mt2" data-a="weightSheet">${ic('plus', 16)} Registrar</button></div>
  <div class="card tap" data-a="go" data-v="sono" style="margin:0"><div class="ch">${ic('moon')}<h4>Recuperação</h4></div><div class="num" style="font-size:22px;font-weight:700">${rd.score != null ? rd.score : '–'}<span class="xs mut"> /100</span></div><p class="xs mut">${rd.hours ? 'Sono: ' + rd.hours + ' h' : 'Prontidão para treinar'}</p><p class="xs mut2">${rd.score == null ? 'Sem registro hoje' : rd.score >= 75 ? 'Pronto para progredir' : rd.score >= 50 ? 'Treine sem falha' : 'Reduza o volume'}</p><button class="btn sm w mt2" data-a="go" data-v="sono">${ic('plus', 16)} Registrar</button></div>
</div>
${(() => { try { if (!St.sessions().length || !PV.analysis) return ''; const w = PV.analysis(2, 'week').periods, c = w[1], pv = w[0]; if (c.score == null) return ''; const col = c.score >= 0.85 ? 'var(--acc)' : c.score >= 0.6 ? 'var(--warn)' : 'var(--bad)'; return `<div class="card mt tap" data-a="go" data-v="analise"><div class="row gap">${PV.ring(c.score, 64, 7, col, `<b class="sm">${Math.round(c.score * 100)}%</b>`)}<div class="f1"><p class="xs mut b">TREINOS DA SEMANA · % DO ESPERADO</p><div class="sm mt2">${c.done}/${c.planned} treinos · ${c.met}/${c.judged} prescrições cumpridas</div>${pv.score != null && !pv.before ? `<p class="xs ${c.score >= pv.score ? 'up' : 'dn'} b">${c.score >= pv.score ? '▲' : '▼'} ${Math.abs(Math.round((c.score - pv.score) * 100))} pontos vs semana passada</p>` : ''}<p class="xs mut">${c.score < 0.85 ? 'Toque para ver como subir o índice' : 'Toque para ver a análise completa'}</p></div>${ic('right', 18, 'mut')}</div></div>`; } catch (e) { return ''; } })()}
<div class="sec"><h2>Metas do dia</h2><span class="pill">${comp}% cumprido</span></div>
<div class="card">${goals.map(g => `<div class="prow ${g[5] ? 'tap' : ''}" ${g[5] ? `data-a="gapSheet" data-v="${g[5]}" role="button"` : ''}><div class="dot" style="color:${g[4]}">${ic(g[0], 16)}</div><div><div class="row sb sm"><b>${g[1]}</b><span class="mut xs">${esc(g[3])}</span></div>${PV.bar(g[2], g[4], 6)}</div><span class="xs b" style="width:36px;text-align:right">${Math.round(Math.min(1, g[2] || 0) * 100)}%</span>${g[5] ? ic('right', 14, 'mut') : ''}</div>`).join('')}<p class="xs mut mt2">Toque em uma meta para ver quanto falta e o que comer para bater.</p></div>
<div class="sec"><h2>Central</h2></div>
${PV.healthCard ? PV.healthCard() : ''}
<div class="mods">${[['flask', 'Central Saúde', 'saude'], ['drop', 'Hidratação', 'agua'], ['moon', 'Sono e recuperação', 'sono'], ['activity', 'Cardio', 'cardio'], ['pill', 'Suplementos', 'supl'], ['clip', 'Check-in semanal', 'checkin'], [PV.focusIcon(), PV.focusTile(), 'shape'], ['file', 'Relatórios', 'relat'], ['trophy', 'Conquistas', 'conq'], ['cart', 'Lista de compras', 'compras'], ['trend', 'Análise de evolução', 'analise'], ['dumbbell', 'Exercícios', 'biblio'], ['plus', 'Cadastrar cardio', 'cardio']].map(m => `<button class="mod" data-a="go" data-v="${m[2]}">${ic(m[0], 22)}${m[1]}</button>`).join('')}</div>
<div class="card mt tap" data-a="go" data-v="conq"><div class="row gap"><div class="ava" style="width:40px;height:40px;font-size:15px">${gm.lv.level}</div><div class="f1"><div class="row sb sm"><b>Nível ${gm.lv.level}</b><span class="mut xs">${fmt(gm.xp)} XP</span></div>${PV.bar((gm.xp - gm.lv.cur) / (gm.lv.next - gm.lv.cur), 'var(--acc)', 6)}<p class="xs mut mt2">${gm.ach.filter(a => a.got).length} de ${gm.ach.length} conquistas · sequência de registros: ${PV.gameStats().logStreak} dias</p></div></div></div>
<p class="note c mt">PV FIT AI é um assistente de treino e nutrição baseado em estimativas. Não substitui avaliação médica, nutricional ou de educador físico.</p>`;
  };
  PV.syncBanner = () => {
    const s = St.status;
    if (s === 'somente-local') return `<div class="banner mb" style="border-color:var(--bad)">${ic('info')}<div><b>Você não está conectado à sua conta.</b> Treinos e registros salvos na nuvem não aparecem aqui, e o que você registrar agora fica só neste navegador. Abra o app pelo <b>app do Claude</b> (ou entre na sua conta em claude.ai neste navegador) e reabra o link: tudo volta e o que foi feito aqui é juntado automaticamente.</div></div>`;
    if (s === 'offline') return `<div class="banner mb">${ic('info')}<div>Sem conexão com a nuvem no momento. Os registros ficam salvos aqui e são enviados quando a conexão voltar.</div></div>`;
    if (s === 'aparelho' && !core().settings.hideLocalNote) return `<div class="banner mb">${ic('shield')}<div class="f1">Seus dados ficam salvos neste aparelho. Faça backups em Central → Dados${St.hasSupabase ? ' ou entre com uma conta para sincronizar' : ''}. <a class="link" data-a="hideLocalNote">Entendi</a></div></div>`;
    return '';
  };

  /* ---------- NUTRIÇÃO ---------- */
  V.nutri = () => {
    const s = ui.sub.nutri;
    return `<div class="row sb mb"><h1>Nutrição</h1><button class="ib" data-a="foodSearch" aria-label="Registrar alimento">${ic('plus')}</button></div>
${PV.tabs('nutri', [['plano', 'Plano do dia'], ['diario', 'Diário'], ['equiv', 'Equivalências'], ['metas', 'Metas'], ['compras', 'Compras']])}
${s === 'plano' ? V.nutriPlano() : s === 'diario' ? V.nutriDiario() : s === 'equiv' ? V.nutriEquiv() : s === 'metas' ? V.nutriMetas() : P.compras(true)}`;
  };
  PV.eqText = (it, F) => {
    const f = F[it.f]; if (!f || ['veg', 'sup'].includes(f.grp)) return '';
    const subs = S.substitutes(it.f, it.g, F, { exclude: core().exclude, n: 3 });
    if (!subs.length) return '';
    return `<div class="eqv">Equivale a: ${subs.map(x => `<b>${esc(F[x.f].n.split(' (')[0])}</b> ${Math.round(x.g)} ${F[x.f].unit || 'g'}`).join(' · ')}</div>`;
  };
  V.nutriPlano = () => {
    const d = PV.vday(), plan = PV.plan(d), t = PV.targets(), F = PV.F(), day = St.day(d), done = day.done || {};
    const all = day.variantAll != null ? day.variantAll : (core().settings.variant || 0);
    const cost = plan.meals.reduce((s, m) => s + m.items.reduce((a, i) => a + ((F[i.f] && F[i.f].pr) || 0) * (i.g || 0) / 1000, 0), 0);
    return `${PV.dayBar()}${PV.rebalanceCard(plan, t)}
<div class="card glow"><div class="row sb"><div><p class="xs mut b">PLANO ${d === today() ? 'DE HOJE' : 'DO DIA ' + esc(PV.dShort(d).toUpperCase())} · ${esc(D.GOALS[PV.goalInfo().goal].n.toUpperCase())}</p><div class="big">${fmt(plan.tot.kcal)}<small>/ ${fmt(t.kcal)} kcal</small></div></div><span class="pill n">≈ ${PV.brl(cost)}</span></div>
<div class="mac mt">${[['Proteína', plan.tot.p, t.p, 'var(--prot)'], ['Carbo', plan.tot.c, t.c, 'var(--carb)'], ['Gordura', plan.tot.f, t.f, 'var(--fat)']].map(m => `<div class="tile"><div class="lbl">${m[0]}</div><div class="num" style="color:${m[3]}">${fmt(m[1])}g</div><div class="xs mut2">meta ${m[2]}g</div></div>`).join('')}</div>
<p class="xs mut mt2">Fibras: ${fmt(plan.tot.fib)} g (meta ${t.fib} g). Custo é uma estimativa média — edite preços em alimentos próprios.</p></div>
${(() => { const hd = PV.healthDiet(); return hd.used.length ? `<div class="card" style="border-color:color-mix(in srgb,var(--acc) 45%,transparent)"><div class="ch">${ic('flask')}<h3>Ajustes da Central Saúde</h3></div><p class="xs mut">Com base nos seus exames, o cardápio foi ajustado (itens com a etiqueta “saúde”):</p>${hd.used.map(id => `<p class="sm mt2"><b>${esc(D.HEALTH_FX[id].n)}</b> · <span class="mut">${esc(D.HEALTH_FX[id].why)}</span><br><span class="xs">${esc(D.HEALTH_FX[id].tip)}</span></p>`).join('')}<button class="btn sm mt2" data-a="go" data-v="saude">${ic('flask', 15)} Ver Central Saúde</button></div>` : ''; })()}
<div class="sec"><h2>Cardápio do dia</h2></div>
<div class="seg">${[0, 1, 2].map(i => `<button class="${all === i ? 'on' : ''}" data-a="dayVariant" data-v="${i}">Opção ${i + 1}</button>`).join('')}</div>
<p class="note mt2">Troque o cardápio inteiro do dia ou só uma refeição. O app recalcula as quantidades para fechar suas metas.</p>
${plan.meals.map(m => m.eaten ? PV.eatenCard(m, F) : `<div class="card">
  <div class="meal-h"><span class="time">${esc(m.t)}</span><div class="f1"><h3>${esc(m.n)}</h3><p class="xs mut">${esc(m.tplName)}${m.override ? ' · ajustada por você' : ''}</p></div>${done[m.id] ? `<span class="pill">${ic('check', 13)} Feita</span>` : ''}</div>
  <div class="mt2">${m.items.map((it, i) => { const f = F[it.f] || {}; const q = S.qty(f, it.g); const mm = S.mac(f, it.g); return `<div class="food"><div class="row gap"><div class="f1"><div class="b sm">${esc(f.n || it.f)}${it.sup ? ' <span class="pill n">suplemento</span>' : ''}${it.health ? ' <span class="pill">saúde</span>' : ''}</div><div class="xs mut">${esc(q.txt)}${q.hm ? ' · ' + esc(q.hm) : ''} · ${fmt(mm.kcal)} kcal · P ${fmt(mm.p)} · C ${fmt(mm.c)} · G ${fmt(mm.f)} · Fib ${fmt(mm.fib, 1)}</div></div>${it.sup ? '' : `<button class="ib s" data-a="subItem" data-v="${m.id}|${i}" aria-label="Não quero comer isso hoje">${ic('swap', 16)}</button>`}</div>${it.sup ? '' : PV.eqText(it, F)}</div>`; }).join('')}</div>
  ${m.swap && m.swap.changes.length ? `<div class="swapbox mt2">${ic('swap', 14)}<div><b>${esc(m.swap.sups.map(x => (F[x] || {}).n || x).join(' + '))}</b> entrou nesta refeição: ${m.swap.changes.map(c => `${esc((F[c.f] || {}).n || c.f)} ${c.to <= 0 ? '<b>saiu</b> (' + Math.round(c.from) + ' g)' : Math.round(c.from) + ' → <b>' + Math.round(c.to) + ' g</b>'}`).join(' · ')}. As metas do dia continuam as mesmas.</div></div>` : ''}
  ${PV.macLine(m.tot)}
  ${m.prep ? `<p class="xs mut mt2"><b>Preparo:</b> ${esc(m.prep)}</p>` : ''}
  <div class="acts">${done[m.id] ? `<button class="btn sm" data-a="unmarkMeal" data-v="${m.id}">Desfazer</button>` : `<button class="btn pri sm" data-a="markMeal" data-v="${m.id}">${ic('check', 16)} Comi</button><button class="btn sm" data-a="eatSheet" data-v="${m.id}">${ic('edit', 16)} Comi diferente</button>`}<button class="btn sm" data-a="mealSwap" data-v="${m.id}">${ic('swap', 16)} Trocar refeição</button>${m.override ? `<button class="btn sm ghost" data-a="resetMeal" data-v="${m.id}">${ic('refresh', 16)} Restaurar</button>` : ''}</div>
</div>`).join('')}
<p class="note mt">Valores nutricionais: Tabela TACO 4ª ed. (NEPA/UNICAMP) e rótulos informados. Medidas caseiras e custos são aproximados. Toque em ${ic('swap', 12)} para “Não quero comer isso hoje”.</p>`;
  };
  /* Refeição já comida: mostra o que foi registrado e compara com o previsto */
  PV.eatenCard = (m, F) => {
    const t = m.target || {}, d0 = k => (m.tot[k] || 0) - (t[k] || 0);
    const chip = (k, l) => { const dd = d0(k), tol = k === 'kcal' ? Math.max(40, (t.kcal || 0) * 0.08) : Math.max(4, (t[k] || 0) * 0.1); return `<span class="chk ${Math.abs(dd) <= tol ? 'ok' : dd > 0 ? 'over' : 'under'}">${l} ${fmt(m.tot[k])}/${fmt(t[k] || 0)}${Math.abs(dd) <= tol ? ' ✓' : ' ' + (dd > 0 ? '+' : '') + fmt(dd)}</span>`; };
    return `<div class="card eaten"><div class="meal-h"><span class="time">${esc(m.t)}</span><div class="f1"><h3>${esc(m.n)}</h3><p class="xs mut">Você comeu</p></div><span class="pill">${ic('check', 13)} Feita</span></div>
<div class="mt2">${m.items.length ? m.items.map(it => { const mm = it.m || S.mac(F[it.f], it.g); return `<div class="row sb sm mt2"><span>${esc(PV.foodName(it))}${it.g ? ' · ' + Math.round(it.g) + ' ' + esc((F[it.f] && F[it.f].unit) || 'g') : ''}</span><span class="xs mut">${fmt(mm.kcal)} kcal · P ${fmt(mm.p)}</span></div>`; }).join('') : '<p class="sm mut">Nada registrado.</p>'}</div>
<p class="xs mut mt2">Comido × previsto para esta refeição:</p><div class="chks mt2">${chip('p', 'P')}${chip('c', 'C')}${chip('f', 'G')}${chip('kcal', 'kcal')}</div>
<div class="acts"><button class="btn sm" data-a="eatSheet" data-v="${m.id}">${ic('edit', 16)} Editar o que comi</button><button class="btn sm ghost" data-a="unmarkMeal" data-v="${m.id}">Desfazer</button></div></div>`;
  };
  /* Resumo do dia reorganizado: como o dia fecha com o que foi comido + o que falta do plano */
  PV.rebalanceCard = (plan, t) => {
    if (!plan.rebalanced) return '';
    const eaten = plan.meals.filter(m => m.eaten), cons = plan.consumed;
    const dev = eaten.reduce((a, m) => ({ p: a.p + m.tot.p - m.target.p, c: a.c + m.tot.c - m.target.c, f: a.f + m.tot.f - m.target.f, kcal: a.kcal + m.tot.kcal - m.target.kcal }), { p: 0, c: 0, f: 0, kcal: 0 });
    ['p', 'c', 'f', 'kcal'].forEach(k => { dev[k] += plan.extra[k] || 0; });
    const lbl = { p: 'proteína', c: 'carboidrato', f: 'gordura', kcal: 'kcal' }, un = k => (k === 'kcal' ? ' kcal' : ' g');
    const sig = ['p', 'c', 'f', 'kcal'].filter(k => Math.abs(dev[k]) > (k === 'kcal' ? 60 : 6));
    const over = ['p', 'c', 'f'].filter(k => cons[k] > t[k] + S.dayTolTotal(t[k], k));
    const chips = ['p', 'c', 'f', 'kcal'].map(k => { const got = plan.tot[k], dd = got - t[k], ok = Math.abs(dd) <= S.dayTolTotal(t[k], k); return `<span class="chk ${ok ? 'ok' : dd > 0 ? 'over' : 'under'}">${k === 'kcal' ? 'kcal' : k === 'p' ? 'P' : k === 'c' ? 'C' : 'G'} ${fmt(got)}/${fmt(t[k])}${ok ? ' ✓' : ' ' + (dd > 0 ? '+' : '') + fmt(dd)}</span>`; }).join('');
    return `<div class="card" style="border-color:${over.length ? 'var(--warn)' : 'var(--acc)'}"><div class="ch">${ic('refresh')}<h3>Dia reorganizado</h3></div>
<p class="sm mt2">${sig.length ? 'Até agora você comeu ' + sig.map(k => `<b>${dev[k] > 0 ? '+' : ''}${fmt(dev[k])}${un(k)}${k === 'kcal' ? '' : ' de ' + lbl[k]}</b>`).join(', ') + ' em relação ao previsto. ' : 'Até agora você está seguindo o previsto. '}${plan.meals.some(m => !m.eaten) ? 'As próximas refeições já foram recalculadas para compensar.' : 'Não há mais refeições no plano hoje.'}</p>
<p class="xs mut mt2">Como o dia fecha (comido + o que falta do plano):</p><div class="chks mt2">${chips}</div>
${over.length ? `<p class="xs mt2" style="color:var(--warn)">Você já passou da meta de ${over.map(k => lbl[k]).join(' e ')} hoje. As próximas refeições ficaram menores nisso: priorize proteína magra e verduras e não tente "compensar" pulando refeição. Um dia acima não atrapalha o resultado da semana.</p>` : ''}
<div class="row gap2 mt2"><button class="btn sm ghost" data-a="gapSheet" data-v="p">Ver o que falta</button></div></div>`;
  };
  /* "Comi diferente": registra a quantidade real de cada item; o resto do dia é recalculado */
  A.eatSheet = mid => {
    const d = PV.vday(), plan = PV.plan(d), m = plan.meals.find(x => x.id === mid), F = PV.F(); if (!m) return;
    const items = m.items.filter(it => it.f || it.m).map(it => ({ f: it.f, g: Math.round(it.g || 0), name: it.name, m: it.m, sup: it.sup, plan: Math.round(it.g || 0) }));
    PV.form = { _eat: mid, items, target: m.eaten ? m.target : m.target };
    PV.sheet((m.eaten ? 'Editar: ' : 'Quanto você comeu: ') + m.n, `<p class="sm mut">Ajuste a quantidade de cada item (0 = não comeu). O app recalcula a refeição e reorganiza o resto do dia.</p><div id="eatBody">${PV.eatBody()}</div><button class="btn pri w mt" data-a="eatSave">${ic('check', 16)} Salvar o que comi</button>`, { tall: true });
  };
  PV.eatBody = () => {
    const f = PV.form, F = PV.F(), t = f.target || {};
    const tot = f.items.reduce((a, it) => S.add(a, it.m ? it.m : S.mac(F[it.f], +it.g || 0)), S.zero());
    const dd = k => tot[k] - (t[k] || 0);
    return `${f.items.map((it, i) => `<div class="labin on"><label class="sm f1">${esc(PV.foodName(it))}<span class="xs mut"> · previsto ${it.plan} ${esc((F[it.f] && F[it.f].unit) || 'g')}</span></label>${it.m ? '<span class="xs mut">fixo</span>' : `<input type="number" inputmode="decimal" value="${esc(it.g)}" data-c="eatG" data-k="${i}" aria-label="Gramas de ${esc(PV.foodName(it))}">`}</div>`).join('')}
<p class="xs mut mt">Esta refeição × previsto:</p><div class="chks mt2">${['p', 'c', 'f', 'kcal'].map(k => { const v = dd(k), tol = k === 'kcal' ? Math.max(40, (t.kcal || 0) * 0.08) : Math.max(4, (t[k] || 0) * 0.1); return `<span class="chk ${Math.abs(v) <= tol ? 'ok' : v > 0 ? 'over' : 'under'}">${k === 'kcal' ? 'kcal' : k.toUpperCase().replace('F', 'G')} ${fmt(tot[k])}/${fmt(t[k] || 0)}${Math.abs(v) <= tol ? ' ✓' : ' ' + (v > 0 ? '+' : '') + fmt(v)}</span>`; }).join('')}</div>
<p class="xs mut mt2">${['p', 'c', 'f'].some(k => Math.abs(dd(k)) > 6) ? 'A diferença vai ser compensada automaticamente nas próximas refeições do dia.' : 'Dentro do previsto.'}</p>`;
  };
  C.eatG = (v, el) => { const i = +el.dataset.k; PV.form.items[i].g = v === '' ? 0 : Math.max(0, Math.min(3000, +String(v).replace(',', '.') || 0)); clearTimeout(ui._eat); ui._eat = setTimeout(() => { const b = PV.$('#eatBody'); if (b) { const a = document.activeElement, k = a && a.dataset && a.dataset.k; b.innerHTML = PV.eatBody(); if (k != null) { const n = b.querySelector(`[data-k="${k}"]`); if (n) { n.focus(); const L = n.value.length; try { n.setSelectionRange(L, L); } catch (e) { /* number */ } } } } }, 450); };
  A.eatSave = () => {
    const f = PV.form, d = PV.vday(), mid = f._eat, F = PV.F();
    const items = f.items.filter(it => it.m || +it.g > 0);
    St.mutDay(d, day => {
      day.log = (day.log || []).filter(x => x.meal !== mid);
      items.forEach(it => day.log.push(it.m ? { id: PV.uid(), meal: mid, name: it.name, m: it.m, t: PV.now() } : { id: PV.uid(), meal: mid, f: it.f, g: +it.g, t: PV.now(), fromPlan: 1, suppId: it.sup ? String(it.f).slice(4) : undefined }));
      day.done = day.done || {}; day.done[mid] = true;
    });
    PV.closeSheet(); PV.toast('Registrado. O resto do dia foi reorganizado.'); PV.render();
  };
  V.nutriDiario = () => {
    const d = PV.vday(), t = PV.targets(), c = PV.consumed(d), items = PV.logItems(d), meals = PV.mealsCfg();
    const groups = {};
    items.forEach(it => { (groups[it.meal || 'avulso'] = groups[it.meal || 'avulso'] || []).push(it); });
    const order = meals.map(m => m.id).concat(['avulso']);
    const favs = core().favorites || [], F = PV.F();
    return `${PV.dayBar()}
<div class="card"><div class="row sb"><div><p class="xs mut b">CONSUMIDO ${d === today() ? 'HOJE' : 'EM ' + esc(PV.dShort(d).toUpperCase())}</p><div class="big">${fmt(c.kcal)}<small>/ ${fmt(t.kcal)} kcal</small></div></div><div class="r"><p class="xs mut">restam</p><div class="num b" style="font-size:20px;color:${t.kcal - c.kcal >= 0 ? 'var(--acc)' : 'var(--warn)'}">${fmt(t.kcal - c.kcal)}</div></div></div>
${[['Proteína', c.p, t.p, 'var(--prot)', 'p'], ['Carboidrato', c.c, t.c, 'var(--carb)', 'c'], ['Gordura', c.f, t.f, 'var(--fat)', 'f'], ['Fibras', c.fib, t.fib, 'var(--acc)', 'fib']].map(m => `<div class="mt2 tap" data-a="gapSheet" data-v="${m[4]}" role="button"><div class="row sb xs"><span class="mut b">${m[0]}</span><span><b>${fmt(m[1])}</b><span class="mut"> / ${m[2]} g · faltam ${fmt(Math.max(0, m[2] - m[1]))} g</span></span></div>${PV.bar(m[1] / m[2], m[3], 6)}</div>`).join('')}<p class="xs mut mt2">Toque em um nutriente para ver o que comer para bater a meta.</p></div>
<div class="grid2 mt"><button class="btn" data-a="foodSearch">${ic('plus', 18)} Alimento</button><button class="btn" data-a="quickLog">${ic('edit', 18)} Fora de casa</button><button class="btn" data-a="copyYesterday">${ic('copy', 18)} Copiar ontem</button><button class="btn" data-a="photoMeal">${ic('camera', 18)} Foto (IA)</button><button class="btn" data-a="scanSheet" style="grid-column:1/-1">${ic('grid', 18)} Código de barras / rótulo</button></div>
${favs.length ? `<div class="sec"><h2>Favoritos</h2></div><div class="hs">${favs.filter(f => F[f]).map(f => `<button class="chip" data-a="qtySheet" data-v="${esc(f)}">${ic('star', 14)} ${esc(F[f].n)}</button>`).join('')}</div>` : ''}
${items.length ? order.filter(k => groups[k]).map(k => { const ml = meals.find(m => m.id === k); const tot = groups[k].reduce((a, it) => S.add(a, PV.itemMac(it)), S.zero()); return `<div class="card"><div class="ch"><h3>${esc(ml ? ml.n : 'Avulsos')}</h3><span class="xs mut">${fmt(tot.kcal)} kcal</span></div>${groups[k].map(it => { const m = PV.itemMac(it); return `<div class="li"><div class="f1"><div class="t sm">${esc(PV.foodName(it))}</div><div class="s">${it.g ? Math.round(it.g) + ' ' + ((F[it.f] && F[it.f].unit) || 'g') + ' · ' : ''}${esc(it.t || '')} · ${fmt(m.kcal)} kcal · P ${fmt(m.p)} C ${fmt(m.c)} G ${fmt(m.f)}${it.est ? ' · estimativa' : ''}</div></div><button class="ib s" data-a="delLog" data-v="${esc(it.id)}" aria-label="Remover">${ic('trash', 16)}</button></div>`; }).join('')}</div>`; }).join('')
      : `<div class="card empty">${ic('food', 28, 'acc')}<p class="mt2">Nada registrado hoje.</p><p class="xs mut">Marque as refeições do plano como feitas ou registre alimentos avulsos.</p></div>`}
<div class="sec"><h2>Meus alimentos e receitas</h2><button class="link" data-a="customFood">${ic('plus', 16)} Cadastrar</button></div>
<div class="card">${(core().customFoods || []).length ? core().customFoods.map(f => `<div class="li"><div class="f1"><div class="t sm">${esc(f.n)}</div><div class="s">por 100 g: ${fmt(f.kcal)} kcal · P ${fmt(f.p, 1)} · C ${fmt(f.c, 1)} · G ${fmt(f.f, 1)} · ${esc(f.src || '')}</div></div><button class="ib s" data-a="qtySheet" data-v="${esc(f.id)}" aria-label="Registrar">${ic('plus', 16)}</button><button class="ib s" data-a="delCustom" data-v="${esc(f.id)}" aria-label="Excluir">${ic('trash', 16)}</button></div>`).join('') : '<p class="sm mut">Cadastre produtos industrializados (pelo rótulo) ou monte receitas a partir de ingredientes.</p>'}<div class="row gap2 mt2"><button class="btn sm f1" data-a="customFood">Alimento pelo rótulo</button><button class="btn sm f1" data-a="recipe">Receita</button></div></div>
<button class="btn w mt2" data-a="scanSheet">${ic('grid', 16)} Cadastrar pelo código de barras ou foto do rótulo</button>`;
  };
  V.nutriEquiv = () => {
    const F = PV.F(), f = PV.form;
    const id = f.eqFood || 'arroz', g = +f.eqG || 100;
    const opts = Object.values(F).filter(x => !['veg', 'sup'].includes(x.grp)).sort((a, b) => (a.grp + a.n > b.grp + b.n ? 1 : -1));
    const subs = S.substitutes(id, g, F, { mode: ui.subMode, n: 12, exclude: core().exclude });
    return `<div class="card"><h3>Tabela de equivalências</h3><p class="sm mut mt2">Escolha um alimento e a quantidade. O app mostra quanto de cada alternativa equivale, pelo macronutriente principal (não pelo mesmo peso).</p>
<div class="fgrid mt"><label class="f full">Alimento<select data-c="eqSel">${opts.map(o => `<option value="${esc(o.id)}" ${o.id === id ? 'selected' : ''}>${esc(o.n)}</option>`).join('')}</select></label>
<label class="f full">Quantidade (${esc(F[id].unit || 'g')})<input type="number" inputmode="decimal" data-c="eqG" value="${g}"></label></div>
<div class="hs mt">${[['auto', 'Automático'], ['kcal', 'Calorias'], ['p', 'Proteína'], ['c', 'Carboidrato'], ['custo', 'Menor custo'], ['preparo', 'Mais fácil']].map(([k, l]) => `<button class="chip ${ui.subMode === k ? 'on' : ''}" data-a="subMode" data-v="${k}">${l}</button>`).join('')}</div></div>
<div class="card"><div class="b">${g} ${esc(F[id].unit || 'g')} de ${esc(F[id].n)} equivale a:</div><p class="xs mut">${PV.macLine(S.mac(F[id], g))}</p>
<table class="tbl mt2"><thead><tr><th>Alimento</th><th class="r">Qtd.</th><th class="r">kcal</th><th class="r">P/C/G</th></tr></thead><tbody>${subs.map(x => `<tr><td>${esc(F[x.f].n)}<div class="xs mut">${esc(S.qty(F[x.f], x.g).hm)}</div></td><td class="r b">${Math.round(x.g)} ${esc(F[x.f].unit || 'g')}</td><td class="r">${fmt(x.m.kcal)}</td><td class="r xs">${fmt(x.m.p)}/${fmt(x.m.c)}/${fmt(x.m.f)}</td></tr>`).join('')}</tbody></table></div>`;
  };
  V.nutriMetas = () => {
    const t = PV.targets(), gi = PV.goalInfo(), p = prof(), wg = PV.waterGoal(today());
    return `<div class="card glow"><p class="xs mut b">FASE ATUAL ${p.goalMode === 'auto' ? '· DEFINIDA PELO APP' : '· ESCOLHIDA POR VOCÊ'}</p><h2 class="mt2">${esc(D.GOALS[gi.goal].n)}</h2><p class="sm mut mt2">${esc(gi.why)}</p><button class="btn sm mt" data-a="go" data-v="perfil">${ic('edit', 16)} Ajustar objetivo e dados</button></div>
<div class="card"><h3>Suas metas diárias</h3><div class="grid2 mt">${[['Calorias', fmt(t.kcal) + ' kcal'], ['Proteína', t.p + ' g'], ['Carboidratos', t.c + ' g'], ['Gorduras', t.f + ' g'], ['Fibras', t.fib + ' g'], ['Água', fmt(wg.ml / 1000, 1) + ' L']].map(x => `<div class="tile"><div class="lbl">${x[0]}</div><div class="num">${x[1]}</div></div>`).join('')}</div>
<div class="grid3 mt2"><div class="tile"><div class="lbl">TMB</div><div class="num" style="font-size:16px">${fmt(t.bmr)}</div></div><div class="tile"><div class="lbl">TDEE</div><div class="num" style="font-size:16px">${fmt(t.tdee)}</div></div><div class="tile"><div class="lbl">Fator</div><div class="num" style="font-size:16px">${fmt(t.factor, 3)}</div></div></div></div>
<div class="card"><h3>Como calculamos</h3><ul class="dots sm mt2">${t.explain.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="note mt2">São estimativas. O ajuste fino vem das suas pesagens e check-ins semanais: o app só sugere mudanças com base em tendências e sempre pede sua aprovação.</p></div>
<div class="card"><div class="ch"><h3>Refeições do dia</h3></div><p class="sm mut">Ative as refeições que cabem na sua rotina e ajuste os horários. As quantidades são redistribuídas automaticamente.</p>
${PV.mealsCfg().map(m => `<div class="tog"><div class="f1"><b class="sm">${esc(m.n)}</b></div><input type="time" class="in" style="width:118px;margin:0" value="${esc(m.t)}" data-c="mealTime" data-k="${m.id}"><button class="sw ${m.on ? 'on' : ''}" data-a="mealToggle" data-v="${m.id}" aria-label="Ativar ${esc(m.n)}"></button></div>`).join('')}</div>
<div class="card"><div class="ch"><h3>Não consumo</h3></div><p class="sm mut">Alimentos marcados nunca entram no plano nem nas substituições.</p><div class="chips mt2">${D.FOODS.map(f => `<button class="chip ${(core().exclude || []).includes(f.id) ? 'on' : ''}" data-a="togList" data-v="exclude|${f.id}">${esc(f.n.split(' (')[0])}</button>`).join('')}</div></div>
<div class="card"><div class="ch"><h3>Tenho em casa</h3></div><p class="sm mut">Usado no filtro “só o que tenho em casa” e pelo AI Coach para sugerir refeições.</p><div class="chips mt2">${D.FOODS.map(f => `<button class="chip ${(core().pantry || []).includes(f.id) ? 'on' : ''}" data-a="togList" data-v="pantry|${f.id}">${esc(f.n.split(' (')[0])}</button>`).join('')}</div></div>`;
  };
  /* Lista de compras a partir do SEU cardápio: Opção 1, 2 ou 3 (o cardápio inteiro daquela opção, todos os dias)
     ou "Revezar" (1, 2 e 3 em dias alternados). Usa as mesmas metas, exclusões, suplementos e ajustes de saúde da dieta. */
  PV.planVariant = v => {
    const hd = PV.healthDiet(), mealsCfg = PV.mealsCfg(), variant = {};
    mealsCfg.forEach(m => { variant[m.id] = v; });
    return S.buildDay(PV.targets(), { meals: mealsCfg, variant, overrides: {}, exclude: core().exclude, supps: core().supps, prefer: hd.prefer, extra: hd.extra }, PV.F());
  };
  PV.shopOpt = () => (ui.shopOpt != null ? ui.shopOpt : String(core().settings.variant || 0));
  PV.shopPlans = opt => (opt === 'mix' ? [0, 1, 2].map(PV.planVariant) : [PV.planVariant(+opt)]);
  PV.shopList = (n, opt) => S.shoppingFor(PV.shopPlans(opt || PV.shopOpt()), PV.F(), n);
  P.compras = embedded => {
    const F = PV.F(), n = ui.shopDays || 7;
    const list = PV.shopList(n), chk = core().shopChecked || {};
    const total = list.reduce((s, x) => s + x.cost, 0), perDay = total / n;
    const byG = {};
    list.forEach(x => { (byG[F[x.f].grp] = byG[F[x.f].grp] || []).push(x); });
    const mine = list.filter(x => F[x.f].prMine).length;
    const sp = S.spendStats(core().purchases);
    const purch = (core().purchases || []).slice().sort((a, b) => (a.d < b.d ? 1 : -1));
    const per = v => [[1, 'Dia'], [7, 'Semana'], [15, '15 dias'], [30, 'Mês']].map(([k, l]) => `<div class="tile c ${k === n ? 'on' : ''}"><div class="lbl">${l}</div><div class="b sm">${PV.brl(v * k)}</div></div>`).join('');
    const opt = PV.shopOpt(), defV = core().settings.variant || 0;
    const optCost = o => S.shoppingFor(PV.shopPlans(o), F, 1).reduce((a, x) => a + x.cost, 0);
    const plans = PV.shopPlans(opt);
    const menu = `<details class="card"><summary class="row sb" style="cursor:pointer;list-style:none"><b class="sm">${ic('food', 15)} Ver o cardápio ${opt === 'mix' ? 'das 3 opções' : 'da opção ' + (+opt + 1)}</b>${ic('right', 15)}</summary>${plans.map((pl, pi) => `${plans.length > 1 ? `<p class="xs mut b mt">OPÇÃO ${pi + 1}</p>` : ''}${pl.meals.map(m => `<p class="sm mt2"><b>${esc(m.n)}</b> <span class="xs mut">${esc(m.tplName || '')}</span><br><span class="xs">${m.items.filter(it => !it.sup).map(it => esc((F[it.f] || {}).n ? F[it.f].n.split(' (')[0] : it.f) + ' ' + Math.round(it.g) + ' ' + esc((F[it.f] || {}).unit || 'g')).join(' · ')}</span></p>`).join('')}`).join('')}<p class="xs mut mt2">É o mesmo cardápio da aba Nutrição → Plano (Opção ${opt === 'mix' ? '1, 2 e 3' : +opt + 1}), com as suas metas, o que você não come e os ajustes da Central Saúde.</p></details>`;
    const body = `<p class="xs mut b">MONTAR A LISTA COM</p><div class="optgrid mt2">${['0', '1', '2', 'mix'].map(o => `<button class="tile c ${opt === o ? 'on' : ''}" data-a="shopOpt" data-v="${o}"><div class="b sm">${o === 'mix' ? 'Revezar 1·2·3' : 'Opção ' + (+o + 1)}</div><div class="xs mut">${PV.brl(optCost(o))}/dia</div>${o !== 'mix' && +o === defV ? '<div class="xs" style="color:var(--acc)">seu padrão</div>' : ''}</button>`).join('')}</div>
<p class="xs mut mt2">${opt === 'mix' ? 'Para quem varia: compra para comer a opção 1, 2 e 3 em dias alternados.' : `Compra para comer o cardápio da <b>opção ${+opt + 1}</b> todos os dias.`} Troque a opção quando quiser variar a semana.</p>
${menu}
<div class="seg mb mt">${[[7, 'Semanal'], [15, 'Quinzenal'], [30, 'Mensal']].map(([v, l]) => `<button class="${n === v ? 'on' : ''}" data-a="shopDays" data-v="${v}">${l}</button>`).join('')}</div>
<div class="card glow"><p class="xs mut b">CUSTO DA SUA DIETA</p><div class="row sb mt2"><div><div class="big">${PV.brl(perDay)}</div><p class="xs mut">por dia</p></div><div class="r"><div class="b">${PV.brl(total)}</div><p class="xs mut">compra ${n === 7 ? 'semanal' : n === 15 ? 'quinzenal' : 'mensal'}</p></div></div>
<div class="grid4 mt">${per(perDay)}</div>
<p class="xs mut mt2">${mine ? `${mine} de ${list.length} itens com o preço que você pagou; o resto com preço médio estimado.` : 'Com preços médios estimados. Toque no preço de um item para colocar o valor que você pagou e a conta fica com os seus preços.'}${PV.healthDiet().used.length ? ' Já inclui os ajustes da Central Saúde.' : ''} Suplementos não entram.</p>
<div class="row gap2 mt"><button class="btn sm" data-a="copyShop">${ic('copy', 16)} Copiar lista</button><button class="btn sm ghost" data-a="clearShop">Desmarcar tudo</button></div></div>
<div class="card"><div class="ch">${ic('cart')}<h3>Gasto real no mercado</h3></div>${sp ? `<p class="sm mt2">Pelas suas ${sp.n} compra(s) registradas (${PV.brl(sp.tot)} para ${sp.days} dias):</p><div class="grid4 mt2">${per(sp.day)}</div><p class="xs mt2 ${sp.day > perDay * 1.1 ? 'dn' : sp.day < perDay * 0.9 ? 'up' : 'mut'}">${sp.day > perDay * 1.1 ? 'Você está gastando ' + PV.brl(sp.day - perDay) + ' por dia acima do estimado pela dieta (pode incluir itens fora da lista).' : sp.day < perDay * 0.9 ? 'Você está gastando ' + PV.brl(perDay - sp.day) + ' por dia abaixo do estimado.' : 'Bem perto do custo estimado da dieta.'}</p>` : '<p class="sm mut mt2">Registre o valor total de cada ida ao mercado e para quantos dias ela dura. O app calcula quanto você gasta de verdade por dia, semana, 15 dias e mês.</p>'}
<button class="btn pri sm mt" data-a="purchaseSheet">${ic('plus', 15)} Registrar compra</button>
${purch.length ? `<div class="mt2">${purch.slice(0, 8).map(p => `<div class="li"><div class="f1"><div class="t sm">${PV.brl(+p.v)} · ${p.dias} dias</div><div class="s">${esc(PV.dShort(p.d))}${p.note ? ' · ' + esc(p.note) : ''} · ${PV.brl(p.v / p.dias)}/dia</div></div><button class="ib s" data-a="purchaseDel" data-v="${esc(p.id)}" aria-label="Excluir compra">${ic('trash', 15)}</button></div>`).join('')}</div>` : ''}</div>
${Object.keys(byG).map(g => `<div class="card"><div class="ch"><h3>${esc(D.GROUPS[g] || g)}</h3><span class="xs mut">${PV.brl(byG[g].reduce((a, x) => a + x.cost, 0))}</span></div>${byG[g].map(x => { const f = F[x.f]; const buy = S.buyUnit(f, x.raw || x.g); return `<div class="li w"><button class="dot" style="${chk[x.f] ? 'background:var(--acc);color:#03130d' : ''}" data-a="shopChk" data-v="${x.f}" aria-label="Marcar como comprado">${chk[x.f] ? ic('check', 14) : ''}</button><div class="f1" data-a="shopChk" data-v="${x.f}" style="cursor:pointer"><div class="t sm" style="${chk[x.f] ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(f.n.replace(/ cozid[oa]/, ''))}</div><div class="s">Comprar: <b>${esc(buy)}</b>${x.raw ? ' cru · rende ≈ ' + esc(S.buyUnit(f, x.g)) + ' cozido' : ''}</div></div><button class="pricebtn ${f.prMine ? 'mine' : ''}" data-a="priceSheet" data-v="${x.f}">${f.pr ? PV.brl(x.cost) : 'R$ ?'}<span>${f.prMine ? 'seu preço' : 'estimado'}</span></button></div>`; }).join('')}</div>`).join('')}
<p class="note">Arroz, feijão e lentilha: quantidade crua aproximada (rendem ~2,5x cozidos). As quantidades saem do cardápio escolhido acima, multiplicado pelos dias do período.</p>`;
    return embedded ? body : PV.head('Lista de compras', 'Gerada do seu cardápio') + body;
  };
  A.priceSheet = id => {
    const f = PV.F()[id]; if (!f) return;
    const unit = f.id === 'ovo' ? 'duzia' : ['pao_frances', 'atum'].includes(f.id) ? 'un' : f.unit === 'ml' ? 'L' : 'kg';
    PV.form = { pv: '', pq: 1, pu: unit, _pid: id };
    const units = [['kg', 'kg'], ['g', 'gramas'], ['L', 'litro(s)'], ['ml', 'ml'], ['un', 'unidade(s)' + (S.UNIT_G[f.id] || (f.hm && f.hm[1]) ? ' de ' + (S.UNIT_G[f.id] || f.hm[1]) + ' g' : '')]].concat(f.id === 'ovo' ? [['duzia', 'dúzia(s)']] : []);
    PV.sheet('Preço: ' + f.n.replace(/ cozid[oa]/, ''), `<p class="sm mut">Coloque quanto você pagou no mercado. O app converte para o custo por dia da sua dieta${S.RAW[id] ? ' (aqui o preço é do produto cru; o app converte para o cozido do cardápio)' : ''}.</p>
<div class="fgrid mt">${PV.fi('pv', 'Valor pago (R$)', '', 'text', 'inputmode="decimal" placeholder="ex.: 32,90"')}${PV.fi('pq', 'Quantidade', 1, 'text', 'inputmode="decimal"')}<div class="full">${PV.fs('pu', 'Unidade', unit, units)}</div></div>
<p class="xs mut mt2">Agora: ${f.prMine ? 'seu preço de ' + esc(PV.dShort(f.prMine.d)) + ' · ' : 'preço médio estimado · '}${PV.brl(f.pr * (S.RAW[id] || 1))}/${f.unit === 'ml' ? 'L' : 'kg'}${S.RAW[id] ? ' cru' : ''}</p>
<div class="row gap mt">${f.prMine ? `<button class="btn ghost" data-a="priceClear" data-v="${esc(id)}">Usar estimado</button>` : ''}<button class="btn pri f1" data-a="priceSave">Salvar preço</button></div>`);
  };
  A.priceSave = () => {
    const f = PV.form, food = PV.F()[f._pid];
    const rkg = S.priceToRkg(food, String(f.pv).replace(',', '.'), String(f.pq).replace(',', '.'), f.pu);
    if (!rkg || rkg > 2000) { PV.toast('Confira o valor e a quantidade', 'bad'); return; }
    St.mut('core', c => { c.prices = c.prices || {}; c.prices[f._pid] = { rkg: Math.round(rkg * 100) / 100, d: today(), paid: +String(f.pv).replace(',', '.'), qty: +String(f.pq).replace(',', '.'), unit: f.pu }; });
    PV.closeSheet(); PV.toast('Preço salvo: a conta da dieta foi atualizada'); PV.render();
  };
  A.priceClear = id => { St.mut('core', c => { if (c.prices) delete c.prices[id]; }); PV.closeSheet(); PV.render(); };
  A.purchaseSheet = () => {
    PV.form = { cd: today(), cv: '', cdias: ui.shopDays || 7, cn: '' };
    PV.sheet('Registrar compra', `<div class="fgrid">${PV.fi('cv', 'Valor total (R$)', '', 'text', 'inputmode="decimal" placeholder="ex.: 245,80"')}${PV.fi('cd', 'Data', today(), 'date', `max="${today()}"`)}${PV.fs('cdias', 'Essa compra dura quantos dias?', PV.form.cdias, [[3, '3 dias'], [5, '5 dias'], [7, '7 dias (semana)'], [10, '10 dias'], [15, '15 dias'], [30, '30 dias (mês)']])}${PV.fi('cn', 'Onde / observação (opcional)', '')}</div><button class="btn pri w mt" data-a="purchaseSave">Salvar</button><p class="xs mut mt2">Dica: registre só o que é da dieta para comparar com o custo estimado.</p>`);
  };
  A.purchaseSave = () => {
    const f = PV.form, v = +String(f.cv).replace(',', '.'), dias = +f.cdias;
    if (!(v > 0) || v > 100000) { PV.toast('Informe o valor da compra', 'bad'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.cd || '') || f.cd > today()) { PV.toast('Data inválida', 'bad'); return; }
    St.mut('core', c => { c.purchases = (c.purchases || []).concat({ id: PV.uid(), d: f.cd, v: Math.round(v * 100) / 100, dias, note: String(f.cn || '').slice(0, 40) }).slice(-120); });
    PV.closeSheet(); PV.toast('Compra registrada'); PV.render();
  };
  A.purchaseDel = id => PV.confirm('Excluir compra?', 'Ela sai da média de gasto.', 'Excluir', () => { St.mut('core', c => { c.purchases = (c.purchases || []).filter(x => x.id !== id); }); PV.render(); }, true);
  A.shopDays = v => { ui.shopDays = +v; PV.render(); };

  A.vdayShift = v => { const n = S.addDays(PV.vday(), +v); ui.vday = n > today() ? null : n; PV.render(); };
  A.vdayToday = () => { ui.vday = null; PV.render(); };
  C.vday = v => { if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { ui.vday = v >= today() ? null : v; PV.render(); } };
  /* ---------- Ações: nutrição ---------- */
  A.markMeal = id => {
    const d = PV.vday(), m = PV.plan(d).meals.find(x => x.id === id); if (!m) return;
    const suppIds = m.items.filter(it => it.sup).map(it => it.f.slice(4));
    const newly = suppIds.filter(sid => !(St.day(d).supp || {})[sid]);
    St.mutDay(d, day => {
      day.log = (day.log || []).filter(x => !(x.fromPlan && x.meal === id) && !(x.suppId && suppIds.includes(x.suppId)));
      m.items.forEach(it => day.log.push({ id: PV.uid(), meal: id, f: it.f, g: it.g, t: PV.now(), fromPlan: 1, suppId: it.sup ? it.f.slice(4) : undefined }));
      day.done = day.done || {}; day.done[id] = true;
      day.supp = day.supp || {}; suppIds.forEach(sid => { day.supp[sid] = true; });
    });
    if (newly.length) St.mut('core', c => { (c.supps || []).forEach(x => { if (newly.includes(x.id) && x.stock !== '' && x.stock != null) x.stock = Math.max(0, +x.stock - 1); }); });
    PV.haptic(); PV.toast(m.n + ' registrada'); PV.render();
  };
  A.unmarkMeal = id => { St.mutDay(PV.vday(), day => { day.log = (day.log || []).filter(x => !(x.fromPlan && x.meal === id)); if (day.done) delete day.done[id]; }); PV.render(); };
  A.dayVariant = v => { St.mutDay(PV.vday(), day => { day.variantAll = +v; day.variant = {}; day.overrides = {}; }); PV.render(); };
  A.resetMeal = id => { St.mutDay(PV.vday(), day => { if (day.overrides) delete day.overrides[id]; if (day.variant) delete day.variant[id]; }); PV.render(); };
  A.mealSwap = id => {
    const d = PV.vday(), plan = PV.plan(d), m = plan.meals.find(x => x.id === id); if (!m) return;
    const F = PV.F(), tpls = D.TEMPLATES[id] || [];
    const supps = (core().supps || []).filter(s => s.diet && s.meal === id).map(s => ({ f: 'sup:' + s.id, g: +s.dose || 1 }));
    const opts = tpls.map((tpl, i) => ({ i, tpl, r: S.solveTemplate(tpl, m.target, F, { exclude: new Set(core().exclude), suppItems: supps }) }));
    PV.sheet('Trocar ' + m.n, `<p class="sm mut">Opções ajustadas para a meta desta refeição (${fmt(m.target.kcal)} kcal · P ${fmt(m.target.p)} g). O restante do dia é recalculado.</p>
${opts.map(o => `<button class="card tap" style="width:100%;text-align:left;margin-top:10px;${o.i === m.vi && !m.override ? 'border-color:var(--acc)' : ''}" data-a="pickMeal" data-v="${id}|${o.i}"><div class="row sb"><b>${esc(o.tpl.n)}</b>${o.i === m.vi && !m.override ? '<span class="pill">atual</span>' : ''}</div><p class="xs mut mt2">${o.r.items.map(i => esc(F[i.f].n.split(' (')[0]) + ' ' + Math.round(i.g) + (F[i.f].unit || 'g')).join(' · ')}</p>${PV.macLine(o.r.tot)}</button>`).join('')}`, { tall: true });
  };
  A.pickMeal = v => { const [id, i] = v.split('|'); St.mutDay(PV.vday(), day => { day.variant = day.variant || {}; day.variant[id] = +i; if (day.overrides) delete day.overrides[id]; }); PV.closeSheet(); PV.toast('Refeição trocada e dia recalculado'); PV.render(); };
  A.subItem = v => {
    const [mid, idx] = v.split('|');
    ui.subCtx = { mid, idx: +idx };
    const m = PV.plan(PV.vday()).meals.find(x => x.id === mid), it = m.items[+idx], F = PV.F();
    PV.sheet('Não quero comer isso hoje', `<div id="subBody">${PV.subBody(it, F)}</div>`, { tall: true });
  };
  PV.subBody = (it, F) => {
    const subs = S.substitutes(it.f, it.g, F, { mode: ui.subMode, exclude: core().exclude, pantry: core().pantry, pantryOnly: ui.pantryOnly, n: 8 });
    return `<div class="tile"><div class="b">${esc(F[it.f].n)} · ${Math.round(it.g)} ${esc(F[it.f].unit || 'g')}</div>${PV.macLine(S.mac(F[it.f], it.g))}</div>
<p class="xs mut b mt">EQUIVALÊNCIA POR</p><div class="hs mt2">${[['auto', 'Automático'], ['kcal', 'Calorias'], ['p', 'Proteína'], ['c', 'Carboidrato'], ['custo', 'Menor custo'], ['preparo', 'Mais fácil']].map(([k, l]) => `<button class="chip ${ui.subMode === k ? 'on' : ''}" data-a="subMode" data-v="${k}">${l}</button>`).join('')}</div>
<div class="tog"><span class="sm b">Só o que tenho em casa</span><button class="sw ${ui.pantryOnly ? 'on' : ''}" data-a="pantryOnly" aria-label="Só o que tenho em casa"></button></div>
<button class="btn sm w mt2" data-a="scanSheet" data-v="sub">${ic('grid', 15)} Usar um produto (código de barras ou rótulo)</button>
${subs.length ? subs.map(x => { const f = F[x.f]; return `<button class="card tap" style="width:100%;text-align:left;margin-top:8px" data-a="pickSub" data-v="${esc(x.f)}|${x.g}"><div class="row sb"><b>${esc(f.n)}</b><span class="pill">${Math.round(x.g)} ${esc(f.unit || 'g')}</span></div><p class="xs mut">${esc(S.qty(f, x.g).hm)}${x.cost ? ' · ≈ ' + PV.brl(x.cost) : ''}${x.home ? ' · tenho em casa' : ''}</p>${PV.macLine(x.m)}<p class="xs mt2 ${Math.abs(x.diff.kcal) > 40 ? 'dn' : 'mut'}">Diferença: ${x.diff.kcal > 0 ? '+' : ''}${fmt(x.diff.kcal)} kcal · P ${x.diff.p > 0 ? '+' : ''}${fmt(x.diff.p, 1)} · C ${x.diff.c > 0 ? '+' : ''}${fmt(x.diff.c, 1)} · G ${x.diff.f > 0 ? '+' : ''}${fmt(x.diff.f, 1)}</p></button>`; }).join('')
      : `<div class="empty">Nenhuma alternativa com esses filtros.${ui.pantryOnly ? ' Atualize “Tenho em casa” em Nutrição → Metas.' : ''}</div>`}`;
  };
  A.subMode = v => { ui.subMode = v; if (PV.$('#subBody')) { const m = PV.plan(PV.vday()).meals.find(x => x.id === ui.subCtx.mid); PV.$('#subBody').innerHTML = PV.subBody(m.items[ui.subCtx.idx], PV.F()); } else PV.render(); };
  A.pantryOnly = () => { ui.pantryOnly = !ui.pantryOnly; A.subMode(ui.subMode); };
  /* Troca com calculadora: quantidade exata do substituto + a refeição reajustada para manter a dieta */
  A.pickSub = v => {
    const [f, g] = v.split('|'), { mid, idx } = ui.subCtx;
    const m = PV.plan(PV.vday()).meals.find(x => x.id === mid); if (!m) return;
    PV.form = { _sub: 1, sf: f, sg: +g, sAdj: true, mid, idx };
    PV.sheet('Trocar ' + (PV.F()[m.items[idx].f] || {}).n, `<div id="subPrev">${PV.subPreview()}</div>`, { tall: true });
  };
  PV.subPreview = () => {
    const f = PV.form, F = PV.F(), m = PV.plan(PV.vday()).meals.find(x => x.id === f.mid); if (!m) return '';
    const old = m.items[f.idx], nf = F[f.sf];
    const items0 = m.items.map((it, i) => (i === f.idx ? { f: f.sf, g: +f.sg || 0 } : { f: it.f, g: it.g, sup: it.sup }));
    const items = f.sAdj ? S.rebalanceMeal(items0, [f.idx], m.target, F) : items0;
    f._items = items;
    const tot = items.reduce((a, it) => S.add(a, S.mac(F[it.f], it.g)), S.zero()), t = m.target;
    const ch = m.items.map((it, i) => { if (i === f.idx) return null; const n = items.find(x => x.f === it.f); const g1 = n ? n.g : 0; return Math.abs(g1 - it.g) >= 5 ? { f: it.f, from: it.g, to: g1 } : null; }).filter(Boolean);
    const chip = k => { const dd = tot[k] - (t[k] || 0), tol = k === 'kcal' ? Math.max(40, t.kcal * 0.08) : Math.max(4, t[k] * 0.1); return `<span class="chk ${Math.abs(dd) <= tol ? 'ok' : dd > 0 ? 'over' : 'under'}">${k === 'kcal' ? 'kcal' : k === 'p' ? 'P' : k === 'c' ? 'C' : 'G'} ${fmt(tot[k])}/${fmt(t[k])}${Math.abs(dd) <= tol ? ' ✓' : ' ' + (dd > 0 ? '+' : '') + fmt(dd)}</span>`; };
    const q = S.qty(nf, +f.sg || 0);
    return `<div class="tile"><p class="xs mut">Sai</p><b>${esc(F[old.f].n)} · ${Math.round(old.g)} ${esc(F[old.f].unit || 'g')}</b></div>
<div class="tile mt2" style="border-color:var(--acc)"><p class="xs mut">Entra — quantidade exata para substituir</p><div class="row gap mt2"><b class="f1">${esc(nf.n)}</b><input class="in" style="width:96px;margin:0;text-align:center;font-weight:700" type="number" inputmode="decimal" value="${esc(f.sg)}" data-c="subG" aria-label="Gramas"><span class="sm">${esc(nf.unit || 'g')}</span></div><p class="xs mut mt2">${esc(q.hm || '')}${q.hm ? ' · ' : ''}você pode mudar a quantidade se for comer mais ou menos</p></div>
<div class="tog mt"><div><b class="sm">Ajustar o resto da refeição</b><p class="xs mut">Recalcula os outros itens para a refeição continuar dentro da dieta.</p></div><button class="sw ${f.sAdj ? 'on' : ''}" data-a="subAdj" aria-label="Ajustar o resto da refeição"></button></div>
${f.sAdj && ch.length ? `<p class="xs mut b mt">O QUE MUDA NA REFEIÇÃO</p>${ch.map(c => `<p class="sm mt2">${esc(F[c.f].n)}: ${Math.round(c.from)} → <b>${Math.round(c.to)} ${esc(F[c.f].unit || 'g')}</b></p>`).join('')}` : ''}
<p class="xs mut mt">Refeição depois da troca × meta da refeição:</p><div class="chks mt2">${chip('p')}${chip('c')}${chip('f')}${chip('kcal')}</div>
<p class="xs mut mt2">${f.sAdj ? 'O que sobrar ou faltar é compensado nas outras refeições do dia.' : 'Sem ajuste: a diferença é compensada nas outras refeições do dia.'}</p>
<button class="btn pri w mt" data-a="subConfirm">${ic('check', 16)} Confirmar troca</button>`;
  };
  C.subG = v => { PV.form.sg = Math.max(0, Math.min(2000, +String(v).replace(',', '.') || 0)); clearTimeout(ui._sg); ui._sg = setTimeout(() => { const b = PV.$('#subPrev'); if (b) { b.innerHTML = PV.subPreview(); const n = b.querySelector('[data-c="subG"]'); if (n) { n.focus(); } } }, 500); };
  A.subAdj = () => { PV.form.sAdj = !PV.form.sAdj; const b = PV.$('#subPrev'); if (b) b.innerHTML = PV.subPreview(); };
  A.subConfirm = () => {
    const f = PV.form; if (!(+f.sg > 0)) { PV.toast('Informe a quantidade', 'bad'); return; }
    PV.subPreview();
    const items = (f._items || []).filter(x => !x.sup).map(x => ({ f: x.f, g: x.g }));
    St.mutDay(PV.vday(), day => { day.overrides = day.overrides || {}; day.overrides[f.mid] = items; });
    PV.closeSheet(); PV.toast('Troca feita. A refeição e o dia foram recalculados.'); PV.render();
  };
  C.eqSel = v => { PV.form.eqFood = v; PV.render(); };
  C.eqG = v => { PV.form.eqG = v; clearTimeout(ui._eq); ui._eq = setTimeout(PV.render, 500); };
  A.mealToggle = id => { St.mut('core', c => { const cur = PV.mealsCfg(); c.settings.meals = cur.map(m => ({ id: m.id, on: m.id === id ? !m.on : m.on, t: m.t })); if (!c.settings.meals.some(m => m.on)) c.settings.meals[0].on = true; }); PV.render(); };
  C.mealTime = (v, el) => { St.mut('core', c => { const cur = PV.mealsCfg(); c.settings.meals = cur.map(m => ({ id: m.id, on: m.on, t: m.id === el.dataset.k ? v : m.t, tFixed: m.id === el.dataset.k ? true : undefined })); }); PV.render(); };
  A.togList = v => { const [k, id] = v.split('|'); St.mut('core', c => { c[k] = c[k] || []; c[k] = c[k].includes(id) ? c[k].filter(x => x !== id) : c[k].concat(id); }); PV.render(); };
  A.shopChk = id => { St.mut('core', c => { c.shopChecked = c.shopChecked || {}; c.shopChecked[id] = !c.shopChecked[id]; }); PV.render(); };
  A.shopOpt = o => { ui.shopOpt = o; PV.render(); };
  A.clearShop = () => { St.mut('core', c => { c.shopChecked = {}; }); PV.render(); };
  A.copyShop = () => {
    const F = PV.F(), n = ui.shopDays || 7, list = PV.shopList(n);
    const txt = `Lista de compras ${n === 7 ? 'semanal' : n === 15 ? 'quinzenal' : 'mensal'} — ${PV.shopOpt() === 'mix' ? 'revezando as opções 1, 2 e 3' : 'cardápio opção ' + (+PV.shopOpt() + 1)} — PV FIT AI\n` + list.map(x => `- ${F[x.f].n.replace(/ cozid[oa]/, '')}: ${S.buyUnit(F[x.f], x.raw || x.g)}${x.raw ? ' (cru)' : ''}${F[x.f].pr ? ' · ' + PV.brl(x.cost) : ''}`).join('\n') + `\nTotal estimado: ${PV.brl(list.reduce((a, x) => a + x.cost, 0))}`;
    PV.copy(txt);
  };
  PV.copy = txt => { try { navigator.clipboard.writeText(txt).then(() => PV.toast('Copiado'), () => PV.showText(txt)); } catch (e) { PV.showText(txt); } };
  PV.showText = txt => PV.sheet('Copie o texto', `<textarea class="in" style="min-height:300px" readonly>${esc(txt)}</textarea>`);

  /* Diário */
  A.foodSearch = () => {
    PV.sheet('Registrar alimento', `<input class="in" id="fq" placeholder="Buscar alimento (ex.: arroz, frango)" data-c="fsearch" autocomplete="off"><div id="fres" class="mt2">${PV.foodResults('')}</div>`, { tall: true, onMount: el => setTimeout(() => { const i = el.querySelector('#fq'); i && i.focus(); }, 250) });
  };
  PV.foodResults = q => {
    const F = PV.F(), norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const qq = norm(q.trim());
    const hist = {};
    Object.values(St.allDays()).forEach(d => (d.log || []).forEach(it => { if (it.f) hist[it.f] = (hist[it.f] || 0) + 1; }));
    let list = Object.values(F).filter(f => !qq || norm(f.n).includes(qq));
    list.sort((a, b) => (hist[b.id] || 0) - (hist[a.id] || 0) || (a.n > b.n ? 1 : -1));
    return list.slice(0, 40).map(f => `<button class="li" style="width:100%;text-align:left" data-a="qtySheet" data-v="${esc(f.id)}"><div class="f1"><div class="t sm">${esc(f.n)}</div><div class="s">${esc(D.GROUPS[f.grp] || '')} · 100 ${esc(f.unit || 'g')}: ${fmt(f.kcal)} kcal · P ${fmt(f.p, 1)} · C ${fmt(f.c, 1)} · G ${fmt(f.f, 1)}${hist[f.id] ? ' · usado ' + hist[f.id] + 'x' : ''}</div></div>${ic('plus', 18, 'acc')}</button>`).join('') || '<div class="empty">Nada encontrado. Cadastre em Diário → Meus alimentos.</div>';
  };
  C.fsearch = v => { const r = PV.$('#fres'); if (r) r.innerHTML = PV.foodResults(v); };
  PV.nearestMeal = () => { const now = PV.now(), ms = PV.mealsCfg().filter(m => m.on); let best = ms[0]; ms.forEach(m => { if (m.t <= now) best = m; }); return best ? best.id : 'avulso'; };
  A.qtySheet = id => {
    const F = PV.F(), f = F[id]; if (!f) return;
    const g0 = f.hm ? f.hm[1] : 100;
    PV.form = { qf: id, qg: g0, qmeal: PV.nearestMeal(), qt: PV.now() };
    const fav = (core().favorites || []).includes(id);
    PV.sheet(f.n, `<p class="xs mut">${esc(f.src || '')} · por 100 ${esc(f.unit || 'g')}: ${fmt(f.kcal)} kcal · P ${fmt(f.p, 1)} · C ${fmt(f.c, 1)} · G ${fmt(f.f, 1)} · Fib ${fmt(f.fib || 0, 1)}</p>
<div class="fgrid mt"><label class="f">Quantidade (${esc(f.unit || 'g')})<input id="qg" type="number" inputmode="decimal" data-c="qg" value="${g0}"></label>${PV.fi('qt', 'Horário', PV.form.qt, 'time')}
<div class="full">${PV.fs('qmeal', 'Refeição', PV.form.qmeal, PV.mealsCfg().map(m => [m.id, m.n]).concat([['avulso', 'Avulso']]))}</div></div>
${f.hm ? `<div class="chips mt2">${[0.5, 1, 2, 3].map(n => `<button class="chip" data-a="qhm" data-v="${n * f.hm[1]}">${String(n).replace('.', ',')} ${esc(f.hm[0])}</button>`).join('')}</div>` : ''}
<div class="tile mt" id="qprev">${PV.macLine(S.mac(f, g0))}</div>
<div class="row gap mt"><button class="btn ${fav ? 'pri' : ''}" data-a="favToggle" data-v="${esc(id)}" aria-label="Favorito">${ic('star', 18)}</button><button class="btn pri f1" data-a="logFood">Adicionar ao diário</button></div>`);
  };
  C.qg = v => { PV.form.qg = v; const p = PV.$('#qprev'); if (p) p.innerHTML = PV.macLine(S.mac(PV.F()[PV.form.qf], +v)); };
  A.qhm = v => { const i = PV.$('#qg'); if (i) { i.value = Math.round(+v); C.qg(i.value); } };
  A.favToggle = id => { St.mut('core', c => { c.favorites = c.favorites || []; c.favorites = c.favorites.includes(id) ? c.favorites.filter(x => x !== id) : c.favorites.concat(id); }); PV.toast((core().favorites || []).includes(id) ? 'Adicionado aos favoritos' : 'Removido dos favoritos'); };
  A.logFood = () => {
    const f = PV.form; const g = +f.qg;
    if (!(g > 0) || g > 5000) { PV.toast('Informe uma quantidade válida', 'bad'); return; }
    St.mutDay(PV.vday(), day => { day.log = day.log || []; day.log.push({ id: PV.uid(), meal: f.qmeal, f: f.qf, g, t: f.qt || PV.now() }); });
    if (String(f.qf).startsWith('sup:')) A.suppTaken(f.qf.slice(4), true);
    PV.closeSheet(); PV.toast('Registrado'); PV.haptic(); PV.render();
  };
  A.delLog = id => { St.mutDay(PV.vday(), day => { day.log = (day.log || []).filter(x => x.id !== id); }); PV.render(); };
  A.copyYesterday = () => {
    const y = St.day(S.addDays(PV.vday(), -1));
    if (!(y.log || []).length) { PV.toast('Nenhum registro ontem'); return; }
    St.mutDay(PV.vday(), day => { day.log = (day.log || []).concat(y.log.map(x => Object.assign({}, x, { id: PV.uid(), fromPlan: 0 }))); });
    PV.toast(y.log.length + ' itens copiados de ontem'); PV.render();
  };
  A.quickLog = () => {
    PV.form = { qn: '', qk: '', qp: '', qc: '', qfat: '', qmeal: PV.nearestMeal() };
    PV.sheet('Refeição fora de casa', `<p class="sm mut">Registre pelo rótulo ou pela sua melhor estimativa da porção inteira.</p><div class="fgrid mt"><div class="full">${PV.fi('qn', 'Descrição', '', 'text', 'placeholder="Ex.: prato feito, lanche"')}</div>${PV.fi('qk', 'Calorias (kcal)', '', 'number', 'inputmode="decimal"')}${PV.fi('qp', 'Proteína (g)', '', 'number', 'inputmode="decimal"')}${PV.fi('qc', 'Carboidrato (g)', '', 'number', 'inputmode="decimal"')}${PV.fi('qfat', 'Gordura (g)', '', 'number', 'inputmode="decimal"')}<div class="full">${PV.fs('qmeal', 'Refeição', PV.form.qmeal, PV.mealsCfg().map(m => [m.id, m.n]).concat([['avulso', 'Avulso']]))}</div></div><button class="btn pri w mt" data-a="saveQuick">Registrar</button>`);
  };
  A.saveQuick = () => {
    const f = PV.form;
    if (!f.qn || !(+f.qk >= 0) || f.qk === '') { PV.toast('Preencha descrição e calorias', 'bad'); return; }
    const p = +f.qp || 0, c = +f.qc || 0, g = +f.qfat || 0;
    St.mutDay(PV.vday(), day => { day.log = day.log || []; day.log.push({ id: PV.uid(), meal: f.qmeal, name: f.qn, m: { kcal: +f.qk, p, c, f: g, fib: 0 }, t: PV.now() }); });
    PV.closeSheet(); PV.toast('Registrado'); PV.render();
  };
  A.customFood = () => {
    PV.form = { cn: '', cg: 'custom', ck: '', cp: '', cc: '', cf: '', cfib: '', chm: '', chg: '', cpr: '' };
    PV.sheet('Cadastrar alimento', `<p class="sm mut">Use os valores da tabela nutricional do rótulo, convertidos para 100 g.</p><div class="fgrid mt"><div class="full">${PV.fi('cn', 'Nome', '')}</div>${PV.fs('cg', 'Grupo', 'custom', Object.keys(D.GROUPS).filter(k => k !== 'sup').map(k => [k, D.GROUPS[k]]))}${PV.fi('ck', 'kcal / 100 g', '', 'number', 'inputmode="decimal"')}${PV.fi('cp', 'Proteína / 100 g', '', 'number', 'inputmode="decimal"')}${PV.fi('cc', 'Carboidrato / 100 g', '', 'number', 'inputmode="decimal"')}${PV.fi('cf', 'Gordura / 100 g', '', 'number', 'inputmode="decimal"')}${PV.fi('cfib', 'Fibras / 100 g', '', 'number', 'inputmode="decimal"')}${PV.fi('chm', 'Medida caseira', '', 'text', 'placeholder="Ex.: unidade"')}${PV.fi('chg', 'Gramas da medida', '', 'number', 'inputmode="decimal"')}${PV.fi('cpr', 'Preço R$/kg (opcional)', '', 'number', 'inputmode="decimal"')}</div><button class="btn pri w mt" data-a="saveCustom">Salvar alimento</button>`);
  };
  A.saveCustom = () => {
    const f = PV.form;
    const vals = ['ck', 'cp', 'cc', 'cf'].map(k => +f[k]);
    if (!f.cn || vals.some(v => isNaN(v) || v < 0) || f.ck === '') { PV.toast('Preencha nome e valores válidos', 'bad'); return; }
    if (vals[1] + vals[2] + vals[3] > 100.5) { PV.toast('Proteína + carbo + gordura não podem passar de 100 g', 'bad'); return; }
    St.mut('core', c => { c.customFoods = c.customFoods || []; c.customFoods.push({ id: 'c_' + PV.uid(), n: f.cn, grp: f.cg, kcal: vals[0], p: vals[1], c: vals[2], f: vals[3], fib: +f.cfib || 0, hm: f.chm && +f.chg ? [f.chm, +f.chg] : null, pr: +f.cpr || 0, src: 'Rótulo informado', ez: 1, step: 5 }); });
    PV.closeSheet(); PV.toast('Alimento salvo'); PV.render();
  };
  A.delCustom = id => PV.confirm('Excluir alimento?', 'Registros antigos com este alimento deixarão de somar calorias.', 'Excluir', () => { St.mut('core', c => { c.customFoods = (c.customFoods || []).filter(x => x.id !== id); }); PV.render(); }, true);
  A.recipe = () => {
    PV.form = { rn: '', ry: '', rows: [{ f: 'arroz', g: 100 }] };
    PV.renderRecipe(true);
  };
  PV.renderRecipe = first => {
    const F = PV.F(), f = PV.form, opts = Object.values(F).filter(x => x.grp !== 'sup');
    const tot = f.rows.reduce((a, r) => S.add(a, S.mac(F[r.f], +r.g || 0)), S.zero()), raw = f.rows.reduce((s, r) => s + (+r.g || 0), 0);
    const html = `<div id="recB">${PV.fi('rn', 'Nome da receita', f.rn)}<p class="xs mut b mt">INGREDIENTES</p>${f.rows.map((r, i) => `<div class="row gap2 mt2"><select class="in f1" style="margin:0" data-c="recF" data-k="${i}">${opts.map(o => `<option value="${esc(o.id)}" ${o.id === r.f ? 'selected' : ''}>${esc(o.n)}</option>`).join('')}</select><input class="in" style="width:86px;margin:0" type="number" inputmode="decimal" value="${esc(r.g)}" data-c="recG" data-k="${i}"><button class="ib s" data-a="recDel" data-v="${i}" aria-label="Remover">${ic('x', 16)}</button></div>`).join('')}
<button class="btn sm mt2" data-a="recAdd">${ic('plus', 16)} Ingrediente</button>
<div class="mt">${PV.fi('ry', 'Peso final pronto (g) — deixe vazio para usar a soma (' + Math.round(raw) + ' g)', f.ry, 'number', 'inputmode="decimal"')}</div>
<div class="tile mt">Total da receita: ${PV.macLine(tot)}</div><button class="btn pri w mt" data-a="saveRecipe">Salvar receita</button></div>`;
    if (first) PV.sheet('Nova receita', html, { tall: true }); else PV.$('#recB').outerHTML = html;
  };
  C.recF = (v, el) => { PV.form.rows[+el.dataset.k].f = v; PV.renderRecipe(); };
  C.recG = (v, el) => { PV.form.rows[+el.dataset.k].g = v; clearTimeout(ui._rg); ui._rg = setTimeout(() => PV.renderRecipe(), 600); };
  A.recAdd = () => { PV.form.rows.push({ f: 'frango', g: 100 }); PV.renderRecipe(); };
  A.recDel = i => { PV.form.rows.splice(+i, 1); if (!PV.form.rows.length) PV.form.rows.push({ f: 'arroz', g: 100 }); PV.renderRecipe(); };
  A.saveRecipe = () => {
    const F = PV.F(), f = PV.form;
    const tot = f.rows.reduce((a, r) => S.add(a, S.mac(F[r.f], +r.g || 0)), S.zero());
    const y = +f.ry || f.rows.reduce((s, r) => s + (+r.g || 0), 0);
    if (!f.rn || !(y > 0)) { PV.toast('Dê um nome e um peso final válido', 'bad'); return; }
    const k = 100 / y;
    St.mut('core', c => { c.customFoods = c.customFoods || []; c.customFoods.push({ id: 'c_' + PV.uid(), n: f.rn, grp: 'custom', kcal: tot.kcal * k, p: tot.p * k, c: tot.c * k, f: tot.f * k, fib: tot.fib * k, hm: ['porção', Math.round(y / 4)], src: 'Receita (' + f.rows.length + ' ingredientes, ' + Math.round(y) + ' g)', ez: 2, step: 5, pr: 0 }); });
    PV.closeSheet(); PV.toast('Receita salva'); PV.render();
  };
  A.shopNoop = () => {};

  /* ---------- EVOLUÇÃO ---------- */
  V.evol = () => {
    const s = ui.sub.evol;
    return `<div class="row sb mb"><h1>Evolução</h1><button class="ib" data-a="weightSheet" aria-label="Registrar peso">${ic('plus')}</button></div>
${PV.tabs('evol', [['peso', 'Peso'], ['medidas', 'Medidas'], ['fotos', 'Fotos'], ['shape', PV.focusTile()], ['checkin', 'Check-in']])}
${s === 'peso' ? P.peso(true) : s === 'medidas' ? V.medidas() : s === 'fotos' ? V.fotos() : s === 'shape' ? P.shape(true) : P.checkin(true)}`;
  };
  PV.rangeChips = () => `<div class="hs">${[[7, '7d'], [15, '15d'], [30, '30d'], [60, '60d'], [90, '90d'], [180, '6m'], [365, '1a'], [0, 'Tudo']].map(([v, l]) => `<button class="chip ${ui.range === v ? 'on' : ''}" data-a="range" data-v="${v}">${l}</button>`).join('')}<button class="chip ${ui.range === -1 ? 'on' : ''}" data-a="rangeCustom">Personalizado</button></div>`;
  PV.inRange = d => { if (ui.range === -1) return d >= (ui.rFrom || '0000') && d <= (ui.rTo || '9999'); return !ui.range || S.diffDays(today(), d) < ui.range; };
  A.range = v => { ui.range = +v; PV.render(); };
  A.rangeCustom = () => { PV.form = { rf: ui.rFrom || S.addDays(today(), -30), rt: ui.rTo || today() }; PV.sheet('Período personalizado', `<div class="fgrid">${PV.fi('rf', 'De', PV.form.rf, 'date')}${PV.fi('rt', 'Até', PV.form.rt, 'date')}</div><button class="btn pri w mt" data-a="rangeApply">Aplicar</button>`); };
  A.rangeApply = () => { ui.rFrom = PV.form.rf; ui.rTo = PV.form.rt; ui.range = -1; PV.closeSheet(); PV.render(); };
  P.peso = embedded => {
    const w = PV.weights(), pts = w.map(x => ({ x: x.d, y: +x.kg })).filter(p => PV.inRange(p.x));
    const ma = S.movingAvg(w.map(x => ({ d: x.d, v: +x.kg })), 7).filter(p => PV.inRange(p.d)).map(p => ({ x: p.d, y: S.r1(p.v) }));
    const p = prof(), cur = PV.curWeight();
    const lm = ma.length ? ma[ma.length - 1].y : null;
    const ago = (n) => { const t = S.movingAvg(w.map(x => ({ d: x.d, v: +x.kg })), 7).filter(x => S.diffDays(today(), x.d) >= n).pop(); return t ? t.v : null; };
    const a7 = ago(7), a30 = ago(30);
    const lastMeas = (St.bodyList('meas') || []).slice(-1)[0] || {};
    const bf = +p.bf || +lastMeas.bf || S.navyBF(p.sex, +p.height, +(lastMeas.waist || p.waist), +(lastMeas.neck || p.neck), +(lastMeas.hip || p.hip));
    const tw = +p.targetWeight;
    const body = `<div class="card glow"><div class="row sb"><div><p class="xs mut b">PESO ATUAL</p><div class="big">${fmt(cur, 1)}<small>kg</small></div><p class="xs mut">média móvel 7 dias: <b>${lm ? fmt(lm, 1) + ' kg' : '–'}</b></p></div><div class="r">${a7 && lm ? `<span class="pill ${lm - a7 <= 0 ? '' : 'warn'}">${lm - a7 > 0 ? '+' : ''}${fmt(lm - a7, 2)} kg / 7d</span>` : ''}${a30 && lm ? `<p class="xs mut mt2">${lm - a30 > 0 ? '+' : ''}${fmt(lm - a30, 1)} kg / 30d</p>` : ''}</div></div>
<div class="mt">${PV.rangeChips()}</div>
${PV.chart('peso', { h: 210, series: [{ pts, color: 'var(--mut2)', w: 1.5 }, { pts: ma, color: 'var(--acc)', w: 3, dots: false }], ref: tw || null, refLabel: tw ? 'meta ' + tw + ' kg' : '', empty: 'Registre seu peso para ver o gráfico' })}
<div class="legend"><span><i style="background:var(--mut2)"></i>Pesagens</span><span><i style="background:var(--acc)"></i>Média móvel 7 dias</span>${tw ? '<span><i style="background:var(--warn)"></i>Peso desejado</span>' : ''}</div>
<button class="btn pri w mt" data-a="weightSheet">${ic('plus', 18)} Registrar peso de hoje</button></div>
<div class="grid3 mt"><div class="tile"><div class="lbl">% gordura</div><div class="num" style="font-size:17px">${bf ? fmt(bf, 1) + '%' : '–'}</div></div><div class="tile"><div class="lbl">Massa magra</div><div class="num" style="font-size:17px">${bf ? fmt(cur * (1 - bf / 100), 1) + ' kg' : '–'}</div></div><div class="tile"><div class="lbl">Massa gorda</div><div class="num" style="font-size:17px">${bf ? fmt(cur * bf / 100, 1) + ' kg' : '–'}</div></div></div>
<p class="note mt2">${bf ? (+p.bf ? '% de gordura informado por você.' : +lastMeas.bf ? '% de gordura da última medida registrada.' : '% de gordura estimado pelo método da Marinha dos EUA (cintura e pescoço); margem de erro de ~3–4 pontos.') : 'Informe % de gordura ou registre cintura e pescoço em Medidas para estimar a composição corporal.'} Fotos não são usadas para estimar % de gordura.</p>
<div class="card"><h3>Histórico</h3>${w.length ? w.slice().reverse().slice(0, 30).map(x => `<div class="li"><div class="f1"><div class="t sm">${fmt(+x.kg, 1)} kg</div><div class="s">${esc(PV.dLong(x.d))}</div></div><button class="ib s" data-a="delWeight" data-v="${x.d}" aria-label="Excluir">${ic('trash', 16)}</button></div>`).join('') : '<p class="sm mut mt2">Pese-se de manhã, em jejum, após ir ao banheiro. 3 a 7 pesagens por semana dão uma boa tendência.</p>'}</div>`;
    return embedded ? body : PV.head('Peso', 'Tendência e composição') + body;
  };
  A.weightSheet = () => {
    PV.form = { wk: PV.curWeight(), wd: today() };
    PV.sheet('Registrar peso', `<div class="fgrid">${PV.fi('wk', 'Peso (kg)', PV.form.wk, 'number', 'inputmode="decimal" step="0.1"')}${PV.fi('wd', 'Data', PV.form.wd, 'date')}</div><button class="btn pri w mt" data-a="saveWeight">Salvar</button><p class="note mt2">Oscilações diárias de 0,5–1,5 kg são normais (água, sal, intestino). O app usa a média móvel de 7 dias.</p>`);
  };
  A.saveWeight = () => {
    const kg = +String(PV.form.wk).replace(',', '.'), d = PV.form.wd || today();
    if (!(kg > 25 && kg < 350)) { PV.toast('Peso inválido', 'bad'); return; }
    St.mut('body', b => { b.weights = (b.weights || []).filter(x => x.d !== d); b.weights.push({ d, kg }); b.weights.sort((a, c) => (a.d < c.d ? -1 : 1)); });
    if (d >= (PV.weights().slice(-1)[0] || {}).d || d === today()) St.mut('core', c => { c.profile.weight = kg; });
    PV.closeSheet(); PV.toast('Peso registrado'); PV.render();
  };
  A.delWeight = d => { St.mut('body', b => { b.weights = (b.weights || []).filter(x => x.d !== d); }); PV.render(); };
  const MEAS = [['waist', 'Cintura'], ['abdomen', 'Abdômen'], ['shoulders', 'Ombros'], ['chest', 'Peitoral'], ['arm', 'Braço'], ['forearm', 'Antebraço'], ['thigh', 'Coxa'], ['calf', 'Panturrilha'], ['hip', 'Quadril'], ['neck', 'Pescoço'], ['bf', '% gordura (medido)']];
  PV.MEAS = MEAS;
  V.medidas = () => {
    const ms = (St.bodyList('meas') || []).slice().sort((a, b) => (a.d < b.d ? -1 : 1));
    const last = ms[ms.length - 1], prev = ms[ms.length - 2];
    const key = ui.measKey;
    const pts = ms.filter(m => m[key] && PV.inRange(m.d)).map(m => ({ x: m.d, y: +m[key] }));
    const gains = [], losses = [];
    if (last && prev) MEAS.forEach(([k, l]) => { if (last[k] && prev[k]) { const dlt = last[k] - prev[k]; if (dlt > 0) gains.push([l, dlt]); else if (dlt < 0) losses.push([l, dlt]); } });
    return `<div class="card glow"><div class="row sb"><h3>Medidas corporais</h3><button class="btn pri sm" data-a="measSheet">${ic('ruler', 16)} Registrar</button></div>
${last ? `<p class="xs mut mt2">Última: ${esc(PV.dLong(last.d))}${prev ? ' · comparada a ' + esc(PV.dShort(prev.d)) + ' (' + S.diffDays(last.d, prev.d) + ' dias)' : ''}</p>` : '<p class="sm mut mt2">Meça sempre no mesmo horário, com fita métrica, sem contrair (exceto braço, se preferir contraído — mantenha o padrão).</p>'}
${prev ? `<div class="grid2 mt"><div><p class="xs b mut">AUMENTOS</p>${gains.length ? gains.map(g => `<div class="row sb sm mt2"><span>${g[0]}</span><b class="up">+${fmt(g[1], 1)}</b></div>`).join('') : '<p class="xs mut2 mt2">—</p>'}</div><div><p class="xs b mut">REDUÇÕES</p>${losses.length ? losses.map(g => `<div class="row sb sm mt2"><span>${g[0]}</span><b class="${['Cintura', 'Abdômen', '% gordura (medido)'].includes(g[0]) ? 'up' : 'dn'}">${fmt(g[1], 1)}</b></div>`).join('') : '<p class="xs mut2 mt2">—</p>'}</div></div>` : ''}</div>
<div class="card"><div class="hs">${MEAS.map(([k, l]) => `<button class="chip ${key === k ? 'on' : ''}" data-a="measKey" data-v="${k}">${l}</button>`).join('')}</div><div class="mt2">${PV.rangeChips()}</div>${PV.chart('meas', { h: 180, series: [{ pts, color: 'var(--acc)', area: true }], empty: 'Sem registros desta medida' })}</div>
${ms.length ? `<div class="card"><h3>Registros</h3><div class="scroll mt2"><table class="tbl"><thead><tr><th>Data</th>${MEAS.slice(0, 6).map(m => `<th class="r">${m[1].split(' ')[0]}</th>`).join('')}<th></th></tr></thead><tbody>${ms.slice().reverse().map(m => `<tr><td>${esc(PV.dShort(m.d))}</td>${MEAS.slice(0, 6).map(([k]) => `<td class="r">${m[k] ? fmt(+m[k], 1) : '–'}</td>`).join('')}<td class="r"><button class="ib s" data-a="delMeas" data-v="${m.d}" aria-label="Excluir">${ic('trash', 14)}</button></td></tr>`).join('')}</tbody></table></div></div>` : ''}`;
  };
  A.measKey = k => { ui.measKey = k; PV.render(); };
  A.measSheet = () => {
    const last = (St.bodyList('meas') || []).slice(-1)[0] || {};
    PV.form = { md: today() };
    MEAS.forEach(([k]) => { PV.form['m_' + k] = ''; });
    PV.sheet('Registrar medidas (cm)', `<div class="fgrid">${PV.fi('md', 'Data', today(), 'date')}${MEAS.map(([k, l]) => PV.fi('m_' + k, l + (last[k] ? ' (últ. ' + fmt(+last[k], 1) + ')' : ''), '', 'number', 'inputmode="decimal" step="0.1"')).join('')}</div><button class="btn pri w mt" data-a="saveMeas">Salvar</button><p class="note mt2">Preencha só o que mediu.</p>`, { tall: true });
  };
  A.saveMeas = () => {
    const f = PV.form, rec = { d: f.md || today() };
    let n = 0;
    MEAS.forEach(([k]) => { const v = +String(f['m_' + k] || '').replace(',', '.'); if (v > 0 && v < 300) { rec[k] = v; n++; } });
    if (!n) { PV.toast('Preencha ao menos uma medida', 'bad'); return; }
    St.mut('body', b => { b.meas = (b.meas || []).filter(x => x.d !== rec.d); b.meas.push(rec); b.meas.sort((a, c) => (a.d < c.d ? -1 : 1)); });
    St.mut('core', c => { ['waist', 'neck', 'hip', 'shoulders'].forEach(k => { if (rec[k]) c.profile[k] = rec[k]; }); });
    PV.closeSheet(); PV.toast('Medidas salvas'); PV.render();
  };
  A.delMeas = d => { St.mut('body', b => { b.meas = (b.meas || []).filter(x => x.d !== d); }); PV.render(); };

  /* Fotos (somente no aparelho) */
  V.fotos = () => {
    setTimeout(PV.loadPhotos, 0);
    return `<div class="card glow"><div class="row sb"><div><h3>Galeria privada</h3><p class="xs mut">As fotos ficam apenas neste aparelho, nunca na nuvem.</p></div><label class="btn pri sm" style="cursor:pointer">${ic('camera', 16)} Adicionar<input type="file" accept="image/*" data-c="photoAdd" style="display:none"></label></div>
<div class="seg mt">${[['frente', 'Frente'], ['costas', 'Costas'], ['lado', 'Lateral']].map(([k, l]) => `<button class="${(ui.photoView || 'frente') === k ? 'on' : ''}" data-a="photoView" data-v="${k}">${l}</button>`).join('')}</div></div>
<div id="phArea" class="mt"><div class="empty">Carregando…</div></div>
<p class="note mt">Dica: mesma luz, mesmo lugar, mesma distância e horário. Selecione duas fotos para comparar lado a lado com o controle deslizante.</p>`;
  };
  A.photoView = v => { ui.photoView = v; ui.phSel = []; PV.render(); };
  PV.loadPhotos = async () => {
    const area = PV.$('#phArea'); if (!area) return;
    let list = [];
    try { list = (await PV.photos.list()).filter(x => x.kind !== 'exam'); } catch (e) { area.innerHTML = '<div class="empty">O armazenamento de fotos não está disponível neste navegador.</div>'; return; }
    const view = ui.photoView || 'frente';
    list = list.filter(p => p.view === view).sort((a, b) => (a.d < b.d ? -1 : 1));
    PV._phUrls && PV._phUrls.forEach(u => URL.revokeObjectURL(u));
    PV._phUrls = [];
    const url = b => { const u = URL.createObjectURL(b); PV._phUrls.push(u); return u; };
    const sel = ui.phSel || [];
    let cmp = '';
    if (sel.length === 2) {
      const a = list.find(p => p.id === sel[0]), b = list.find(p => p.id === sel[1]);
      if (a && b) { const [x, y] = a.d <= b.d ? [a, b] : [b, a]; cmp = `<div class="card"><div class="row sb sm"><b>${esc(PV.dShort(x.d))}</b><span class="mut xs">arraste</span><b>${esc(PV.dShort(y.d))}</b></div><div class="cmp mt2"><img src="${url(x.blob)}" alt="Antes"><img class="cmp-b" id="cmpB" src="${url(y.blob)}" alt="Depois"><div class="cmp-l" id="cmpL"></div></div><input type="range" min="0" max="100" value="50" data-c="cmpSlide" style="width:100%;margin-top:10px" aria-label="Comparar fotos"></div>`; }
    }
    area.innerHTML = cmp + (list.length ? `<div class="ph-grid">${list.map(p => `<button class="${sel.includes(p.id) ? 'sel' : ''}" data-a="phSel" data-v="${p.id}"><img src="${url(p.blob)}" alt="Foto ${esc(p.d)}"><span>${esc(PV.dShort(p.d))}</span></button>`).join('')}</div>${sel.length === 1 ? '<p class="xs mut mt2">Selecione mais uma para comparar.</p>' : ''}${sel.length ? `<button class="btn sm danger mt2" data-a="phDel">${ic('trash', 16)} Excluir selecionada(s)</button>` : ''}` : '<div class="card empty">Nenhuma foto nesta vista ainda.</div>');
  };
  A.phSel = id => { const s = ui.phSel = ui.phSel || []; const i = s.indexOf(id); if (i >= 0) s.splice(i, 1); else { s.push(id); if (s.length > 2) s.shift(); } PV.loadPhotos(); };
  A.phDel = () => PV.confirm('Excluir fotos?', 'As fotos selecionadas serão apagadas deste aparelho.', 'Excluir', async () => { for (const id of ui.phSel || []) await PV.photos.del(id); ui.phSel = []; PV.loadPhotos(); }, true);
  C.cmpSlide = v => { const b = PV.$('#cmpB'), l = PV.$('#cmpL'); if (b) b.style.clipPath = `inset(0 0 0 ${v}%)`; if (l) l.style.left = v + '%'; };
  C.photoAdd = async (v, el) => {
    const file = el.files && el.files[0]; if (!file) return;
    try {
      const blob = await PV.resizeImage(file, 1000);
      await PV.photos.add({ id: PV.uid(), d: today(), view: ui.photoView || 'frente', blob });
      PV.toast('Foto salva neste aparelho'); PV.loadPhotos();
    } catch (e) { PV.toast('Não foi possível salvar a foto', 'bad'); }
  };
  PV.resizeImage = (file, max) => new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', 0.85); };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); };
    img.src = u;
  });

  /* ---------- PERFIL / AJUSTES ---------- */
  PV.profileForm = (p, compact) => {
    const f = PV.form;
    if (!Array.isArray(f.focus)) { f.focus = PV.focusOf(f); if (/^Shape em V: dorsais/.test(f.aesthetic || '')) f.aesthetic = ''; }
    const chipsArr = (key, opts) => `<div class="chips mt2">${opts.map(([v, l]) => `<button class="chip ${(f[key] || []).map(String).includes(String(v)) ? 'on' : ''}" data-a="ftog" data-v="${key}|${v}">${esc(l)}</button>`).join('')}</div>`;
    return {
      basic: `<div class="fgrid">${PV.fi('name', 'Nome', f.name)}${PV.fs('sex', 'Sexo', f.sex, [['m', 'Masculino'], ['f', 'Feminino']])}${PV.fi('age', 'Idade', f.age, 'number', 'inputmode="numeric"')}${PV.fi('height', 'Altura (cm)', f.height, 'number', 'inputmode="decimal"')}${PV.fi('weight', 'Peso atual (kg)', f.weight, 'number', 'inputmode="decimal" step="0.1"')}${PV.fi('bf', '% de gordura (se souber)', f.bf, 'number', 'inputmode="decimal" placeholder="opcional"')}</div>`,
      body: `<div class="fgrid">${PV.fi('waist', 'Cintura (cm)', f.waist, 'number', 'inputmode="decimal" placeholder="na altura do umbigo"')}${PV.fi('neck', 'Pescoço (cm)', f.neck, 'number', 'inputmode="decimal"')}${PV.fi('shoulders', 'Ombros (cm)', f.shoulders, 'number', 'inputmode="decimal"')}${PV.fi('hip', 'Quadril (cm)', f.hip, 'number', 'inputmode="decimal"')}</div><p class="note mt2">Com cintura e pescoço o app estima seu % de gordura e decide a fase com mais precisão.</p>`,
      goal: `<div class="seg"><button class="${f.goalMode === 'auto' ? 'on' : ''}" data-a="fset" data-v="goalMode|auto">O app decide</button><button class="${f.goalMode !== 'auto' ? 'on' : ''}" data-a="fset" data-v="goalMode|manual">Eu escolho</button></div>
${f.goalMode !== 'auto' ? `<div class="mt">${PV.fs('goal', 'Objetivo', f.goal, Object.keys(D.GOALS).map(k => [k, D.GOALS[k].n]))}</div>` : `<div class="banner mt">${ic('spark')}<div id="agb">${PV.agbText(f)}</div></div>`}
<div class="fgrid mt">${PV.fi('targetWeight', 'Peso desejado (kg)', f.targetWeight, 'number', 'inputmode="decimal" placeholder="opcional"')}${PV.fi('deadline', 'Prazo', f.deadline, 'date')}</div>
<p class="f mt">Foco estético <span class="mut2 xs">(opcional · até 3)</span></p><div class="focusgrid mt2">${Object.keys(D.FOCUS).map(k => `<button class="fchip ${(f.focus || []).includes(k) ? 'on' : ''}" data-a="focusTog" data-v="${k}">${ic(D.FOCUS[k].i === 'shape' ? 'vshape' : D.FOCUS[k].i, 18)}<b>${esc(D.FOCUS[k].n)}</b><span>${esc(D.FOCUS[k].d)}</span></button>`).join('')}</div>
<div class="mt">${PV.fi('aesthetic', 'Ou descreva com suas palavras (opcional)', f.aesthetic, 'text', 'placeholder="ex.: quero mais costas e braço"')}</div>
<p class="note mt2">${(() => { const fo = PV.focusOf(f); return fo.length ? `O treino vai priorizar: <b>${esc(PV.focusName(fo))}</b> (${PV.prio(fo).map(m => esc(D.MUSCLES[m])).join(', ')}). Sem esquecer o resto do corpo.` : 'Sem foco escolhido, o treino desenvolve o corpo por igual. Você pode definir depois em Central → Perfil.'; })()}</p>`,
      train: `<div class="fgrid">${PV.fi('exp', 'Anos de musculação', f.exp, 'number', 'inputmode="decimal"')}${PV.fs('level', 'Nível', f.level, [['iniciante', 'Iniciante'], ['intermediario', 'Intermediário'], ['avancado', 'Avançado']])}${PV.fi('trainTime', 'Horário do treino', f.trainTime, 'time')}${PV.fs('sessionMin', 'Tempo por treino', f.sessionMin, [[45, '45 min'], [60, '60 min'], [75, '75 min'], [90, '90 min']])}<div class="full">${PV.fs('equip', 'Onde você treina', f.equip, Object.keys(D.EQUIP).map(k => [k, D.EQUIP[k].n]))}</div></div>
<p class="f mt">Dias de treino</p>${chipsArr('trainDays', [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']])}
<p class="f mt">Lesões ou desconfortos</p>${chipsArr('restr', Object.keys(D.RESTRICT).map(k => [k, D.RESTRICT[k].n]))}
<div class="mt">${PV.fi('restrNote', 'Outras restrições físicas (texto livre)', f.restrNote)}</div>`,
      life: `<div class="fgrid"><div class="full">${PV.fs('act', 'Nível de atividade (inclui treino)', f.act, Object.keys(D.ACT).map(k => [k, D.ACT[k].n + ' — ' + D.ACT[k].d]))}</div>${PV.fs('routine', 'Rotina profissional', f.routine, [['sentado', 'Sentado'], ['misto', 'Misto'], ['pe', 'Em pé / ativo']])}${PV.fs('budget', 'Orçamento alimentar', f.budget, [['baixo', 'Econômico'], ['medio', 'Médio'], ['alto', 'Flexível']])}${PV.fs('sweat', 'Sudorese', f.sweat, [['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']])}${PV.fs('heat', 'Clima', f.heat, [['normal', 'Ameno'], ['quente', 'Quente'], ['muito', 'Muito quente']])}${PV.fi('sleepAvg', 'Sono médio (h)', f.sleepAvg, 'number', 'inputmode="decimal"')}${PV.fi('waterManual', 'Meta de água manual (ml)', f.waterManual, 'number', 'inputmode="numeric" placeholder="automática"')}<div class="full">${PV.fi('foodRestr', 'Restrições alimentares / alergias', f.foodRestr, 'text', 'placeholder="ex.: intolerância à lactose"')}</div></div><p class="note mt2">Se você tem restrição médica de líquidos, defina a meta de água manualmente conforme orientação médica.</p>`
    };
  };
  PV.agbText = f => { const g = S.autoGoal(PV.numProfile(f)); return `<b>${esc(D.GOALS[g.goal].n)}</b> — ${esc(g.why)}`; };
  PV.numProfile = f => { const o = Object.assign({}, f); ['age', 'height', 'weight', 'bf', 'waist', 'neck', 'hip', 'shoulders', 'targetWeight', 'exp', 'sessionMin', 'sleepAvg', 'waterManual'].forEach(k => { if (o[k] !== '' && o[k] != null) o[k] = +String(o[k]).replace(',', '.'); }); o.trainDays = (o.trainDays || []).map(Number); return o; };
  PV.validProfile = p => {
    if (!(p.age >= 14 && p.age <= 99)) return 'Idade inválida';
    if (!(p.height >= 120 && p.height <= 230)) return 'Altura inválida (cm)';
    if (!(p.weight >= 30 && p.weight <= 300)) return 'Peso inválido (kg)';
    if (p.bf !== '' && p.bf != null && !(p.bf >= 3 && p.bf <= 60)) return '% de gordura deve estar entre 3 e 60';
    if (!p.trainDays.length) return 'Escolha ao menos um dia de treino';
    return null;
  };
  P.perfil = () => {
    if (!PV.form._perfil) { PV.form = PV.clone(prof()); PV.form._perfil = 1; }
    const fm = PV.profileForm(prof());
    return PV.head('Perfil e objetivos', 'Tudo editável — o app recalcula dieta, água e treino') + `
<div class="card"><h3>Dados básicos</h3><div class="mt">${fm.basic}</div></div>
<div class="card"><h3>Medidas</h3><div class="mt">${fm.body}</div></div>
<div class="card"><h3>Objetivo</h3><div class="mt">${fm.goal}</div></div>
<div class="card"><h3>Treino</h3><div class="mt">${fm.train}</div></div>
<div class="card"><h3>Rotina e alimentação</h3><div class="mt">${fm.life}</div></div>
<button class="btn pri w mt" data-a="saveProfile">Salvar e recalcular</button>`;
  };
  A.saveProfile = () => {
    const p = PV.numProfile(PV.form); delete p._perfil;
    const err = PV.validProfile(p); if (err) { PV.toast(err, 'bad'); return; }
    const old = prof(), progChange = old.equip !== p.equip || JSON.stringify(old.restr || []) !== JSON.stringify(p.restr || []);
    St.mut('core', c => { c.profile = Object.assign({}, c.profile, p); });
    if (progChange && !(core().program && core().program.custom)) St.mut('core', c => { c.program = PV.buildProgram((c.program && c.program.split) || 'hibrido'); });
    PV.form = {}; PV.toast(progChange ? 'Perfil salvo e treino adaptado' : 'Perfil salvo'); A.back();
  };
  C.fin = (v, el) => { PV.form[el.dataset.k] = v; const b = PV.$('#agb'); if (b) { try { b.innerHTML = PV.agbText(PV.form); } catch (e) { /* dados incompletos */ } } };
  A.fset = (v, el) => {
    const i = v.indexOf('|'), k = v.slice(0, i), val = v.slice(i + 1);
    PV.form[k] = isNaN(+val) || val === '' ? val : +val;
    if (k === 'goalMode') { PV.refreshForm(); return; }
    const grp = el.parentElement; PV.$$('button', grp).forEach(b => b.classList.toggle('on', b === el));
    const inp = PV.$(`input[data-k="${k}"]`); if (inp) inp.value = val;
  };
  A.focusTog = k => {
    let a = (PV.form.focus || []).slice();
    if (a.includes(k)) a = a.filter(x => x !== k);
    else if (k === 'equilibrado') a = ['equilibrado'];
    else { a = a.filter(x => x !== 'equilibrado'); if (a.length >= 3) { PV.toast('Escolha até 3 focos', 'bad'); return; } a.push(k); }
    PV.form.focus = a; PV.refreshForm();
  };
  A.ftog = (v, el) => {
    const i = v.indexOf('|'), k = v.slice(0, i), val = v.slice(i + 1);
    const arr = (PV.form[k] || []).map(String);
    PV.form[k] = arr.includes(val) ? arr.filter(x => x !== val) : arr.concat(val);
    el.classList.toggle('on');
    if (k === 'trainDays' && PV.form._ob) PV.refreshForm();
  };
  PV.refreshForm = () => { const y = window.scrollY; PV.render(); window.scrollTo(0, y); };

  /* ---------- ONBOARDING ---------- */
  const OB = ['Bem-vindo', 'Você', 'Medidas', 'Objetivo', 'Treino', 'Rotina', 'Suplementos', 'Seu plano'];
  P.onboarding = () => {
    if (!PV.form._ob) { PV.form = PV.clone(prof()); PV.form._ob = 1; PV.form._supps = []; }
    const s = ui.ob, fm = PV.profileForm(prof());
    let body = '';
    if (s === 0) body = `${St.status === 'somente-local' ? `<div class="banner" style="border-color:var(--bad)">${ic('info')}<div><b>Já usa o PV FIT AI?</b> Você não está conectado à sua conta, por isso o app aparece vazio. Seus dados continuam salvos: abra pelo app do Claude (ou entre em claude.ai neste navegador) e reabra o link.</div></div>` : ''}<div class="c" style="padding:30px 0 10px"><div class="ava" style="width:84px;height:84px;margin:0 auto;font-size:28px">PV</div><h1 class="mt" style="font-size:34px">PV FIT AI</h1><p class="mut mt2">Sua evolução. Sua estratégia. Sua melhor versão.</p></div>
<div class="card"><ul class="dots sm"><li>Dieta calculada para o seu objetivo, com substituições inteligentes.</li><li>Treino montado como um personal, com progressão de cargas.</li><li>Água, sono, recuperação, cardio e evolução corporal em um só lugar.</li><li>AI Coach que analisa os seus dados reais.</li></ul></div><p class="note mt">Responda em 2 minutos. Os campos vêm com valores iniciais de exemplo: ajuste para você. Tudo pode ser mudado depois em Central → Perfil.</p>`;
    else if (s === 1) body = `<h2>Sobre você</h2><div class="mt">${fm.basic}</div>`;
    else if (s === 2) body = `<h2>Medidas (opcional)</h2><p class="sm mut mt2">Ajudam o app a decidir entre cutting, definição, recomposição ou ganho de massa.</p><div class="mt">${fm.body}</div>`;
    else if (s === 3) body = `<h2>Objetivo</h2><p class="sm mut mt2">Recomendado: deixe o app decidir a fase com base na sua composição corporal. Você pode mudar quando quiser.</p><div class="mt">${fm.goal}</div>`;
    else if (s === 4) { const rec = PV.recSplit(PV.focusOf(PV.form), (PV.form.trainDays || []).length); body = `<h2>Treino</h2><div class="mt">${fm.train}</div><p class="f mt">Divisão</p><p class="xs mut">Recomendada para ${(PV.form.trainDays || []).length || 0} dias e foco “${esc(PV.focusName(PV.focusOf(PV.form)))}”.</p><div class="mt2">${Object.keys(D.SPLITS).map(k => `<button class="card tap" style="width:100%;text-align:left;margin-top:8px;${(PV.form._split || rec) === k ? 'border-color:var(--acc)' : ''}" data-a="obSplit" data-v="${k}"><b class="sm">${esc(D.SPLITS[k].n)}</b>${k === rec ? ' <span class="pill">recomendado</span>' : ''}<p class="xs mut">${esc(D.SPLITS[k].d)}</p></button>`).join('')}</div>`; }
    else if (s === 5) body = `<h2>Rotina e alimentação</h2><div class="mt">${fm.life}</div><p class="f mt">Alimentos que você NÃO consome</p><div class="chips mt2">${D.FOODS.map(f => `<button class="chip ${(PV.form._excl || core().exclude || []).includes(f.id) ? 'on' : ''}" data-a="obExcl" data-v="${f.id}">${esc(f.n.split(' (')[0])}</button>`).join('')}</div>`;
    else if (s === 6) body = `<h2>Suplementação</h2><p class="sm mut mt2">Marque o que você usa. Depois, em Suplementos, você ajusta dose, horário, estoque e decide se entra na conta da dieta.</p><div class="chips mt">${D.SUPP_PRESETS.map((x, i) => `<button class="chip ${PV.form._supps.includes(i) ? 'on' : ''}" data-a="obSupp" data-v="${i}">${esc(x.n)}</button>`).join('')}</div><p class="note mt">O app não recomenda esteroides anabolizantes, medicamentos ou doses acima das evidências.</p>`;
    else {
      const p = PV.numProfile(PV.form), t = S.targets(p), g = p.goalMode === 'auto' ? S.autoGoal(p) : { goal: p.goal, why: 'Escolhido por você.' }, w = S.water(p, { training: true });
      body = `<h2>Seu plano inicial</h2><div class="card glow mt"><p class="xs mut b">FASE</p><h2>${esc(D.GOALS[g.goal].n)}</h2><p class="sm mut mt2">${esc(g.why)}</p></div>
<div class="grid2 mt">${[['Calorias', fmt(t.kcal) + ' kcal'], ['Proteína', t.p + ' g'], ['Carboidratos', t.c + ' g'], ['Gorduras', t.f + ' g'], ['Água (dia de treino)', fmt(w.ml / 1000, 1) + ' L'], ['Treino', D.SPLITS[PV.form._split || PV.recSplit(PV.focusOf(PV.form), (PV.form.trainDays || []).length)].n.split(' (')[0]], ['Foco', PV.focusName(PV.focusOf(PV.form))]].map(x => `<div class="tile"><div class="lbl">${x[0]}</div><div class="num" style="font-size:17px">${esc(x[1])}</div></div>`).join('')}</div>
<div class="card mt"><h4>Metodologia</h4><ul class="dots xs mut mt2">${t.explain.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
    }
    return `<div class="steps">${OB.map((_, i) => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div>${body}
<div class="row gap mt" style="margin-top:22px">${s > 0 ? `<button class="btn f1" data-a="obNav" data-v="-1">Voltar</button>` : ''}<button class="btn pri f1" data-a="obNav" data-v="1">${s === OB.length - 1 ? 'Começar' : s === 0 ? 'Configurar' : 'Continuar'}</button></div>${s === 0 ? `<label class="btn ghost w mt2" style="cursor:pointer">${ic('ul', 16)} Já tenho um backup: restaurar meus dados<input type="file" accept="application/json,.json" data-c="importJSON" style="display:none"></label><p class="xs mut c mt2">Use o arquivo de "Exportar tudo" de outra versão do app. Restaura perfil, treinos, dieta e histórico e pula esta configuração.</p>` : ''}`;
  };
  A.obSplit = k => { PV.form._split = k; PV.refreshForm(); };
  A.obExcl = (id, el) => { const a = PV.form._excl || (core().exclude || []).slice(); PV.form._excl = a.includes(id) ? a.filter(x => x !== id) : a.concat(id); el.classList.toggle('on'); };
  A.obSupp = (i, el) => { const a = PV.form._supps; const n = +i; PV.form._supps = a.includes(n) ? a.filter(x => x !== n) : a.concat(n); el.classList.toggle('on'); };
  A.obNav = d => {
    const nx = ui.ob + +d;
    if (+d > 0 && ui.ob === 1) { const err = PV.validProfile(PV.numProfile(PV.form)); if (err) { PV.toast(err, 'bad'); return; } }
    if (+d > 0 && ui.ob === 4 && !(PV.form.trainDays || []).length) { PV.toast('Escolha ao menos um dia de treino', 'bad'); return; }
    if (nx >= OB.length) {
      const f = PV.form, p = PV.numProfile(f);
      ['_ob', '_split', '_excl', '_supps'].forEach(k => delete p[k]);
      St.mut('core', c => {
        c.profile = Object.assign({}, c.profile, p);
        c.onboarded = true;
        if (f._excl) c.exclude = f._excl;
        const had = new Set((c.supps || []).map(x => x.n));
        c.supps = (c.supps || []).concat((f._supps || []).map(i => D.SUPP_PRESETS[i]).filter(x => !had.has(x.n)).map(x => ({ id: PV.uid(), n: x.n, dose: x.dose, unit: x.unit, kcal: x.kcal, p: x.p, c: x.c, f: x.f, meal: x.meal, time: '', stock: '', diet: false, ev: x.ev, key: x.key || '' })));
      });
      St.mut('core', c => { if (c.program) { c.programHist = (c.programHist || []).slice(-4); c.programHist.push(c.program); } c.program = PV.buildProgram(f._split || PV.recSplit(PV.focusOf(p), (p.trainDays || []).length), PV.focusOf(p)); });
      if (!PV.weights().length) St.mut('body', b => { b.weights = (b.weights || []).filter(x => x.d !== today()).concat({ d: today(), kg: p.weight }).sort((a, c) => (a.d < c.d ? -1 : 1)); });
      if (p.waist || p.neck) St.mut('body', b => { const r = { d: today() }; ['waist', 'neck', 'hip', 'shoulders'].forEach(k => { if (p[k]) r[k] = p[k]; }); b.meas = (b.meas || []).filter(x => x.d !== today()).concat(r).sort((a, c) => (a.d < c.d ? -1 : 1)); });
      PV.form = {}; ui.ob = 0; ui.tab = 'home'; PV.render(); PV.toast('Tudo pronto. Bora evoluir!');
      return;
    }
    ui.ob = Math.max(0, nx); PV.render(); window.scrollTo(0, 0);
  };

  /* ---------- Navegação e eventos ---------- */
  A.hideLocalNote = () => { St.mut('core', c => { c.settings.hideLocalNote = true; }); PV.render(); };
  A.nav = v => { PV.form = {}; ui.tab = v; ui.page = null; ui.stack = []; lsSet('tab', v); PV.render(); window.scrollTo(0, 0); };
  A.sub = v => { PV.form = {}; const [k, s] = v.split('|'); ui.sub[k] = s; PV.render(); };
  A.go = v => { const i = v.indexOf(':'); if (i > 0) PV.go(v.slice(0, i), v.slice(i + 1)); else PV.go(v); };
  A.back = () => { ui.page = ui.stack.pop() || null; PV.form = {}; PV.render(); window.scrollTo(0, 0); };
  A.closeSheet = () => PV.closeSheet();
  document.addEventListener('click', e => {
    const lnk = e.target.closest('a[href]');
    if (lnk && !lnk.dataset.a) return; // links externos (ex.: vídeos) abrem normalmente
    const el = e.target.closest('[data-a]'); if (!el) return;
    if (el.tagName === 'LABEL') return;
    const fn = A[el.dataset.a]; if (!fn) return;
    e.preventDefault();
    PV.unlockAudio();
    try { fn(el.dataset.v, el, e); } catch (err) { console.error(err); PV.toast('Erro: ' + err.message, 'bad'); }
  });
  const onField = e => { const el = e.target.closest('[data-c]'); if (!el) return; const fn = C[el.dataset.c]; if (fn) { try { fn(el.type === 'checkbox' ? el.checked : el.value, el, e); } catch (err) { console.error(err); } } };
  document.addEventListener('input', e => { const el = e.target; if (el.matches && el.matches('input:not([type=file]):not([type=range]),textarea')) onField(e); if (el.type === 'range') onField(e); });
  document.addEventListener('change', e => { const el = e.target; if (el.matches && (el.matches('select') || el.type === 'file' || el.type === 'date' || el.type === 'time')) onField(e); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') PV.closeSheet(); if (e.key === 'Enter' && e.target.id === 'chatIn') { e.preventDefault(); A.chatSend(); } });
  window.addEventListener('pagehide', () => St.flushAll());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') St.flushAll(); });
}
