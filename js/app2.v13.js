/* PV FIT AI — Treino, Treino ao vivo, AI Coach e módulos (água, sono, cardio, suplementos, check-in, shape, relatórios, conquistas). */
{
  const D = PVD, S = PVE, PV = window.PV, St = PV.store;
  const { esc, fmt, ic } = PV;
  const { V, P, A, C, ui } = PV;
  const today = PV.today, core = PV.core, prof = PV.prof;
  const kg = v => String(S.r1(+v || 0)).replace('.', ',');
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------- Prescrição de carga (personal) ---------- */
  PV.rx = (id, row) => S.progress(D.EX[id], PV.exHistory(id), row, { inc: (core().incs || {})[id], base: (core().baseLoads || {})[id] });
  PV.rxRow = e => ({ sets: e[1], reps: e[2], rir: PV.deloadOn() ? 3 : e[4] });
  PV.rxBadge = r => {
    const map = { up: ['', '▲ '], down: ['warn', '▼ '], reps: ['n', ''], hold: ['n', '= '], start: ['n', ''] };
    const [cls, ar] = map[r.act] || ['n', ''];
    return `<span class="pill ${cls}">${ar}${esc(r.short || '')}</span>`;
  };
  PV.rxLoad = r => (r.kg == null ? '—' : r.load || kg(r.kg) + ' kg');
  /* Vídeo de execução: o vídeo salvo pelo usuário ou uma busca no YouTube pelo nome do exercício. */
  PV.videoUrl = id => {
    const v = (core().videos || {})[id];
    if (v && /^https:\/\//.test(v)) return v;
    const x = D.EX[id];
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent((x ? x.n : id) + ' execução correta');
  };
  PV.hasVideo = id => !!(core().videos || {})[id];
  PV.vidBtn = (id, small) => `<a class="${small ? 'ib s' : 'btn sm'}" href="${esc(PV.videoUrl(id))}" target="_blank" rel="noopener" aria-label="Ver execução de ${esc((D.EX[id] || {}).n || '')}">${ic('play', small ? 15 : 16)}${small ? '' : ' Ver execução' + (PV.hasVideo(id) ? '' : '')}</a>`;
  A.videoSave = id => {
    const v = String(PV.form.vurl || '').trim();
    if (v && !/^https:\/\/[^\s]+$/.test(v)) { PV.toast('Cole um link começando com https://', 'bad'); return; }
    St.mut('core', c => { c.videos = c.videos || {}; if (v) c.videos[id] = v; else delete c.videos[id]; });
    PV.toast(v ? 'Vídeo salvo para este exercício' : 'Voltou a usar a busca no YouTube'); PV.form = {}; PV.render();
  };
  A.videoClear = id => { St.mut('core', c => { if (c.videos) delete c.videos[id]; }); PV.toast('Voltou a usar a busca no YouTube'); PV.render(); };
  PV.rxList = (dayEx, compact) => dayEx.map((e, i) => {
    const x = D.EX[e[0]], r = PV.rx(e[0], PV.rxRow(e));
    return compact
      ? `<div class="li"><div class="f1"><div class="t sm">${esc(x.n)}</div><div class="s">${r.kg != null ? `<b style="color:var(--ink)">${PV.rxLoad(r)}</b>${esc(r.per)} × ${r.targets.join(' · ')}` : 'calibrar carga'}${r.lastKg != null && r.act !== 'start' ? ` · antes ${x.bw && !r.lastKg ? 'peso corporal' : kg(r.lastKg) + ' kg'}` : ''}</div></div>${PV.rxBadge(r)}${PV.vidBtn(e[0], true)}</div>`
      : `<div class="card tap" data-a="go" data-v="exercicio:${e[0]}"><div class="row gap"><span class="time">${i + 1}</span><div class="f1"><b>${esc(x.n)}</b> ${PV.techTag(e[6], dayEx[i - 1] && dayEx[i - 1][6] === 'bi')}<p class="xs mut">${PV.rxRow(e).sets} × ${esc(e[2])} ${x.iso ? 's' : 'reps'} · descanso ${mmss(e[3])} · RIR ${PV.rxRow(e).rir}${e[5] ? ' · adaptado' : ''}</p>${e[6] && D.TECH[e[6]] ? `<p class="xs mt2" style="color:var(--acc)">${e[6] === 'bi' && dayEx[i + 1] ? 'Bi-set com ' + esc(D.EX[dayEx[i + 1][0]].n) + ': sem descanso entre os dois.' : esc(D.TECH[e[6]].how)}</p>` : ''}</div>${PV.rxBadge(r)}</div>
<div class="sug mt2 ${r.act === 'down' || r.stag ? 'warn' : ''}"><div class="row sb gap"><div class="sm b f1">${esc(r.title)}</div></div>
${r.kg != null ? `<div class="row gap mt2"><div><div class="xs mut">Carga de hoje</div><div class="num" style="font-size:22px;font-weight:700">${PV.rxLoad(r)}<span class="xs mut">${esc(r.per)}</span></div></div><div class="f1"><div class="xs mut">Meta por série</div><div class="b">${r.targets.join(' · ')} ${esc(r.unit)}</div></div></div>` : ''}
<p class="xs mut mt2">${esc(r.why)}</p>${r.stag ? '<p class="xs mt2" style="color:var(--warn)">Sem novo recorde há 3 sessões: considere a semana de recuperação.</p>' : ''}</div><div class="acts">${PV.vidBtn(e[0])}<span class="xs mut" style="align-self:center">${PV.hasVideo(e[0]) ? 'seu vídeo salvo' : 'abre no YouTube'}</span></div></div>`;
  }).join('');
  A.calibrate = () => {
    const pr = PV.program(), ids = Array.from(new Set(pr.order.flatMap(k => pr.days[k].ex.map(e => e[0]))));
    const rows = {}; pr.order.forEach(k => pr.days[k].ex.forEach(e => { rows[e[0]] = rows[e[0]] || e; }));
    const bl = core().baseLoads || {}, incs = core().incs || {};
    PV.form = { _cal: 1 };
    PV.sheet('Suas cargas atuais', `<p class="sm mut">Informe a carga que você usa hoje em cada exercício e quantas repetições faz com ela (deixando ~2 de sobra). O app usa isso para prescrever a carga desde o primeiro treino. Deixe em branco o que não souber.</p>
<p class="xs mut mt2"><b>Incremento:</b> o menor salto de peso disponível na sua academia para aquele exercício (ex.: halteres de 1 em 1 kg, placa de 2,5 kg).</p>
${ids.map(id => { const x = D.EX[id], b = bl[id] || {}, e = rows[id]; return `<div class="card" style="padding:12px;margin-top:8px"><b class="sm">${esc(x.n)}</b><p class="xs mut">faixa ${esc(e[2])} ${x.iso ? 's' : 'reps'}${x.eq === 'halter' ? ' · carga por halter' : ''}${x.bw ? ' · carga = peso adicional (0 se só o corpo)' : ''}</p><div class="grid3 mt2"><label class="f">kg<input type="number" inputmode="decimal" step="0.5" data-c="calF" data-k="${id}|kg" value="${esc(b.kg != null ? b.kg : '')}"></label><label class="f">reps<input type="number" inputmode="numeric" data-c="calF" data-k="${id}|reps" value="${esc(b.reps != null ? b.reps : '')}"></label><label class="f">Incremento<select data-c="calF" data-k="${id}|inc">${[0.5, 1, 1.25, 2, 2.5, 5, 10].map(v => `<option value="${v}" ${(+incs[id] || x.inc) === v ? 'selected' : ''}>${String(v).replace('.', ',')} kg</option>`).join('')}</select></label></div></div>`; }).join('')}
<button class="btn pri w mt" data-a="calSave">Salvar cargas</button>`, { tall: true });
  };
  C.calF = (v, el) => { const [id, f] = el.dataset.k.split('|'); PV.form[id] = PV.form[id] || {}; PV.form[id][f] = v; };
  A.calSave = () => {
    const f = PV.form; let n = 0, bad = 0;
    St.mut('core', c => {
      c.baseLoads = c.baseLoads || {}; c.incs = c.incs || {};
      Object.keys(f).filter(k => D.EX[k]).forEach(id => {
        const v = f[id];
        if (v.inc) c.incs[id] = +v.inc;
        const cur = c.baseLoads[id] || {};
        const kgv = v.kg !== undefined ? v.kg : cur.kg, rp = v.reps !== undefined ? v.reps : cur.reps;
        if ((kgv === '' || kgv == null) && (rp === '' || rp == null)) { delete c.baseLoads[id]; return; }
        if (!(+kgv >= 0 && +kgv <= 500) || !(+rp >= 1 && +rp <= 60)) { bad++; return; }
        c.baseLoads[id] = { kg: +kgv, reps: +rp }; n++;
      });
    });
    if (bad) PV.toast(bad + ' exercício(s) com valores inválidos foram ignorados', 'bad'); else PV.toast(n ? 'Cargas salvas: prescrição atualizada' : 'Incrementos salvos');
    PV.closeSheet(); PV.render();
  };
  C.incOne = (v, el) => { St.mut('core', c => { c.incs = c.incs || {}; c.incs[el.dataset.k] = +v; }); PV.toast('Incremento salvo'); PV.render(); };

  /* ---------- Exercícios e cardios cadastrados pelo usuário ---------- */
  const BASE_CARDIO = Object.assign({}, D.CARDIO);
  PV.syncCustom = () => {
    for (let i = D.EXERCISES.length - 1; i >= 0; i--) if (D.EXERCISES[i].custom) { delete D.EX[D.EXERCISES[i].id]; D.EXERCISES.splice(i, 1); }
    (core().customEx || []).forEach(x => { const e = Object.assign({ steps: [], errs: [], breath: '', alts: [], sec: [], custom: 1 }, x); D.EXERCISES.push(e); D.EX[e.id] = e; });
    Object.keys(D.CARDIO).forEach(k => { if (!BASE_CARDIO[k]) delete D.CARDIO[k]; });
    (core().customCardio || []).forEach(c => { D.CARDIO[c.id] = { n: c.n, met: +c.met, custom: 1 }; });
  };
  const EQ_N = { barra: 'Barra', halter: 'Halteres', maquina: 'Máquina', polia: 'Polia / cabo', smith: 'Smith', peso: 'Peso corporal / outro', barra_fixa: 'Barra fixa' };
  PV.EQ_N = EQ_N;
  A.exNew = id => {
    const x = id ? (core().customEx || []).find(e => e.id === id) : null;
    PV.form = x ? Object.assign({}, x, { prim: x.prim.slice(), sec: (x.sec || []).slice(), steps: (x.steps || []).join('\n'), errs: (x.errs || []).join('\n'), c: x.c ? 1 : 0 }) : { n: '', eq: 'maquina', prim: [], sec: [], c: 0, uni: 0, bw: 0, iso: 0, inc: 2.5, steps: '', errs: '', breath: '' };
    const f = PV.form;
    const mus = (key) => `<div class="chips mt2">${Object.keys(D.MUSCLES).map(m => `<button class="chip ${(f[key] || []).includes(m) ? 'on' : ''}" data-a="ftog" data-v="${key}|${m}">${esc(D.MUSCLES[m])}</button>`).join('')}</div>`;
    const tg = (k, l, d) => `<div class="tog"><div><b class="sm">${l}</b>${d ? `<p class="xs mut">${d}</p>` : ''}</div><button class="sw ${f[k] ? 'on' : ''}" data-a="fsw" data-v="${k}" aria-label="${l}"></button></div>`;
    PV.sheet(x ? 'Editar exercício' : 'Novo exercício', `<div class="fgrid"><div class="full">${PV.fi('n', 'Nome do exercício', f.n, 'text', 'placeholder="Ex.: Remada alta na polia"')}</div>${PV.fs('eq', 'Equipamento', f.eq, Object.keys(EQ_N).map(k => [k, EQ_N[k]]))}${PV.fs('inc', 'Incremento de carga', f.inc, [0, 0.5, 1, 1.25, 2, 2.5, 5, 10].map(v => [v, v ? String(v).replace('.', ',') + ' kg' : 'sem carga']))}</div>
<p class="f mt">Músculo principal (escolha ao menos 1)</p>${mus('prim')}
<p class="f mt">Músculos secundários</p>${mus('sec')}
<div class="mt">${tg('c', 'Exercício composto', 'Multiarticular: recebe série de aquecimento e faixas de força')}${tg('uni', 'Unilateral', 'Registro por lado')}${tg('bw', 'Peso corporal', 'A carga registrada é o peso adicional')}${tg('iso', 'Isometria', 'Registra segundos em vez de repetições')}</div>
<label class="f mt">Como executar (um passo por linha)<textarea data-c="fin" data-k="steps">${esc(f.steps)}</textarea></label>
<label class="f mt">Erros comuns (um por linha)<textarea data-c="fin" data-k="errs">${esc(f.errs)}</textarea></label>
<div class="mt">${PV.fi('breath', 'Respiração', f.breath, 'text', 'placeholder="Ex.: expire ao puxar"')}</div>
<button class="btn pri w mt" data-a="exNewSave" data-v="${x ? esc(x.id) : ''}">Salvar exercício</button>`, { tall: true });
  };
  A.fsw = (k, el) => { PV.form[k] = PV.form[k] ? 0 : 1; el.classList.toggle('on'); };
  A.exNewSave = id => {
    const f = PV.form, n = String(f.n || '').trim();
    if (n.length < 3) { PV.toast('Dê um nome ao exercício', 'bad'); return; }
    if (!(f.prim || []).length) { PV.toast('Escolha o músculo principal', 'bad'); return; }
    if (D.EXERCISES.some(x => x.n.toLowerCase() === n.toLowerCase() && x.id !== id)) { PV.toast('Já existe um exercício com esse nome', 'bad'); return; }
    const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
    const rec = { id: id || 'cx_' + PV.uid(), n, eq: f.eq, prim: f.prim, sec: (f.sec || []).filter(m => !f.prim.includes(m)), inc: +f.inc || 0, c: f.c ? 1 : 0, uni: f.uni ? 1 : 0, bw: f.bw ? 1 : 0, iso: f.iso ? 1 : 0, steps: lines(f.steps).length ? lines(f.steps) : ['Execute com controle e amplitude completa.'], errs: lines(f.errs), breath: f.breath || 'Expire na fase de esforço e inspire ao retornar.', alts: [] };
    St.mut('core', c => { c.customEx = c.customEx || []; const i = c.customEx.findIndex(x => x.id === rec.id); if (i >= 0) c.customEx[i] = Object.assign({}, c.customEx[i], rec); else c.customEx.push(rec); });
    PV.syncCustom(); PV.closeSheet(); PV.toast('Exercício salvo: já aparece na biblioteca e nas trocas'); PV.render();
  };
  A.exDelCustom = id => {
    const pr = PV.program(); const inProg = pr.order.some(k => pr.days[k].ex.some(e => e[0] === id));
    if (inProg) { PV.toast('Remova o exercício do programa antes de excluir', 'bad'); return; }
    const used = St.sessions().some(s => (s.ex || []).some(e => e.id === id));
    PV.confirm('Excluir exercício?', used ? 'Ele sai da biblioteca, mas o histórico de treinos com ele é mantido.' : 'O exercício será removido.', 'Excluir', () => { St.mut('core', c => { if (used) { const x = c.customEx.find(e => e.id === id); x.archived = 1; } else c.customEx = (c.customEx || []).filter(e => e.id !== id); }); PV.syncCustom(); ui.page = null; PV.render(); }, true);
  };
  A.cardioNew = id => {
    const x = id ? (core().customCardio || []).find(c => c.id === id) : null;
    PV.form = x ? Object.assign({}, x) : { n: '', met: 6 };
    PV.sheet(x ? 'Editar atividade' : 'Nova atividade de cardio', `${PV.fi('n', 'Nome', PV.form.n, 'text', 'placeholder="Ex.: Remo ergômetro, natação, futebol"')}
<p class="f mt">Intensidade típica (MET)</p><div class="chips mt2">${[[3.5, 'Leve 3,5'], [5, 'Moderada 5'], [7, 'Vigorosa 7'], [9, 'Intensa 9'], [11, 'Muito intensa 11']].map(([v, l]) => `<button class="chip ${+PV.form.met === v ? 'on' : ''}" data-a="fset" data-v="met|${v}">${l}</button>`).join('')}</div>
<div class="mt">${PV.fi('met', 'Ou informe o MET (1 a 20)', PV.form.met, 'number', 'inputmode="decimal" step="0.1"')}</div>
<p class="note mt2">MET é o gasto da atividade em relação ao repouso. Referências: caminhada 3,5 · bicicleta moderada 6,8 · remo moderado 7 · natação moderada 6 · futebol 7 · corrida 9,8.</p>
<button class="btn pri w mt" data-a="cardioNewSave" data-v="${x ? esc(x.id) : ''}">Salvar atividade</button>`);
  };
  A.cardioNewSave = id => {
    const f = PV.form, n = String(f.n || '').trim(), met = +String(f.met).replace(',', '.');
    if (n.length < 2) { PV.toast('Dê um nome à atividade', 'bad'); return; }
    if (!(met >= 1 && met <= 20)) { PV.toast('MET deve estar entre 1 e 20', 'bad'); return; }
    St.mut('core', c => { c.customCardio = c.customCardio || []; const rec = { id: id || 'cc_' + PV.uid(), n, met }; const i = c.customCardio.findIndex(x => x.id === rec.id); if (i >= 0) c.customCardio[i] = rec; else c.customCardio.push(rec); });
    PV.syncCustom(); PV.closeSheet(); PV.toast('Atividade salva'); PV.render();
  };
  A.cardioDelCustom = id => {
    const used = St.cardio().some(c => c.type === id);
    if (used) { PV.toast('Há registros com esta atividade: ela será mantida para o histórico', 'bad'); return; }
    St.mut('core', c => { c.customCardio = (c.customCardio || []).filter(x => x.id !== id); }); PV.syncCustom(); PV.render();
  };

  /* ---------- Cardio dentro do treino ---------- */
  const LOWER = ['LA', 'LB', 'LG', 'G2', 'C3', 'D4', 'D5'];
  PV.defaultCardio = key => {
    const g = PV.goalInfo().goal, knee = (prof().restr || []).includes('joelho');
    const deficit = ['cutting', 'definicao', 'recomp'].includes(g);
    if (LOWER.includes(key)) return deficit ? { type: knee ? 'bicicleta' : 'caminhada', min: 10, int: 'leve', note: 'desaquecimento' } : null;
    if (deficit) return { type: knee ? 'bicicleta' : 'esteira', min: g === 'cutting' ? 30 : 25, int: 'moderada' };
    const order = PV.program().order.filter(k => !LOWER.includes(k));
    return order.indexOf(key) % 2 === 0 ? { type: 'bicicleta', min: 20, int: 'leve' } : null;
  };
  PV.dayCardio = (key, day) => { day = day || PV.program().days[key]; if (!day) return null; if (day.cardio === undefined) return PV.defaultCardio(key); return day.cardio; };
  PV.cardioTxt = c => c ? `${c.min} min de ${(D.CARDIO[c.type] || { n: c.type }).n.toLowerCase()} (${c.int})` : '';
  A.dayCardio = k => {
    const c = PV.dayCardio(k) || { type: 'esteira', min: 20, int: 'moderada' };
    PV.form = { dct: c.type, dcm: c.min, dci: c.int, _k: k };
    PV.sheet('Cardio do treino · ' + PV.program().days[k].n, `<p class="sm mut">Fica no fim deste treino: o app lembra no treino ao vivo e registra com um toque.</p><div class="fgrid mt"><div class="full">${PV.fs('dct', 'Atividade', c.type, Object.keys(D.CARDIO).map(x => [x, D.CARDIO[x].n]))}</div>${PV.fi('dcm', 'Tempo (min)', c.min, 'number', 'inputmode="numeric"')}${PV.fs('dci', 'Intensidade', c.int, [['leve', 'Leve'], ['moderada', 'Moderada'], ['intensa', 'Intensa']])}</div>
<div class="row gap mt"><button class="btn danger" data-a="dayCardioDel" data-v="${k}">Sem cardio</button><button class="btn pri f1" data-a="dayCardioSave" data-v="${k}">Salvar</button></div><button class="link mt2" data-a="cardioNew">${ic('plus', 14)} Cadastrar outra atividade</button>`);
  };
  A.dayCardioSave = k => { const f = PV.form, m = +f.dcm; if (!(m >= 5 && m <= 180)) { PV.toast('Tempo entre 5 e 180 min', 'bad'); return; } progMut(p => { p.days[k].cardio = { type: f.dct, min: m, int: f.dci }; }); PV.closeSheet(); PV.toast('Cardio salvo no treino'); PV.render(); };
  A.dayCardioDel = k => { progMut(p => { p.days[k].cardio = null; }); PV.closeSheet(); PV.render(); };
  PV.cardioCard = (key, live) => {
    const c = PV.dayCardio(key), a = core().active;
    if (!c) return live ? '' : `<div class="card"><div class="row sb"><div><h3>Cardio do treino</h3><p class="xs mut">Nenhum cardio neste dia.</p></div><button class="btn sm" data-a="dayCardio" data-v="${key}">${ic('plus', 15)} Adicionar</button></div></div>`;
    const done = live && a && a.cardioDone;
    const doneRec = done ? St.cardio().find(x => x.id === a.cardioDone) : null;
    const kcal = doneRec ? doneRec.kcal : PV.cardioEst({ type: c.type, min: c.min, int: c.int }).kcal;
    return `<div class="card ${done ? '' : 'glow'}"><div class="ch">${ic('activity')}<h3>Cardio ${c.note ? '(' + esc(c.note) + ')' : 'pós-treino'}</h3>${done ? `<span class="pill">${ic('check', 13)} Feito</span>` : ''}</div><div class="b">${esc(PV.cardioTxt(c))}</div><p class="xs mut">${doneRec ? fmt(kcal) + ' kcal (' + esc(S.CARDIO_METHOD[doneRec.kcalSrc] || '') + ')' : '≈ ' + fmt(kcal) + ' kcal (estimativa)'} · ${esc(D.GOALS[PV.goalInfo().goal].n)}</p>
<div class="acts">${live ? (done ? `<button class="btn sm" data-a="cardioSheet" data-v="${esc(a.cardioDone)}">${ic('edit', 15)} Editar</button>` : `<button class="btn pri sm" data-a="liveCardioDone">${ic('check', 15)} Concluí o cardio</button>`) : `<button class="btn sm" data-a="dayCardio" data-v="${key}">${ic('edit', 15)} Ajustar</button>`}</div></div>`;
  };
  A.liveCardioDone = () => { const a = core().active, c = PV.dayCardio(a.dayKey); if (!c) return; A.cardioSheet(null, null, null, { type: c.type, min: c.min, int: c.int, fromWorkout: a.id }); };

  /* ---------- ANÁLISE DE EVOLUÇÃO ---------- */
  PV.analysis = (n, unit) => {
    const pr = PV.program(), daysL = pr.order.map(k => pr.days[k]);
    const spp = daysL.length ? daysL.reduce((a, d) => a + d.ex.reduce((b, e) => b + e[1], 0), 0) / daysL.length : 20;
    const ss0 = St.sessions();
    return S.periods({ unit: unit || 'week', n, sessions: ss0, startDate: ss0.length ? ss0[0].date : today(), EX: D.EX, today: today(), isTrainDay: PV.isTrainDay, setsPerSession: spp, incs: core().incs, base: core().baseLoads, cardio: St.cardio() });
  };
  const pctTxt = v => (v == null ? '–' : Math.round(v * 100) + '%');
  const lvl = v => (v == null ? 'var(--track)' : v >= 0.85 ? 'var(--acc)' : v >= 0.6 ? 'var(--warn)' : 'var(--bad)');
  V.analise = () => {
    const u = ui.anU || 'semana';
    const ss = St.sessions();
    const head = `<div class="seg mb">${[['treino', 'Treino a treino'], ['semana', 'Semanal'], ['mes', 'Mensal']].map(([k, l]) => `<button class="${u === k ? 'on' : ''}" data-a="anU" data-v="${k}">${l}</button>`).join('')}</div>`;
    if (!ss.length) return head + `<div class="card empty">${ic('trend', 28, 'acc')}<p class="mt2"><b>A análise começa depois do primeiro treino registrado.</b></p><p class="xs mut">Ela compara o que você fez com o que estava planejado e prescrito (treinos, séries, cargas e repetições), treino a treino, por semana e por mês.</p></div>`;
    const opts = { treino: [8, 12, 20], semana: [4, 8, 12], mes: [3, 6, 12] }[u];
    const n = (ui.anN && ui.anN[u]) || opts[1];
    const chips = `<div class="hs mb">${opts.map(v => `<button class="chip ${n === v ? 'on' : ''}" data-a="anN" data-v="${u}|${v}">${v} ${u === 'treino' ? 'treinos' : u === 'semana' ? 'semanas' : 'meses'}</button>`).join('')}</div>`;
    const full = PV.analysis(u === 'mes' ? n : u === 'semana' ? n : 2, u === 'mes' ? 'month' : 'week');
    const comp = full.comp;
    const val = (t, p) => (t.bw ? (p.kg > 0 ? 'corpo + ' + fmt(p.kg, 1) + ' kg' : 'peso corporal') + ' × ' + p.reps : fmt(p.kg, 1) + ' kg · 1RM ' + fmt(p.b, 1));
    const trendCards = (from) => {
      const tr = S.exerciseTrends(ss, D.EX, from, today());
      const up = tr.filter(t => t.status === 'up'), down = tr.filter(t => t.status === 'down').reverse(), flat = tr.filter(t => t.status === 'flat');
      return { up, down, html: `<div class="card"><div class="ch">${ic('trend')}<h3>O que melhorou</h3><span class="pill">${up.length}</span></div>${up.length ? up.map(t => `<button class="li" style="width:100%;text-align:left" data-a="go" data-v="exercicio:${t.id}"><div class="f1"><div class="t sm">${esc(D.EX[t.id].n)}</div><div class="s">${esc(val(t, t.first))} → ${esc(val(t, t.last))} · ${t.n} sessões</div></div><span class="pill">▲ +${fmt(t.pct, 1)}%</span></button>`).join('') : '<p class="sm mut">Nenhum exercício com evolução clara ainda (precisa de 2+ sessões no período).</p>'}</div>
<div class="card"><div class="ch">${ic('down')}<h3>O que piorou</h3><span class="pill ${down.length ? 'bad' : 'n'}">${down.length}</span></div>${down.length ? down.map(t => `<button class="li" style="width:100%;text-align:left" data-a="go" data-v="exercicio:${t.id}"><div class="f1"><div class="t sm">${esc(D.EX[t.id].n)}</div><div class="s">${esc(val(t, t.first))} → ${esc(val(t, t.last))} · ${t.n} sessões</div></div><span class="pill bad">▼ ${fmt(t.pct, 1)}%</span></button>`).join('') + '<p class="xs mut mt2">Queda de até 5% pode ser variação normal do dia. Se persistir por 3 sessões, o app sugere reduzir a carga ou fazer uma semana de recuperação.</p>' : '<p class="sm mut">Nenhuma regressão no período. 💪</p>'}</div>
${flat.length ? `<div class="card"><h3>Estáveis</h3><p class="sm mut mt2">${flat.map(t => esc(D.EX[t.id].n)).join(' · ')}</p></div>` : ''}` };
    };
    const lastS = ss[ss.length - 1], lc = comp[lastS.id];
    const lastCard = lc && lc.items.length ? `<div class="card"><h3>Último treino x prescrição</h3><p class="xs mut">${esc(lastS.name)} · ${esc(PV.dShort(lastS.date))}</p>${lc.items.map(i => `<div class="li"><span class="dot" style="${i.met ? 'background:var(--acc);color:#03130d' : 'color:var(--warn)'}">${ic(i.met ? 'check' : 'x', 14)}</span><div class="f1"><div class="t sm">${esc(D.EX[i.id].n)}</div><div class="s">prescrito ${i.expKg != null ? (D.EX[i.id].bw && !i.expKg ? 'corpo' : fmt(i.expKg, 1) + ' kg') + ' × ' : ''}${i.targets.join('·')} → feito ${D.EX[i.id].bw && !i.kg ? 'corpo' : fmt(i.kg, 1) + ' kg'} × ${i.reps.join('·')}</div></div><span class="xs b">${pctTxt(i.ratio)}</span></div>`).join('')}</div>` : '';

    if (u === 'treino') {
      const all = S.bySession(ss, D.EX, comp), T = all.slice(-n);
      const cur = T[T.length - 1], prev = T[T.length - 2];
      const avg = S.mean(T.filter(t => t.score != null).map(t => t.score));
      const tc = trendCards(T[0].s.date);
      const ins = [];
      if (cur && prev && cur.score != null && prev.score != null) ins.push(`Último treino: <b>${pctTxt(cur.score)}</b> do esperado, contra <b>${pctTxt(prev.score)}</b> no anterior.`);
      if (cur) ins.push(`No último treino, <b class="up">${cur.up} exercício(s) melhoraram</b> e <b class="dn">${cur.down} pioraram</b> em relação à vez anterior.`);
      const sameDay = all.filter(t => t.s.dayKey === lastS.dayKey);
      if (sameDay.length >= 2) { const a1 = sameDay[sameDay.length - 2], a2 = sameDay[sameDay.length - 1]; ins.push(`${esc(lastS.name.split(' — ')[0])} comparado à última vez: volume ${a2.volumeKg >= a1.volumeKg ? '<span class="up">+' : '<span class="dn">'}${fmt((a2.volumeKg - a1.volumeKg) / (a1.volumeKg || 1) * 100, 1)}%</span>.`); }
      return head + chips + `<div class="card glow"><div class="row gap">${PV.ring(cur.score || 0, 112, 11, lvl(cur.score), `<div><div class="num" style="font-size:28px;font-weight:700">${cur.score != null ? Math.round(cur.score * 100) : '–'}<span class="xs">%</span></div><div class="xs mut">do esperado</div></div>`)}<div class="f1"><p class="xs mut b">ÚLTIMO TREINO</p><div class="b mt2">${esc(lastS.name.split(' — ')[0])} · ${esc(PV.dShort(lastS.date))}</div><div class="sm">Séries <b>${cur.sets}/${cur.planned}</b> · prescrição <b>${pctTxt(cur.prog)}</b></div><div class="sm">Média dos ${T.length} treinos <b>${pctTxt(avg)}</b></div></div></div></div>
${PV.monthCard()}
<div class="card"><h3>% do esperado por treino</h3>${PV.cols(T.map(t => ({ l: PV.dShort(t.s.date).split(' ')[0], v: t.score == null ? 0 : Math.max(2, Math.round(t.score * 100)), c: lvl(t.score) })), { max: 100, goal: 85, goalLabel: 'meta 85%', h: 150 })}
<table class="tbl mt"><thead><tr><th>Treino</th><th class="r">Séries</th><th class="r">Progr.</th><th class="r">Total</th><th class="r">▲/▼</th></tr></thead><tbody>${T.slice().reverse().map(t => `<tr data-a="go" data-v="sessao:${esc(t.s.id)}" style="cursor:pointer"><td><b>${esc(t.s.name.split(' — ')[0])}</b> <span class="xs mut">${esc(PV.dShort(t.s.date))}</span></td><td class="r">${t.sets}/${t.planned}</td><td class="r">${pctTxt(t.prog)}</td><td class="r b" style="color:${lvl(t.score)}">${pctTxt(t.score)}</td><td class="r xs"><span class="up">${t.up}</span>/<span class="dn">${t.down}</span></td></tr>`).join('')}</tbody></table>
<p class="note mt2">Por treino: 50% volume (séries válidas ÷ planejadas) + 50% progressão (carga e repetições feitas ÷ prescrição do dia). ▲/▼ = exercícios que melhoraram ou pioraram em relação à vez anterior. Toque em um treino para ver o detalhe.</p></div>
${ins.length ? `<div class="card"><div class="ch">${ic('spark')}<h3>Leitura do personal</h3></div><ul class="dots sm">${ins.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
${cur && cur.ex.some(e => e.pct != null) ? `<div class="card"><h3>Último treino x vez anterior</h3>${cur.ex.filter(e => e.pct != null).map(e => `<div class="li"><div class="f1 t sm">${esc(D.EX[e.id].n)}</div><span class="pill ${e.pct >= 1 ? '' : e.pct <= -1 ? 'bad' : 'n'}">${e.pct >= 1 ? '▲ +' : e.pct <= -1 ? '▼ ' : '= '}${fmt(e.pct, 1)}%</span></div>`).join('')}<p class="xs mut mt2">Comparação pelo 1RM estimado da melhor série.</p></div>` : ''}
${PV.improveCard(cur.score != null && cur.score < 0.85 ? 'Como subir o índice no próximo treino' : 'O que manter no próximo treino', PV.improve({ sessions: [cur.s], comp, vol: cur.vol, setsDone: cur.sets, plannedSets: cur.planned, from: cur.s.date, to: cur.s.date }))}
${lastCard}${tc.html}`;
    }

    const W = full.periods, unitN = u === 'mes' ? 'mês' : 'semana', pre = u === 'mes' ? 'M' : 'S';
    const lab = w => (u === 'mes' ? ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+w.ws.slice(5, 7) - 1] + '/' + w.ws.slice(2, 4) : PV.dShort(w.ws));
    const cur = W[W.length - 1], prev = W[W.length - 2];
    const valid = W.filter(w => w.score != null && !w.before && (w.planned || w.done));
    const avg = valid.length ? S.mean(valid.map(w => w.score)) : null;
    const best = valid.slice().sort((a, b) => b.score - a.score)[0], worst = valid.slice().sort((a, b) => a.score - b.score)[0];
    const tc = trendCards(W[0].ws);
    const ins = [];
    if (cur && prev && cur.score != null && prev.score != null) ins.push(`Est${u === 'mes' ? 'e mês' : 'a semana'} está em <b>${pctTxt(cur.score)}</b> do esperado${cur.partial ? ' (parcial)' : ''}, contra <b>${pctTxt(prev.score)}</b> no${u === 'mes' ? '' : 'a'} anterior (${cur.score >= prev.score ? '<span class="up">+' : '<span class="dn">'}${Math.round((cur.score - prev.score) * 100)} pontos</span>).`);
    if (worst && best && worst !== best) {
      const cp = [['frequência', worst.freq], ['volume', worst.vol], ['progressão de carga', worst.prog]].filter(x => x[1] != null).sort((a, b) => a[1] - b[1])[0];
      const sl = []; for (let d = worst.ws; d <= worst.we && d <= today(); d = S.addDays(d, 1)) { const r = St.day(d).rec; if (r && r.bed) sl.push(S.sleepHours(r.bed, r.wake)); }
      ins.push(`Pior ${unitN}: <b>${esc(lab(worst))}</b> com ${pctTxt(worst.score)}. O que mais pesou foi a ${cp ? cp[0] + ' (' + pctTxt(cp[1]) + ')' : '—'}${sl.length ? `; sono médio de ${fmt(S.mean(sl), 1)} h` : ''}.`);
      ins.push(`Melhor ${unitN}: <b>${esc(lab(best))}</b> com ${pctTxt(best.score)}${best.prs ? ` e ${best.prs} recorde(s)` : ''}.`);
    }
    if (tc.up.length || tc.down.length) ins.push(`No período, <b class="up">${tc.up.length} exercício(s) evoluíram</b>${tc.up.length ? ` (média +${fmt(S.mean(tc.up.map(t => t.pct)), 1)}%)` : ''} e <b class="dn">${tc.down.length} regrediram</b>${tc.down.length ? ` (média ${fmt(S.mean(tc.down.map(t => t.pct)), 1)}%)` : ''}.`);
    if (lc && lc.items.length) ins.push(`No último treino você cumpriu <b>${lc.items.filter(i => i.met).length} de ${lc.items.length}</b> prescrições de carga e repetições (${pctTxt(lc.ratio)}).`);
    if (tc.down.length >= 3) ins.push('Vários exercícios regredindo ao mesmo tempo costuma indicar fadiga acumulada, déficit calórico alto ou sono ruim: avalie uma semana de recuperação.');
    const volPts = W.filter(w => w.done).map(w => ({ x: w.ws, y: Math.round(w.volumeKg) }));
    return head + chips + `<div class="card glow"><div class="row gap">${PV.ring(cur.score || 0, 112, 11, lvl(cur.score), `<div><div class="num" style="font-size:28px;font-weight:700">${cur.score != null ? Math.round(cur.score * 100) : '–'}<span class="xs">%</span></div><div class="xs mut">do esperado</div></div>`)}<div class="f1"><p class="xs mut b">${u === 'mes' ? 'MÊS ATUAL' : 'SEMANA ATUAL'}${cur.partial ? ' · PARCIAL' : ''}</p><div class="mt2 sm">Treinos <b>${cur.done}/${cur.planned}</b> · séries <b>${cur.setsDone}/${Math.round(cur.plannedSets)}</b></div><div class="sm">Prescrições cumpridas <b>${cur.met}/${cur.judged}</b></div><div class="sm">Média do período <b>${pctTxt(avg)}</b></div><div class="sm">Cardio <b>${cur.cardioMin} min</b> · <b>${fmt(cur.cardioKcal)} kcal</b>${prev && prev.cardioKcal ? ` <span class="xs ${cur.cardioKcal >= prev.cardioKcal ? 'up' : 'dn'}">(${cur.cardioKcal >= prev.cardioKcal ? '+' : ''}${fmt((cur.cardioKcal - prev.cardioKcal) / prev.cardioKcal * 100, 0)}%)</span>` : ''}</div></div></div></div>
${PV.monthCard()}
<div class="card"><h3>% do esperado por ${unitN}</h3>${PV.cols(W.map((w, i) => ({ l: u === 'mes' ? lab(w).split('/')[0] : pre + (i + 1) + (w.partial ? '*' : ''), v: w.score == null ? 0 : Math.max(2, Math.round(w.score * 100)), c: lvl(w.score) })), { max: 100, goal: 85, goalLabel: 'meta 85%', h: 150 })}
<table class="tbl mt"><thead><tr><th>${u === 'mes' ? 'Mês' : 'Semana'}</th><th class="r">Treinos</th><th class="r">Séries</th><th class="r">Progr.</th><th class="r">Cardio</th><th class="r">Total</th></tr></thead><tbody>${W.map((w, i) => `<tr><td><b>${u === 'mes' ? esc(lab(w)) : pre + (i + 1)}</b>${u === 'mes' ? '' : ` <span class="xs mut">${esc(lab(w))}</span>`}</td><td class="r">${w.before ? '<span class="xs mut">antes do início</span>' : w.done + '/' + w.planned}</td><td class="r">${pctTxt(w.vol)}</td><td class="r">${pctTxt(w.prog)}</td><td class="r xs">${w.cardioMin ? w.cardioMin + "'<br>" + fmt(w.cardioKcal) + ' kcal' : '–'}</td><td class="r b" style="color:${lvl(w.score)}">${pctTxt(w.score)}</td></tr>`).join('')}</tbody></table>
<p class="note mt2">% do esperado = 40% frequência (treinos feitos ÷ planejados) + 30% volume (séries válidas ÷ planejadas) + 30% progressão (carga e repetições feitas ÷ prescrição daquele dia). * período em andamento.</p></div>
${ins.length ? `<div class="card"><div class="ch">${ic('spark')}<h3>Leitura do personal</h3></div><ul class="dots sm">${ins.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
${PV.improveCard(cur.score != null && cur.score < 0.85 ? `Como subir o índice ${u === 'mes' ? 'neste mês' : 'nesta semana'}` : 'O que manter', PV.improve({ sessions: ss.filter(x => x.date >= cur.ws && x.date <= cur.we), comp, freq: cur.freq, vol: cur.vol, planned: cur.planned, done: cur.done, setsDone: cur.setsDone, plannedSets: cur.plannedSets, from: cur.ws, to: cur.we, cardioMin: cur.cardioMin, cardioGoal: PV.cardioGoal() * (u === 'mes' ? 4.3 : 1), fraction: Math.min(1, (S.diffDays(today(), cur.ws) + 1) / (S.diffDays(cur.we, cur.ws) + 1)) }))}
${tc.html}${lastCard}
<div class="card"><h3>Volume por ${unitN} (kg)</h3>${PV.chart('anvol', { h: 160, series: [{ pts: volPts, color: 'var(--acc)', area: true }], empty: 'Sem treinos no período' })}</div>`;
  };
  /* Como subir o índice: ações concretas a partir do que puxou o número para baixo. */
  PV.improve = (o) => {
    const out = [], comp = o.comp || {};
    const sessions = o.sessions || [];
    const items = sessions.flatMap(x => (comp[x.id] || { items: [] }).items);
    if (o.freq != null && o.freq < 0.85 && o.planned) {
      const miss = o.planned - o.done;
      out.push({ k: 'freq', t: `Frequência: ${o.done} de ${o.planned} treinos`, a: `Faltaram ${miss} treino(s). Deixe os treinos fixos na agenda no horário de ${esc(prof().trainTime || '18:00')}. Se a rotina não comporta ${(prof().trainDays || []).length} dias, troque para Upper/Lower (4 dias) em Treino → Programa: treinar 4 de 4 vale mais que 4 de 5.` });
    }
    if (o.vol != null && o.vol < 0.9) {
      const miss = Math.round(o.plannedSets - o.setsDone);
      out.push({ k: 'vol', t: `Volume: ${pctTxt(o.vol)} das séries`, a: `Faltaram ~${miss} séries. Termine todas as séries planejadas antes de sair. Com pouco tempo, reduza o descanso dos isoladores para 60 s ou junte dois isoladores em bi-set.` });
    }
    const weak = items.filter(i => i.ratio < 0.95).sort((a, b) => a.ratio - b.ratio).slice(0, 4);
    if (weak.length) {
      out.push({ k: 'prog', t: `Progressão: ${weak.length} exercício(s) abaixo da prescrição`, list: weak.map(i => {
        const x = D.EX[i.id], miss = i.targets.reduce((a, v, j) => a + Math.max(0, v - (i.reps[j] || 0)), 0);
        const K = v => (x && x.bw ? (+v ? 'corpo + ' + fmt(v, 1) + ' kg' : 'só o peso corporal') : fmt(v, 1) + ' kg');
        let tip;
        if (i.expKg != null && i.kg > i.expKg) tip = `Você usou ${K(i.kg)}, acima de ${K(i.expKg)} prescrito, e as repetições caíram. Respeite a carga prescrita para bater ${i.targets.join('·')}.`;
        else if (i.expKg != null && i.kg < i.expKg) tip = `Usou ${K(i.kg)}, abaixo de ${K(i.expKg)} prescrito. Na próxima, comece direto na carga prescrita (aquecimento antes).`;
        else tip = `Faltaram ${miss} repetição(ões) no total. Descanse o tempo completo entre séries e mantenha o RIR alvo; se repetir, o app reduz a carga automaticamente.`;
        return `<b>${esc(x ? x.n : i.id)}</b> (${pctTxt(i.ratio)}): ${tip}`;
      }) });
    }
    if (o.cardioMin != null && o.cardioGoal && ['cutting', 'definicao', 'recomp'].includes(PV.goalInfo().goal)) {
      const prop = o.cardioGoal * (o.fraction || 1);
      if (o.cardioMin < prop * 0.8) out.push({ k: 'cardio', t: `Cardio: ${o.cardioMin} de ~${Math.round(prop)} min previstos`, a: `Faltam ${Math.round(prop - o.cardioMin)} min. Encaixe ${PV.cardioTxt(PV.dayCardio(PV.nextDayKey())) || '20–30 min de cardio leve'} após o próximo treino de superiores ou num dia de descanso.` });
    }
    if (o.from) {
      const days = []; for (let d = o.from; d <= o.to && d <= today(); d = S.addDays(d, 1)) days.push(d);
      const sl = days.map(d => St.day(d).rec).filter(r => r && r.bed).map(r => S.sleepHours(r.bed, r.wake));
      if (sl.length && S.mean(sl) < 7) out.push({ k: 'sono', t: `Sono médio de ${fmt(S.mean(sl), 1)} h`, a: 'Abaixo de 7 h a força e a recuperação caem. Meta: 7–9 h, com horário fixo e sem cafeína à noite.' });
      const logged = days.filter(d => (St.day(d).log || []).length), t = PV.targets();
      if (logged.length) {
        const ap = S.mean(logged.map(d => PV.consumed(d).p));
        if (ap < t.p * 0.9) out.push({ k: 'prot', t: `Proteína média de ${fmt(ap)} g (meta ${t.p} g)`, a: 'Proteína baixa limita a recuperação muscular. Marque as refeições do plano e inclua a fonte proteica em todas.' });
        const ak = S.mean(logged.map(d => PV.consumed(d).kcal));
        if (ak < t.kcal * 0.8) out.push({ k: 'kcal', t: `Calorias médias de ${fmt(ak)} kcal (meta ${fmt(t.kcal)})`, a: 'Comer bem abaixo da meta derruba o desempenho. Priorize pré e pós-treino com carboidrato.' });
      }
    }
    if (!out.length) out.push({ k: 'ok', t: 'Nada puxando o índice para baixo', a: 'Mantenha a consistência: cumpra a prescrição de cada exercício e registre tudo.' });
    return out;
  };
  PV.improveCard = (title, list) => `<div class="card"><div class="ch">${ic('target')}<h3>${esc(title)}</h3></div>${list.map(x => `<div class="sug mt2 ${x.k === 'ok' ? '' : 'warn'}"><div class="sm b">${esc(x.t)}</div>${x.a ? `<p class="xs mut mt2">${x.a}</p>` : ''}${x.list ? `<ul class="dots xs mt2">${x.list.map(l => `<li>${l}</li>`).join('')}</ul>` : ''}</div>`).join('')}</div>`;
  /* Totais do mês (treinos + cardio) com comparação ao mês anterior */
  PV.monthTotals = (m0) => {
    const m1 = S.addDays(S.addMonths(m0, 1), -1), end = m1 < today() ? m1 : today();
    const ss = St.sessions().filter(x => x.date >= m0 && x.date <= m1);
    let planned = 0; for (let d = m0; d <= end; d = S.addDays(d, 1)) if (PV.isTrainDay(d) && !(d === today() && !ss.some(x => x.date === d))) planned++;
    const cs = S.cardioStats(St.cardio(), m0, m1);
    return { m0, m1, partial: m1 > today(), done: ss.length, planned, sets: ss.reduce((a, x) => a + S.sessionSets(x), 0), volume: ss.reduce((a, x) => a + S.sessionVolume(x), 0), prs: ss.reduce((a, x) => a + (x.prs || []).length, 0), timeMin: Math.round(ss.reduce((a, x) => a + ((x.end || x.start) - x.start), 0) / 60000), cardio: cs };
  };
  PV.monthCard = () => {
    const MO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    const c = PV.monthTotals(S.monthStart(today())), p = PV.monthTotals(S.addMonths(today(), -1));
    const dl = (a, b) => (b ? `<span class="xs ${a >= b ? 'up' : 'dn'}">${a >= b ? '▲ +' : '▼ '}${fmt((a - b) / b * 100, 0)}%</span>` : '<span class="xs mut2">—</span>');
    const rows = [
      ['Treinos', `${c.done}/${c.planned}`, c.done, p.done],
      ['Séries válidas', fmt(c.sets), c.sets, p.sets],
      ['Volume levantado', fmt(c.volume) + ' kg', c.volume, p.volume],
      ['Tempo de treino', Math.floor(c.timeMin / 60) + 'h' + String(c.timeMin % 60).padStart(2, '0'), c.timeMin, p.timeMin],
      ['Recordes pessoais', c.prs, c.prs, p.prs],
      ['Cardio: sessões', c.cardio.n, c.cardio.n, p.cardio.n],
      ['Cardio: minutos', c.cardio.min + ' min', c.cardio.min, p.cardio.min],
      ['Cardio: calorias', fmt(c.cardio.kcal) + ' kcal', c.cardio.kcal, p.cardio.kcal],
      ['Cardio: distância', c.cardio.km ? fmt(c.cardio.km, 1) + ' km' : '–', c.cardio.km, p.cardio.km]
    ];
    return `<div class="card"><div class="ch">${ic('cal')}<h3>Total de ${MO[+c.m0.slice(5, 7) - 1]}${c.partial ? ' (até hoje)' : ''}</h3></div><table class="tbl"><thead><tr><th></th><th class="r">Este mês</th><th class="r">vs ${MO[+p.m0.slice(5, 7) - 1].slice(0, 3)}</th></tr></thead><tbody>${rows.map(r => `<tr><td class="mut">${r[0]}</td><td class="r b">${r[1]}</td><td class="r">${dl(r[2], r[3])}</td></tr>`).join('')}</tbody></table>${c.cardio.kcal ? `<p class="xs mut mt2">Cardio: ${fmt(c.cardio.kcalInf)} kcal do relógio + ${fmt(c.cardio.kcalEst)} kcal estimadas.</p>` : ''}${c.partial ? '<p class="xs mut">Mês em andamento: a comparação é com o mês anterior inteiro.</p>' : ''}</div>`;
  };
  A.anU = v => { ui.anU = v; PV.render(); };
  A.anN = v => { const [u, n] = v.split('|'); ui.anN = ui.anN || {}; ui.anN[u] = +n; PV.render(); };
  A.anW = v => { ui.anW = +v; PV.render(); };
  P.biblio = () => PV.head('Exercícios', 'Biblioteca e cadastro') + V.biblioteca();
  P.analise = () => PV.head('Análise de evolução', 'Treinos e exercícios: o que melhorou e o que piorou') + V.analise();

  /* ---------- Estatísticas (gamificação e relatórios) ---------- */
  PV.gameStats = () => {
    const days = St.allDays(), ss = St.sessions(), t = PV.targets();
    let waterDays = 0, protDays = 0, sleepDays = 0, goodSleep = 0, logDays = 0, ws = 0, wsMax = 0;
    Object.keys(days).sort().forEach(d => {
      const day = days[d];
      const wml = (day.water || []).reduce((s, w) => s + (+w.ml || 0), 0);
      if (wml >= PV.waterGoal(d).ml) { waterDays++; ws++; wsMax = Math.max(wsMax, ws); } else ws = 0;
      if ((day.log || []).length) { logDays++; if (PV.consumed(d).p >= t.p * 0.9) protDays++; }
      if (day.rec) { sleepDays++; const h = day.rec.bed ? S.sleepHours(day.rec.bed, day.rec.wake) : null; if (h >= 7) goodSleep++; }
    });
    const per = (prof().trainDays || []).length || 1, wk = {};
    ss.forEach(s => { const w = S.weekStart(s.date); wk[w] = (wk[w] || 0) + 1; });
    const fullWeeks = Object.keys(wk).filter(w => wk[w] >= per).length;
    let logStreak = 0; for (let i = 0; i < 400; i++) { if (PV.dayHasLog(S.addDays(today(), -i))) logStreak++; else if (i > 0) break; }
    return { workouts: ss.length, fullWeeks, waterDays, waterStreakMax: wsMax, protDays, prs: ss.reduce((s, x) => s + (x.prs || []).length, 0), checkins: (St.bodyList('checkins') || []).length, cardio: St.cardio().length, sleepDays, goodSleep, logDays, logStreak };
  };

  /* ---------- TREINO ---------- */
  V.treino = () => {
    const s = ui.sub.treino;
    return `<div class="row sb mb"><h1>Treino</h1><button class="ib" data-a="go" data-v="cardio" aria-label="Cardio">${ic('activity')}</button></div>
${PV.tabs('treino', [['hoje', 'Hoje'], ['analise', 'Análise'], ['programa', 'Programa'], ['historico', 'Histórico'], ['exercicios', 'Exercícios']])}
${s === 'hoje' ? PV.treinoHoje() : s === 'analise' ? V.analise() : s === 'programa' ? V.programa() : s === 'historico' ? V.historico() : V.biblioteca()}`;
  };
  P.treinoDia = () => PV.head('Treino de hoje', '') + PV.treinoHoje();
  PV.deloadOn = () => { const dl = core().deload; return dl && today() <= dl.until; };
  PV.treinoHoje = () => {
    const pr = PV.program(), d = today(), act = core().active, rec = St.day(d).rec, rd = S.readiness(rec || null);
    const key = ui.pickDay && pr.days[ui.pickDay] ? ui.pickDay : PV.nextDayKey(), day = pr.days[key];
    const est = Math.round(day.ex.reduce((s, e) => s + e[1] * (45 + e[3]), 0) / 60 + 10);
    const stagN = pr.order.flatMap(k => pr.days[k].ex).filter(e => S.stagnation(PV.exHistory(e[0]), D.EX[e[0]])).length;
    const total = pr.order.flatMap(k => pr.days[k].ex).length;
    const trainToday = PV.isTrainDay(d), done = PV.sessionsOn(d).length;
    return `${done || St.cardio().some(c => c.d === d) ? PV.todayCardioCard() : ''}${act ? `<div class="card glow tap" data-a="go" data-v="live"><div class="row sb"><div><p class="xs mut b">EM ANDAMENTO</p><h3>${esc(act.name)}</h3></div><button class="btn pri sm">${ic('play', 16)} Continuar</button></div></div>` : ''}
<div class="banner mb">${ic(rd.score == null ? 'moon' : 'heart')}<div>${rd.score == null ? 'Registre seu sono e disposição para o app ajustar o treino de hoje. <a class="link" data-a="go" data-v="sono">Registrar</a>' : `<b>Prontidão ${rd.score}/100.</b> ${esc(rd.advice)}`}</div></div>
${PV.deloadOn() ? `<div class="banner mb">${ic('shield')}<div><b>Semana de recuperação ativa</b> até ${esc(PV.dShort(core().deload.until))}: volume reduzido em ~40% e RIR 3–4. <a class="link" data-a="deloadOff">Encerrar</a></div></div>` : stagN >= Math.max(3, total * 0.3) ? `<div class="banner mb">${ic('info')}<div><b>Possível estagnação em ${stagN} exercícios.</b> Uma semana de recuperação (−40% de volume, RIR 3–4) costuma destravar a progressão. <a class="link" data-a="deloadOn">Aplicar semana de recuperação</a></div></div>` : ''}
${PV.upgradeBanner()}<div class="card glow"><p class="xs mut b">${trainToday ? (done ? 'TREINO DE HOJE CONCLUÍDO · PRÓXIMO' : 'TREINO DE HOJE') : 'HOJE É DESCANSO · PRÓXIMO TREINO'}</p><h2 class="mt2">${esc(day.n)}</h2><p class="sm mut">${esc(day.f)}</p>
<div class="row gap mt2 xs mut"><span>${ic('list', 14)}</span>${day.ex.length} exercícios<span>${ic('clock', 14)}</span>~${est} min<span>${ic('target', 14)}</span>${day.ex.reduce((s, e) => s + e[1], 0)} séries</div>
<div class="hs mt">${pr.order.map(k => `<button class="chip ${k === key ? 'on' : ''}" data-a="pickDay" data-v="${k}">${esc(pr.days[k].n)}</button>`).join('')}</div>
<button class="btn pri w mt" data-a="startWorkout" data-v="${esc(key)}">${ic('play', 18)} Iniciar treino</button></div>
${(() => { const rs = day.ex.map(e => PV.rx(e[0], PV.rxRow(e))); const up = rs.filter(r => r.act === 'up').length, dn = rs.filter(r => r.act === 'down').length, st = rs.filter(r => r.act === 'start').length; return `<div class="sec"><h2>Cargas de hoje</h2><button class="link" data-a="calibrate">${ic('edit', 15)} Informar cargas atuais</button></div>
<div class="card"><div class="row gap2 wrap"><span class="pill">▲ ${up} aumento${up === 1 ? '' : 's'}</span><span class="pill n">= ${rs.length - up - dn - st} manter / somar reps</span>${dn ? `<span class="pill warn">▼ ${dn} redução</span>` : ''}${st ? `<span class="pill n">${st} para calibrar</span>` : ''}</div><p class="xs mut mt2">Prescrição por dupla progressão: a carga sobe quando todas as séries chegam ao topo da faixa com o RIR certo, nunca só porque passou uma semana.</p>${st ? `<button class="btn sm mt2" data-a="calibrate">${ic('edit', 15)} Informar minhas cargas atuais (${st})</button>` : ''}</div>`; })()}
${PV.rxList(day.ex, false)}
${PV.cardioCard(key, false)}
<button class="btn w mt ghost" data-a="pastWorkout">${ic('cal', 16)} Esqueceu de registrar? Lançar treino de outro dia</button>
<div class="row gap2 mt"><button class="btn sm f1" data-a="addEx" data-v="${esc(key)}">${ic('plus', 15)} Exercício neste treino</button><button class="btn sm f1" data-a="exNew">${ic('edit', 15)} Cadastrar exercício</button></div>
<div class="card"><h3>Semana de treino</h3><div class="chips mt2">${[1, 2, 3, 4, 5, 6, 0].map(w => `<span class="chip ${(prof().trainDays || []).includes(w) ? 'on' : ''}">${PV.WD[w].slice(0, 3)}</span>`).join('')}</div><p class="xs mut mt2">A ordem segue a rotação: se faltar um dia, o próximo treino continua de onde parou (nada é pulado).</p></div>`;
  };
  A.pickDay = k => { ui.pickDay = k; PV.render(); };
  A.deloadOn = () => PV.confirm('Semana de recuperação', 'Por 7 dias o app reduz as séries em ~40% e pede RIR 3–4, sem mudar as cargas. Aplicar?', 'Aplicar', () => { St.mut('core', c => { c.deload = { from: today(), until: S.addDays(today(), 6) }; }); PV.render(); });
  A.deloadOff = () => { St.mut('core', c => { c.deload = null; }); PV.render(); };

  V.programa = () => {
    const pr = PV.program(), per = (prof().trainDays || []).length;
    const days = pr.order.map(k => pr.days[k]);
    const vol = S.plannedVolume(days, D.EX, per);
    const heat = {}; const mx = Math.max(...Object.values(vol), 1);
    Object.keys(vol).forEach(m => { if (vol[m] > 0) heat[m] = vol[m] / mx; });
    const show = ['lats', 'delt_side', 'delt_rear', 'chest_up', 'chest', 'abs', 'obliques', 'delt_front', 'midback', 'biceps', 'triceps', 'quads', 'hams', 'glutes', 'calves'];
    return `<div class="card glow"><p class="xs mut b">DIVISÃO ATUAL</p><h3 class="mt2">${esc(pr.custom ? 'Personalizada (baseada em ' + (D.SPLITS[pr.split] || {}).n + ')' : (D.SPLITS[pr.split] || {}).n)}</h3><p class="xs mut">${per} dias por semana · ${esc(D.EQUIP[prof().equip].n)}${(prof().restr || []).length ? ' · respeita: ' + prof().restr.map(r => D.RESTRICT[r].n).join(', ') : ''}</p>
<div class="row gap2 mt"><button class="btn sm" data-a="splitSheet">${ic('swap', 16)} Trocar divisão</button><button class="btn sm" data-a="programPDF">${ic('dl', 16)} PDF</button><button class="btn sm" data-a="go" data-v="perfil">${ic('sliders', 16)} Dias e equipamento</button></div></div>
<div class="card"><h3>Volume semanal planejado</h3><p class="xs mut">Séries por músculo (secundário conta meia série). Faixa recomendada em cinza.</p><div class="mt">${PV.bodyMap(heat, { h: 210 })}</div>
${show.map(m => { const tg = D.VOLUME_TARGET[m] || D.VOLUME_TARGET.default; const v = vol[m]; const st = v < tg[0] ? 'warn' : v > tg[1] + 4 ? 'warn' : ''; return `<div class="mt2"><div class="row sb xs"><span class="b">${esc(D.MUSCLES[m])}${PV.prio().includes(m) ? ' <span class="pill">prioridade</span>' : ''}</span><span class="${st ? 'dn' : 'mut'}">${fmt(v, 1)} séries <span class="mut2">(${tg[0]}–${tg[1]})</span></span></div><div class="pbar" style="height:7px;position:relative"><i style="width:${Math.min(100, v / 24 * 100)}%;background:${st ? 'var(--warn)' : 'var(--acc)'}"></i></div></div>`; }).join('')}</div>
${PV.upgradeBanner()}${PV.programWhy()}
<div class="card"><div class="ch">${ic('abs')}<h3>Abdômen no programa</h3></div>${(() => { const cs = S.coreSets(pr.days, pr.order, per || pr.order.length); const nd = pr.order.filter(k => pr.days[k].ex.some(e => S.isCore(e[0]))).length; return `<p class="sm mt2"><b>${fmt(cs.abs, 1)}</b> séries de abdômen e <b>${fmt(cs.obl, 1)}</b> de oblíquos por semana, em <b>${nd}</b> de ${pr.order.length} treinos.</p><p class="xs mut mt2">Abdômen visível depende de duas coisas: músculo (treino direto 3–4x por semana, com carga e progressão) e baixa gordura corporal (dieta + cardio). Não existe perda de gordura localizada.</p>`; })()}<button class="btn sm mt2" data-a="coreFinisher">${ic('plus', 15)} Adicionar bloco de abdômen a um treino</button></div>
<div class="card"><h3>Técnicas avançadas</h3>${Object.keys(D.TECH).map(t => `<p class="sm mt2">${PV.techTag(t)} ${esc(D.TECH[t].how)}</p>`).join('')}<p class="xs mut mt2">Toque em ${ic('edit', 12)} em qualquer exercício para marcar ou tirar uma técnica.</p></div>
${pr.order.map(k => { const d = pr.days[k]; return `<div class="card"><div class="ch"><h3>${esc(d.n)} <span class="mut sm">· ${esc(d.f)}</span></h3><button class="ib s" data-a="addEx" data-v="${k}" aria-label="Adicionar exercício">${ic('plus', 16)}</button></div>${d.ex.map((e, i) => `<div class="li ${d.ex[i - 1] && d.ex[i - 1][6] === 'bi' ? 'bi2' : ''} ${e[6] === 'bi' ? 'bi1' : ''}"><div class="f1"><div class="t sm">${esc(D.EX[e[0]].n)} ${PV.techTag(e[6], d.ex[i - 1] && d.ex[i - 1][6] === 'bi')}</div><div class="s">${e[1]} × ${esc(e[2])}${D.EX[e[0]].iso ? ' s' : ''} · ${mmss(e[3])} · RIR ${e[4]}${e[5] ? ' · substituiu ' + esc(D.EX[e[5]].n) : ''}${e[6] === 'bi' && d.ex[i + 1] ? ' · com ' + esc(D.EX[d.ex[i + 1][0]].n) : ''}</div></div>${PV.vidBtn(e[0], true)}<button class="ib s" data-a="exEdit" data-v="${k}|${i}" aria-label="Editar">${ic('edit', 15)}</button><button class="ib s" data-a="exSwapP" data-v="${k}|${i}" aria-label="Trocar">${ic('swap', 15)}</button><button class="ib s" data-a="exMove" data-v="${k}|${i}|-1" aria-label="Subir">${ic('up', 15)}</button></div>`).join('')}<div class="li"><span class="dot" style="color:var(--acc)">${ic('activity', 14)}</span><div class="f1"><div class="t sm">Cardio</div><div class="s">${PV.dayCardio(k, d) ? esc(PV.cardioTxt(PV.dayCardio(k, d))) + (d.cardio === undefined ? ' · sugerido' : '') : 'sem cardio'}</div></div><button class="ib s" data-a="dayCardio" data-v="${k}" aria-label="Editar cardio">${ic('edit', 15)}</button></div></div>`; }).join('')}
<div class="row gap2 mt"><button class="btn sm f1" data-a="exNew">${ic('plus', 15)} Cadastrar exercício</button><button class="btn sm f1" data-a="cardioNew">${ic('plus', 15)} Cadastrar cardio</button></div>
<button class="btn w mt ghost" data-a="resetProgram">${ic('refresh', 16)} Restaurar programa recomendado</button>
<p class="note mt">Lógica do programa: exercícios compostos no início (6–10 reps, RIR 2), isoladores depois (10–20 reps, RIR 0–1); dorsais, deltoide lateral/posterior, peitoral superior e abdômen recebem 2–3 estímulos por semana sem negligenciar as pernas.</p>`;
  };
  A.splitSheet = () => PV.sheet('Escolher divisão', Object.keys(D.SPLITS).map(k => `<button class="card tap" style="width:100%;text-align:left;margin-top:8px;${PV.program().split === k ? 'border-color:var(--acc)' : ''}" data-a="setSplit" data-v="${k}"><b>${esc(D.SPLITS[k].n)}</b>${k === 'hibrido' ? ' <span class="pill">recomendado</span>' : ''}<p class="xs mut">${esc(D.SPLITS[k].d)} · ${D.SPLITS[k].days.length} sessões na rotação</p></button>`).join('') + '<p class="note mt">Trocar a divisão substitui o programa atual (o histórico de cargas é mantido).</p>', { tall: true });
  A.setSplit = k => { PV.closeSheet(); St.mut('core', c => { if (c.program) { c.programHist = (c.programHist || []).slice(-4); c.programHist.push(c.program); } c.program = PV.buildProgram(k); }); ui.pickDay = null; PV.toast('Programa atualizado'); PV.render(); };
  A.resetProgram = () => PV.confirm('Restaurar programa?', 'Suas edições manuais serão substituídas pelo programa recomendado da divisão atual.', 'Restaurar', () => { St.mut('core', c => { c.program = PV.buildProgram(c.program ? c.program.split : 'hibrido'); }); PV.render(); });
  const progMut = fn => St.mut('core', c => { fn(c.program); c.program.custom = true; });
  PV.techTag = (t, second) => (second ? '<span class="tech bi">BI-SET 2º</span>' : t && D.TECH[t] ? `<span class="tech ${t}">${D.TECH[t].s}</span>` : '');
  /* Explica a estratégia do programa: por que essa divisão, onde foi o volume extra, abdômen e técnicas */
  PV.programWhy = () => {
    const pr = PV.program(), p = prof(), fo = PV.focus(), prio = PV.prio(), nd = (p.trainDays || []).length || pr.order.length;
    const rec = PV.recSplit(fo, nd), vol = S.plannedVolume(pr.order.map(k => pr.days[k]), D.EX, nd);
    const freq = m => pr.order.filter(k => pr.days[k].ex.some(e => D.EX[e[0]] && (D.EX[e[0]].prim.includes(m)) && e[1] > 0)).length;
    const g = PV.goalInfo().goal, cs = S.coreSets(pr.days, pr.order, nd), absMin = PV.absMin();
    const lines = [];
    lines.push(`<b>Objetivo:</b> ${esc(D.GOALS[g].n)}${fo.length ? ` com foco em <b>${esc(PV.focusName())}</b>` : ' com o corpo desenvolvido por igual'}.`);
    lines.push(`<b>Divisão:</b> ${esc((D.SPLITS[pr.split] || {}).n || 'personalizada')} para ${nd} dias. ${pr.split === rec ? 'É a recomendada para o seu foco e dias.' : `Para o seu foco e ${nd} dias a recomendada seria <b>${esc(D.SPLITS[rec].n)}</b>.`}`);
    if (fo.length) lines.push(`<b>Prioridade:</b> ${prio.filter(m => !['abs', 'obliques'].includes(m)).map(m => `${esc(D.MUSCLES[m])} ${fmt(vol[m] || 0, 1)} séries/sem em ${freq(m)}x`).join(' · ')}. Músculos em foco recebem mais séries e aparecem no começo do treino, quando você está mais forte; os outros ficam no volume de manutenção.`);
    lines.push(`<b>Abdômen:</b> ${fmt(cs.abs, 1)} séries/semana (mínimo ${absMin}). ${fo.some(k => ['abdomen', 'shapev'].includes(k)) ? 'Alto porque está no seu foco.' : 'Dose de manutenção do core: o volume vai para o seu foco.'}`);
    lines.push(`<b>Progressão:</b> dupla progressão por série (reps no topo da faixa com RIR certo → sobe a carga). Nada sobe só porque passou uma semana.`);
    if (['cutting', 'definicao'].includes(g)) lines.push('<b>Em déficit:</b> mantém cargas altas nos compostos para preservar músculo; o volume não aumenta além da sua recuperação.');
    return `<details class="card"><summary class="row sb" style="cursor:pointer;list-style:none"><div class="ch" style="margin:0">${ic('spark')}<h3>Por que seu treino está assim</h3></div>${ic('right', 16)}</summary><ul class="dots sm mt2">${lines.map(l => `<li>${l}</li>`).join('')}</ul></details>`;
  };
  PV.focusBanner = () => {
    const pr = PV.program(), fk = PV.focusKey();
    if (pr.focusKey === undefined || pr.focusKey === fk || core().settings.focusSeen === fk) return '';
    const p = prof(), fo = PV.focus(), rec = PV.recSplit(fo, (p.trainDays || []).length);
    const cur = PV.applyFocusPreview(pr);
    return `<div class="card glow"><div class="ch">${ic('target')}<h3>Seu foco mudou: ${esc(PV.focusName(fo))}</h3></div><p class="sm mt2">Quer adaptar o treino? Nada muda sem a sua aprovação, e o programa atual fica guardado no histórico.</p><ul class="dots sm mt2">${cur.changes.length ? `<li><b>Ajustar o programa atual</b>: ${cur.changes.length} ajuste(s) de volume para ${PV.prio(fo).slice(0, 4).map(m => esc(D.MUSCLES[m])).join(', ')}.</li>` : `<li>O programa atual já tem volume suficiente para esse foco.</li>`}${rec !== pr.split ? `<li><b>Ou trocar para</b> ${esc(D.SPLITS[rec].n)} — recomendada para esse foco.</li>` : ''}</ul><div class="mt">${cur.changes.length ? `<button class="btn pri sm w" data-a="focusApply">${ic('check', 15)} Ajustar o programa atual</button>` : ''}${rec !== pr.split ? `<button class="btn sm w mt2" data-a="focusRebuild" data-v="${rec}">${ic('swap', 15)} Trocar para ${esc(D.SPLITS[rec].n.split(' (')[0])}</button>` : ''}<button class="btn sm ghost w mt2" data-a="focusSkip">Agora não</button></div></div>`;
  };
  PV.applyFocusPreview = pr => { const p = prof(); return S.applyFocus(pr.days, pr.order, PV.focus().length ? PV.prio() : [], { equip: p.equip, restr: p.restr, perWeek: (p.trainDays || []).length || pr.order.length, sessionMin: +p.sessionMin || 75 }); };
  A.focusApply = () => { const r = PV.applyFocusPreview(PV.program()), fk = PV.focusKey(); St.mut('core', c => { c.programHist = (c.programHist || []).slice(-4); c.programHist.push(PV.clone(c.program)); c.program.days = r.days; c.program.focusKey = fk; }); PV.toast('Treino ajustado ao seu foco'); PV.render(); };
  A.focusRebuild = sp => { const fk = PV.focusKey(); St.mut('core', c => { if (c.program) { c.programHist = (c.programHist || []).slice(-4); c.programHist.push(PV.clone(c.program)); } c.program = PV.buildProgram(sp); c.program.focusKey = fk; }); PV.toast('Novo programa criado — o anterior ficou no histórico'); PV.render(); };
  A.focusSkip = () => { const fk = PV.focusKey(); St.mut('core', c => { c.settings.focusSeen = fk; }); PV.render(); };
  PV.upgradeBanner = () => {
    const fb = PV.focusBanner(); if (fb) return fb;
    const pr = PV.program(); if (pr.v >= 9 || core().settings.upgradeSeen === 9) return '';
    const up = PV.programUpgrade(pr);
    if (!up.added.length && !up.tech.length) return '';
    return `<div class="card glow"><div class="ch">${ic('spark')}<h3>Melhorias para o seu programa</h3></div><p class="sm mt2">O app revisou seu treino e sugere:</p><ul class="dots sm mt2">${up.added.map(a => `<li><b>${esc(pr.days[a.k].n)}</b>: bloco de abdômen em bi-set (${a.ids.map(id => esc(D.EX[id].n)).join(' + ')})</li>`).join('')}${up.tech.length ? `<li>Marcar ${up.tech.length} técnicas (drop set, rest-pause, bi-set) nos exercícios em que fazem sentido</li>` : ''}</ul><p class="xs mut mt2">Abdômen: ${fmt(up.before.abs, 1)} → <b>${fmt(up.after.abs, 1)}</b> séries por semana. Seus outros exercícios, cargas e histórico ficam como estão.</p><div class="row gap2 mt"><button class="btn pri sm f1" data-a="applyUpgrade">${ic('check', 15)} Aplicar ao meu programa</button><button class="btn sm ghost" data-a="dismissUpgrade">Agora não</button></div></div>`;
  };
  A.applyUpgrade = () => { const up = PV.programUpgrade(PV.program()); St.mut('core', c => { c.programHist = (c.programHist || []).slice(-4); c.programHist.push(PV.clone(c.program)); c.program.days = up.days; c.program.v = 9; }); PV.toast('Programa atualizado: abdômen e técnicas incluídos'); PV.render(); };
  A.dismissUpgrade = () => { St.mut('core', c => { c.settings.upgradeSeen = 9; }); PV.render(); };
  A.coreFinisher = () => { const pr = PV.program(); PV.sheet('Bloco de abdômen', `<p class="sm mut">Escolha o treino que recebe um bi-set de abdômen (2 exercícios × 3 séries, ~8 min):</p>${pr.order.map(k => `<button class="li" style="width:100%;text-align:left" data-a="coreAdd" data-v="${k}"><div class="f1"><div class="t sm">${esc(pr.days[k].n)}</div><div class="s">${pr.days[k].ex.filter(e => S.isCore(e[0])).length ? 'já tem ' + pr.days[k].ex.filter(e => S.isCore(e[0])).length + ' de core' : 'sem abdômen'}</div></div>${ic('plus', 16)}</button>`).join('')}`, { tall: true }); };
  A.coreAdd = k => {
    const pr = PV.program(), p = prof(), have = new Set(pr.days[k].ex.map(e => e[0]));
    const all = Object.values(pr.days).flatMap(d => d.ex.map(e => e[0]));
    const blk = D.CORE_BLOCKS.slice().sort((a, b) => all.filter(x => x === a[0][0]).length - all.filter(x => x === b[0][0]).length).find(b => !b.some(x => have.has(x[0]))) || D.CORE_BLOCKS[0];
    const rows = S.adaptDay({ ex: blk.map((b, j) => [b[0], b[1], b[2], 45, 1, null, j === 0 ? 'bi' : null]) }, p.equip, p.restr).ex;
    progMut(pp => { rows.forEach(r => pp.days[k].ex.push(r)); });
    PV.closeSheet(); PV.toast('Bloco de abdômen adicionado'); PV.render();
  };
  A.exMove = v => { const [k, i, d] = v.split('|'); const n = +i + +d; progMut(p => { const a = p.days[k].ex; if (n < 0 || n >= a.length) return; [a[i], a[n]] = [a[n], a[i]]; }); PV.render(); };
  A.exEdit = v => {
    const [k, i] = v.split('|'), e = PV.program().days[k].ex[+i];
    PV.form = { es: e[1], er: e[2], ers: e[3], eri: e[4], etech: e[6] || '' };
    PV.sheet(D.EX[e[0]].n, `<div class="fgrid">${PV.fi('es', 'Séries', e[1], 'number', 'inputmode="numeric"')}${PV.fi('er', 'Repetições (ex.: 8-12)', e[2])}${PV.fi('ers', 'Descanso (s)', e[3], 'number', 'inputmode="numeric"')}${PV.fs('eri', 'RIR alvo', e[4], [[0, '0 (falha)'], [1, '1'], [2, '2'], [3, '3'], [4, '4']])}<div class="full">${PV.fs('etech', 'Técnica', e[6] || '', [['', 'Nenhuma (séries normais)'], ['d', 'Drop set (última série)'], ['rp', 'Rest-pause (última série)'], ['f', 'Até a falha (última série)'], ['bi', 'Bi-set com o próximo exercício']])}</div><div class="full">${PV.fs('einc', 'Incremento de carga disponível', (core().incs || {})[e[0]] || D.EX[e[0]].inc, [0.5, 1, 1.25, 2, 2.5, 5, 10].map(v => [v, String(v).replace('.', ',') + ' kg']))}</div></div><div class="row gap mt"><button class="btn danger" data-a="exDel" data-v="${v}">${ic('trash', 16)}</button><button class="btn pri f1" data-a="exSave" data-v="${v}">Salvar</button></div>`);
  };
  A.exSave = v => {
    const [k, i] = v.split('|'), f = PV.form;
    const sets = +f.es, rest = +f.ers;
    if (!(sets >= 1 && sets <= 10) || !/^\d+(\s*-\s*\d+)?$/.test(String(f.er).trim()) || !(rest >= 15 && rest <= 600)) { PV.toast('Valores inválidos (séries 1–10, reps "8-12", descanso 15–600 s)', 'bad'); return; }
    if (f.etech === 'bi' && !PV.program().days[k].ex[+i + 1]) { PV.toast('Bi-set precisa de um exercício depois deste', 'bad'); return; }
    progMut(p => { const e = p.days[k].ex[+i]; e[1] = sets; e[2] = String(f.er).replace(/\s/g, ''); e[3] = rest; e[4] = +f.eri; while (e.length < 7) e.push(null); e[6] = f.etech || null; });
    if (f.einc) { const id = PV.program().days[k].ex[+i][0]; St.mut('core', c => { c.incs = c.incs || {}; c.incs[id] = +f.einc; }); }
    PV.closeSheet(); PV.render();
  };
  A.exDel = v => { const [k, i] = v.split('|'); progMut(p => { p.days[k].ex.splice(+i, 1); }); PV.closeSheet(); PV.render(); };
  PV.altList = id => { const ex = D.EX[id]; const allow = D.EQUIP[prof().equip].allow; const set = new Set(ex.alts); D.EXERCISES.filter(x => x.prim[0] === ex.prim[0] && x.id !== id && !x.archived).forEach(x => set.add(x.id)); return Array.from(set).filter(a => D.EX[a] && (allow.includes(D.EX[a].eq) || D.EX[a].custom)); };
  A.exSwapP = v => { const [k, i] = v.split('|'), e = PV.program().days[k].ex[+i]; PV.sheet('Trocar ' + D.EX[e[0]].n, PV.altList(e[0]).map(a => `<button class="li" style="width:100%;text-align:left" data-a="exSwapPick" data-v="${k}|${i}|${a}"><div class="f1"><div class="t sm">${esc(D.EX[a].n)}</div><div class="s">${D.EX[a].prim.map(m => D.MUSCLES[m]).join(', ')} · ${esc(D.EX[a].eq)}</div></div>${ic('right', 16)}</button>`).join(''), { tall: true }); };
  A.exSwapPick = v => { const [k, i, a] = v.split('|'); progMut(p => { p.days[k].ex[+i][0] = a; p.days[k].ex[+i][5] = null; }); PV.closeSheet(); PV.render(); };
  A.addEx = k => { ui.addTo = k; PV.sheet('Adicionar exercício', `<button class="btn sm mb" data-a="exNew">${ic('plus', 15)} Cadastrar exercício novo</button><input class="in" placeholder="Buscar" data-c="exq"><div id="exr" class="mt2">${PV.exResults('', 'addExPick')}</div>`, { tall: true }); };
  PV.exResults = (q, act) => { const n = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); const allow = D.EQUIP[prof().equip].allow; return D.EXERCISES.filter(x => !x.archived && (allow.includes(x.eq) || x.custom) && (!q || n(x.n + ' ' + x.prim.map(m => D.MUSCLES[m]).join(' ')).includes(n(q)))).map(x => `<button class="li" style="width:100%;text-align:left" data-a="${act}" data-v="${x.id}"><div class="f1"><div class="t sm">${esc(x.n)}</div><div class="s">${x.prim.map(m => D.MUSCLES[m]).join(', ')}${x.sec.length ? ' · sec.: ' + x.sec.map(m => D.MUSCLES[m]).join(', ') : ''}</div></div>${ic('right', 16, 'mut')}</button>`).join(''); };
  C.exq = v => { const r = PV.$('#exr'); if (r) r.innerHTML = PV.exResults(v, ui.addTo === '__live' ? 'liveAddPick' : 'addExPick'); };
  A.addExPick = id => { const c = D.EX[id].c; progMut(p => { p.days[ui.addTo].ex.push([id, 3, c ? '8-10' : '10-15', c ? 120 : 60, c ? 2 : 1]); }); PV.closeSheet(); PV.render(); };

  V.historico = () => {
    const ss = St.sessions().slice().reverse();
    const withH = Array.from(new Set(St.sessions().flatMap(s => (s.ex || []).map(e => e.id)))).filter(id => D.EX[id]);
    const sel = ui.exHist && withH.includes(ui.exHist) ? ui.exHist : withH[0];
    let chartHtml = '';
    if (sel) {
      const h = PV.exHistory(sel), ex = D.EX[sel];
      const bw = false;
      const pts = h.map(e => ({ x: e.date, y: S.r1(S.bestOf(e.sets, ex)) }));
      const top = h.map(e => ({ x: e.date, y: Math.max(...S.working(e.sets).map(s => +s.kg || 0)) }));
      const best = Math.max(...pts.map(p => p.y));
      chartHtml = `<div class="card"><h3>Progressão por exercício</h3><select class="in mt2" data-c="exHist">${withH.map(id => `<option value="${id}" ${id === sel ? 'selected' : ''}>${esc(D.EX[id].n)}</option>`).join('')}</select>
<div class="grid2 mt"><div class="tile"><div class="lbl">${bw ? 'Recorde de reps' : '1RM estimado (recorde)'}</div><div class="num">${bw ? best : kg(best) + ' kg'}</div></div><div class="tile"><div class="lbl">Sessões</div><div class="num">${h.length}</div></div></div>
${PV.chart('exh', { h: 190, series: bw ? [{ pts, color: 'var(--acc)', area: true }] : [{ pts, color: 'var(--acc)', area: true }, { pts: top, color: 'var(--carb)', dash: true }] })}
<div class="legend"><span><i style="background:var(--acc)"></i>${bw ? 'Melhor série (reps)' : '1RM estimado (Epley)'}</span>${bw ? '' : '<span><i style="background:var(--carb)"></i>Carga máxima</span>'}</div>
<table class="tbl mt"><thead><tr><th>Data</th><th>Séries válidas</th><th class="r">Volume</th></tr></thead><tbody>${h.slice().reverse().slice(0, 12).map(e => `<tr><td>${esc(PV.dShort(e.date))}</td><td class="xs">${S.working(e.sets).map(s => (s.t !== 'v' && D.SET_SHORT[s.t] ? D.SET_SHORT[s.t] + ' ' : '') + S.setTxt(s, kg) + (s.rir !== '' && s.rir != null ? '@' + s.rir : '')).join(', ')}</td><td class="r">${fmt(S.working(e.sets).reduce((a, s) => a + S.setVol(s), 0))}</td></tr>`).join('')}</tbody></table></div>`;
    }
    return `${chartHtml}<div class="sec"><h2>Sessões</h2><span class="mut sm">${ss.length}</span></div>${ss.length ? ss.slice(0, 40).map(s => `<div class="card tap" data-a="go" data-v="sessao:${esc(s.id)}"><div class="row sb"><div><b>${esc(s.name)}</b><p class="xs mut">${esc(PV.dLong(s.date))} · ${PV.dur((s.end || s.start) - s.start)}</p></div>${(s.prs || []).length ? `<span class="pill">${ic('trophy', 13)} ${s.prs.length} PR</span>` : ''}</div><div class="mrow mt2"><span><b>${S.sessionSets(s)}</b> séries</span><span><b>${fmt(S.sessionVolume(s))}</b> kg de volume</span><span><b>${(s.ex || []).length}</b> exercícios</span></div></div>`).join('') : '<div class="card empty">Nenhum treino registrado ainda. Inicie pelo botão “Iniciar treino”.</div>'}`;
  };
  C.exHist = v => { ui.exHist = v; PV.render(); };
  V.biblioteca = () => `<button class="btn pri w mb" data-a="exNew">${ic('plus', 18)} Cadastrar exercício</button>${(core().customEx || []).filter(x => !x.archived).length ? `<div class="card mb"><h3>Meus exercícios</h3>${core().customEx.filter(x => !x.archived).map(x => `<div class="li"><button class="f1" style="text-align:left" data-a="go" data-v="exercicio:${esc(x.id)}"><div class="t sm">${esc(x.n)}</div><div class="s">${x.prim.map(m => D.MUSCLES[m]).join(', ')} · ${esc(EQ_N[x.eq] || x.eq)}</div></button><button class="ib s" data-a="exNew" data-v="${esc(x.id)}" aria-label="Editar">${ic('edit', 15)}</button><button class="ib s" data-a="exDelCustom" data-v="${esc(x.id)}" aria-label="Excluir">${ic('trash', 15)}</button></div>`).join('')}</div>` : ''}<input class="in" placeholder="Buscar exercício ou músculo" data-c="libq"><div class="hs mt2">${Object.keys(D.MUSCLES).map(m => `<button class="chip ${ui.libM === m ? 'on' : ''}" data-a="libM" data-v="${m}">${esc(D.MUSCLES[m])}</button>`).join('')}</div><div class="card mt" id="libr">${PV.libResults('')}</div>`;
  PV.libResults = q => { const n = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); return D.EXERCISES.filter(x => !x.archived && (!ui.libM || x.prim.includes(ui.libM) || x.sec.includes(ui.libM)) && (!q || n(x.n).includes(n(q)))).map(x => `<div class="li"><button class="f1" style="text-align:left" data-a="go" data-v="exercicio:${x.id}"><div class="t sm">${esc(x.n)}</div><div class="s">${x.prim.map(m => D.MUSCLES[m]).join(', ')}${PV.hasVideo(x.id) ? ' · vídeo salvo' : ''}</div></button>${PV.vidBtn(x.id, true)}</div>`).join('') || '<div class="empty">Nada encontrado</div>'; };
  C.libq = v => { const r = PV.$('#libr'); if (r) r.innerHTML = PV.libResults(v); };
  A.libM = m => { ui.libM = ui.libM === m ? null : m; PV.render(); };
  P.exercicio = id => {
    const ex = D.EX[id]; if (!ex) return PV.head('Exercício', '');
    const hl = {}; ex.sec.forEach(m => { hl[m] = 's'; }); ex.prim.forEach(m => { hl[m] = 'p'; });
    const h = PV.exHistory(id), best = h.length ? Math.max(...h.map(e => S.bestOf(e.sets, ex))) : 0;
    const q = encodeURIComponent(ex.n + ' execução correta');
    return PV.head(ex.n, ex.prim.map(m => D.MUSCLES[m]).join(' · '), ex.custom ? `<button class="ib" data-a="exNew" data-v="${esc(id)}" aria-label="Editar">${ic('edit')}</button>` : '') + `
<div class="card">${PV.bodyMap(hl, { h: 240 })}<div class="legend" style="justify-content:center"><span><i style="background:var(--acc)"></i>Principal</span><span><i style="background:var(--acc-s)"></i>Secundário</span></div>
<div class="grid2 mt"><div class="tile"><div class="lbl">Músculo principal</div><div class="b sm">${ex.prim.map(m => D.MUSCLES[m]).join(', ')}</div></div><div class="tile"><div class="lbl">Secundários</div><div class="b sm">${ex.sec.map(m => D.MUSCLES[m]).join(', ') || '—'}</div></div></div></div>
${(() => { const pr = PV.program(); let row = null; pr.order.forEach(k => pr.days[k].ex.forEach(e => { if (!row && e[0] === id) row = e; })); const r = PV.rx(id, row ? PV.rxRow(row) : { sets: 3, reps: ex.c ? '8-10' : '10-15', rir: 2 }); return `<div class="card glow"><div class="row sb gap"><h3 class="f1">Prescrição do próximo treino</h3>${PV.rxBadge(r)}</div><p class="sm b mt2">${esc(r.title)}</p>${r.kg != null ? `<p class="sm mt2">Carga: <b>${PV.rxLoad(r)}</b>${esc(r.per)} · meta ${r.targets.join(' · ')} ${esc(r.unit)}</p>` : ''}<p class="xs mut mt2">${esc(r.why)}</p><label class="f mt">Incremento disponível na sua academia<select data-c="incOne" data-k="${id}">${[0.5, 1, 1.25, 2, 2.5, 5, 10].map(v => `<option value="${v}" ${((core().incs || {})[id] || ex.inc) === v ? 'selected' : ''}>${String(v).replace('.', ',')} kg</option>`).join('')}</select></label></div>`; })()}
<div class="card"><h3>Execução</h3><ol class="inst sm">${ex.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
${ex.errs.length ? `<div class="card"><h3>Erros comuns</h3><ul class="dots sm">${ex.errs.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
<div class="card"><h3>Respiração</h3><p class="sm mt2">${esc(ex.breath)}</p><h3 class="mt">RIR e RPE</h3><p class="sm mt2"><b>RIR</b> (repetições em reserva) é quantas reps ainda caberiam: RIR 2 = parou com 2 de sobra. <b>RPE</b> ≈ 10 − RIR (RIR 2 ≈ RPE 8).</p></div>
<div class="card"><h3>Vídeo de execução</h3>${PV.hasVideo(id) ? `<p class="sm mut mt2">Você salvou um vídeo para este exercício.</p><div class="row gap2 mt2 wrap"><a class="btn pri sm" href="${esc(PV.videoUrl(id))}" target="_blank" rel="noopener">${ic('play', 16)} Ver meu vídeo</a><a class="btn sm" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">${ic('play', 16)} Buscar outros</a><button class="btn sm ghost" data-a="videoClear" data-v="${esc(id)}">Remover vídeo</button></div>` : `<p class="sm mut mt2">Abre uma busca no YouTube com vídeos reais deste exercício. Achou um que explica bem? Salve o link abaixo e o botão "Ver execução" passa a abrir direto ele.</p><a class="btn pri sm mt2" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">${ic('play', 16)} Ver execução no YouTube</a>`}
<label class="f mt">${PV.hasVideo(id) ? 'Trocar o link do vídeo' : 'Salvar link de um vídeo (opcional)'}<input type="url" inputmode="url" data-c="fin" data-k="vurl" placeholder="https://www.youtube.com/watch?v=..." value="${esc(PV.form.vurl != null ? PV.form.vurl : ((core().videos || {})[id] || ''))}"></label><button class="btn sm mt2" data-a="videoSave" data-v="${esc(id)}">${ic('check', 15)} Salvar vídeo</button>
<p class="xs mut mt2">No YouTube, toque em Compartilhar → Copiar link e cole aqui. Os vídeos são de terceiros: confira se a execução bate com as instruções acima.</p></div>
<div class="card"><h3>Alternativas</h3>${PV.altList(id).slice(0, 6).map(a => `<button class="li" style="width:100%;text-align:left" data-a="go" data-v="exercicio:${a}"><div class="f1 t sm">${esc(D.EX[a].n)}</div>${ic('right', 16, 'mut')}</button>`).join('')}</div>
${h.length ? `<div class="card"><h3>Seu histórico</h3><p class="sm mut">${h.length} sessões · recorde ${kg(best)} kg (1RM estimado${ex.bw ? ', corpo + carga' : ''})</p>${PV.chart('exd', { h: 160, series: [{ pts: h.map(e => ({ x: e.date, y: S.r1(S.bestOf(e.sets, ex)) })), color: 'var(--acc)', area: true }] })}</div>` : ''}`;
  };
  P.sessao = id => {
    const s = St.sessions().find(x => x.id === id); if (!s) return PV.head('Sessão', '') + '<div class="empty">Sessão não encontrada</div>';
    return PV.head(s.name, PV.dLong(s.date)) + PV.reportBody(s) + `${s.cardio ? '' : `<button class="btn w mt" data-a="cardioFromSession" data-v="${esc(id)}">${ic('activity', 16)} Registrar cardio deste treino</button>`}<button class="btn w mt" data-a="sessDate" data-v="${esc(id)}">${ic('cal', 16)} Mudar a data</button><button class="btn danger w mt" data-a="delSession" data-v="${esc(id)}">${ic('trash', 16)} Excluir sessão</button>`;
  };
  A.sessDate = id => { const ss = St.sessions().find(x => x.id === id); if (!ss) return; PV.form = { sd: ss.date }; PV.sheet('Mudar a data do treino', `<p class="sm mut">Registrou no dia errado? Escolha o dia em que o treino foi feito.</p>${PV.fi('sd', 'Dia do treino', ss.date, 'date', `max="${today()}"`)}<button class="btn pri w mt" data-a="sessDateSave" data-v="${esc(id)}">Salvar</button>`); };
  A.sessDateSave = id => {
    const ss = St.sessions().find(x => x.id === id), nd = PV.form.sd; if (!ss) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nd || '') || nd > today()) { PV.toast('Data inválida', 'bad'); return; }
    if (nd === ss.date) { PV.closeSheet(); return; }
    const shift = (S.parse(nd) - S.parse(ss.date));
    const moved = Object.assign({}, PV.clone(ss), { date: nd, start: ss.start + shift, end: (ss.end || ss.start) + shift });
    St.delSession(ss); St.addSession(moved);
    PV.closeSheet(); PV.toast('Treino movido para ' + PV.dShort(nd)); PV.render();
  };
  A.delSession = id => PV.confirm('Excluir sessão?', 'O histórico de cargas desta sessão será removido.', 'Excluir', () => { const s = St.sessions().find(x => x.id === id); if (s) St.delSession(s); A.back(); }, true);

  /* ---------- TREINO AO VIVO ---------- */
  /* Treino esquecido: registrar em outro dia (data, horário e duração reais), para histórico e análises ficarem corretos. */
  A.pastWorkout = ds => {
    const pr = PV.program();
    PV.form = { _past: 1, pd: /^\d{4}-\d{2}-\d{2}$/.test(ds || '') && ds < today() ? ds : S.addDays(today(), -1), pt: prof().trainTime || '18:00', pdur: 70, pk: PV.nextDayKey() };
    PV.sheet('Registrar treino de outro dia', `<p class="sm mut">Esqueceu de registrar? Escolha o dia e o treino que você fez. As séries vão para essa data e a análise, as cargas e o índice são recalculados.</p>
<div class="fgrid mt">${PV.fi('pd', 'Dia do treino', PV.form.pd, 'date', `max="${today()}" min="${S.addDays(today(), -90)}"`)}${PV.fi('pt', 'Começou às', PV.form.pt, 'time')}${PV.fs('pdur', 'Duração', 70, [[40, '40 min'], [50, '50 min'], [60, '60 min'], [70, '70 min'], [80, '80 min'], [90, '90 min'], [105, '1h45'], [120, '2 h']])}<div class="full">${PV.fs('pk', 'Qual treino', PV.form.pk, pr.order.map(k => [k, pr.days[k].n + ' — ' + pr.days[k].f]))}</div></div>
<button class="btn pri w mt" data-a="pastGo">${ic('edit', 16)} Preencher as séries</button>`, { tall: true });
  };
  A.pastGo = () => {
    const f = PV.form;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.pd || '') || f.pd > today() || f.pd < S.addDays(today(), -90)) { PV.toast('Escolha um dia dos últimos 90 dias', 'bad'); return; }
    if (!/^\d{2}:\d{2}$/.test(f.pt || '')) { PV.toast('Informe o horário', 'bad'); return; }
    const start = new Date(f.pd + 'T' + f.pt + ':00').getTime();
    if (start > Date.now()) { PV.toast('Esse horário ainda não chegou', 'bad'); return; }
    PV.closeSheet();
    A.startWorkout(f.pk, { date: f.pd, start, dur: +f.pdur || 70 });
  };
  A.startWorkout = (key, opt) => {
    opt = opt && typeof opt === 'object' && opt.date ? opt : null;
    const act = core().active;
    if (act) { if (act.dayKey === key) { PV.go('live'); return; } PV.confirm('Treino em andamento', `Você tem "${act.name}" em andamento. Descartar e iniciar outro?`, 'Descartar e iniciar', () => { St.mut('core', c => { c.active = null; }); A.startWorkout(key); }, true); return; }
    const pr = PV.program(), day = pr.days[key]; if (!day) return;
    const deload = PV.deloadOn(), rd = S.readiness(St.day(today()).rec || null);
    const ex = day.ex.map((e, idx) => {
      const x = D.EX[e[0]];
      const n = deload ? Math.max(1, Math.round(e[1] * 0.6)) : e[1];
      const tech = deload ? (e[6] === 'bi' ? 'bi' : null) : (e[6] || null); // na semana de recuperação só fica o bi-set
      const sug = PV.rx(e[0], { sets: n, reps: e[2], rir: deload ? 3 : e[4] });
      const kgS = sug.kg != null ? sug.kg : '';
      const sets = [];
      if (x.c && idx < 3 && kgS) sets.push({ t: 'w', kg: S.roundTo(kgS * 0.5, x.inc || 1), reps: 10, rir: '', done: false });
      for (let i = 0; i < n; i++) sets.push({ t: tech === 'bi' ? 'bi' : 'v', kg: kgS, reps: '', rir: '', done: false, target: sug.targets[i] });
      if (tech && tech !== 'bi') PV.initTech(sets[sets.length - 1], tech, (core().incs || {})[e[0]] || x.inc);
      return { id: e[0], plan: { sets: n, reps: e[2], rest: e[3], rir: deload ? 3 : e[4], tech }, sets };
    });
    ex.forEach((e, j) => { if (e.plan.tech === 'bi' && ex[j + 1]) ex[j + 1].plan.biOf = true; else if (e.plan.tech === 'bi') { e.plan.tech = null; e.sets.forEach(z => { if (z.t === 'bi') z.t = 'v'; }); } });
    St.mut('core', c => { c.active = { id: PV.uid(), dayKey: key, name: day.n + ' — ' + day.f, date: opt ? opt.date : today(), start: opt ? opt.start : Date.now(), past: opt ? { dur: opt.dur } : null, cur: 0, ex, restEnd: 0, deload, lowReady: !opt && rd.score != null && rd.score < 50 }; });
    ui.pickDay = null; PV.go('live');
  };
  const actMut = fn => St.mut('core', c => { if (c.active) fn(c.active); });
  /* Cabeça do exercício (nome, músculos, prescrição do dia) */
  PV.liveHead = (a, i, compact) => {
    const e = a.ex[i], ex = D.EX[e.id], h = PV.exHistory(e.id), last = h[h.length - 1], sug = PV.rx(e.id, e.plan);
    const best = h.length ? Math.max(...h.map(x => S.bestOf(x.sets, ex))) : 0;
    const tech = e.plan.tech || (e.sets.find(z => z.t === 'd' || z.t === 'rp' || z.t === 'f') || {}).t;
    return `<div class="row gap mt2"><div class="live-ex f1">${esc(ex.n)}</div>${PV.vidBtn(e.id)}</div>
  <p class="sm mut">${ex.prim.map(m => D.MUSCLES[m]).join(', ')}${ex.sec.length ? ' · ' + ex.sec.map(m => D.MUSCLES[m]).join(', ') : ''}</p>
  <div class="mrow mt2"><span><b>${e.plan.sets} × ${esc(e.plan.reps)}</b> ${ex.iso ? 's' : 'reps'}</span><span>descanso <b>${e.plan.tech === 'bi' ? 'só após o par' : mmss(e.plan.rest)}</b></span><span>RIR alvo <b>${e.plan.rir}</b> (RPE ${10 - e.plan.rir})</span>${ex.uni ? '<span><b>por lado</b></span>' : ''}${ex.bw ? '<span>carga = <b>adicional</b></span>' : ''}</div>
  ${tech && D.TECH[tech] && tech !== 'bi' ? `<div class="techbox mt2">${PV.techTag(tech)} <span class="xs">${esc(D.TECH[tech].how)}</span></div>` : ''}
  ${last ? `<p class="sm mt2">Última vez (${esc(PV.dShort(last.date))}): <b>${S.working(last.sets).map(z => S.setTxt(z, kg)).join(' · ')}</b>${best && !compact ? ` <span class="mut xs">· recorde ${kg(best)} kg 1RM est.${ex.bw ? ' (corpo + carga)' : ''}</span>` : ''}</p>` : ''}
  <div class="sug mt2 ${sug.act === 'down' ? 'warn' : ''}"><div class="row sb gap"><div class="sm b f1">${esc(sug.title)}</div>${PV.rxBadge(sug)}</div>${sug.kg != null ? `<div class="row gap mt2"><div><div class="xs mut">Carga de hoje</div><div class="num" style="font-size:24px;font-weight:700;color:var(--acc)">${PV.rxLoad(sug)}<span class="xs mut">${esc(sug.per)}</span></div></div><div class="f1"><div class="xs mut">Meta por série</div><div class="b">${sug.targets.join(' · ')} ${esc(sug.unit)}</div></div></div>` : ''}${compact ? '' : `<p class="xs mut mt2">${esc(sug.why)}</p>`}</div>`;
  };
  /* Tabela de séries com sub-linhas de drop set (quedas) e rest-pause (mini-séries) */
  PV.liveSets = (a, i) => {
    const e = a.ex[i], ex = D.EX[e.id];
    const rirSel = (k, v, attr) => `<select ${attr} aria-label="RIR"><option value="">–</option>${[0, 1, 2, 3, 4].map(r => `<option value="${r}" ${String(v) === String(r) ? 'selected' : ''}>${r}${r === 4 ? '+' : ''}</option>`).join('')}</select>`;
    const rows = e.sets.map((z, k) => {
      const num = z.t === 'w' ? 'A' : e.sets.slice(0, k + 1).filter(x => x.t !== 'w').length;
      let h = `<div class="set ${z.done ? 'done' : ''} ${z.t === 'd' || z.t === 'rp' ? 'has-sub' : ''}" data-row="${i}|${k}"><span class="n">${num}</span><select data-c="setF" data-k="${i}|${k}|t" aria-label="Tipo de série">${Object.keys(D.SET_TYPES).map(t => `<option value="${t}" ${z.t === t ? 'selected' : ''}>${D.SET_SHORT[t]}</option>`).join('')}</select><input type="number" inputmode="decimal" step="0.5" value="${esc(z.kg)}" placeholder="kg" data-c="setF" data-k="${i}|${k}|kg" aria-label="Carga"><input type="number" inputmode="numeric" value="${esc(z.reps)}" placeholder="${z.target || S.parseReps(e.plan.reps)[1]}" data-c="setF" data-k="${i}|${k}|reps" aria-label="Repetições">${rirSel(k, z.rir, `data-c="setF" data-k="${i}|${k}|rir"`)}<button class="ok" data-a="setDone" data-v="${i}|${k}" aria-label="Concluir série">${ic('check', 18)}</button></div>`;
      if (z.t === 'd') {
        h += (z.drops || []).map((d, j) => `<div class="set sub ${z.done ? 'done' : ''}"><span class="n">↳</span><span class="lbl">queda ${j + 1}</span><input type="number" inputmode="decimal" step="0.5" value="${esc(d.kg)}" placeholder="kg" data-c="dropF" data-k="${i}|${k}|${j}|kg" aria-label="Carga da queda ${j + 1}"><input type="number" inputmode="numeric" value="${esc(d.reps)}" placeholder="reps" data-c="dropF" data-k="${i}|${k}|${j}|reps" aria-label="Repetições da queda ${j + 1}"><span></span><button class="ib s" data-a="subDel" data-v="${i}|${k}|${j}" aria-label="Remover queda">${ic('minus', 14)}</button></div>`).join('');
        h += `<div class="subacts"><button class="link xs" data-a="subAdd" data-v="${i}|${k}">${ic('plus', 13)} queda</button><span class="xs mut">Ex.: 40×10 → 30×10 → 20×10</span></div>`;
      }
      if (z.t === 'rp') {
        h += (z.mini || []).map((r, j) => `<div class="set sub ${z.done ? 'done' : ''}"><span class="n">↳</span><span class="lbl">pausa ${j + 1}</span><span class="xs mut c">${z.kg !== '' && z.kg != null ? kg(z.kg) + ' kg' : 'mesma'}</span><input type="number" inputmode="numeric" value="${esc(r)}" placeholder="reps" data-c="miniF" data-k="${i}|${k}|${j}" aria-label="Repetições após a pausa ${j + 1}"><span></span><button class="ib s" data-a="subDel" data-v="${i}|${k}|${j}" aria-label="Remover mini-série">${ic('minus', 14)}</button></div>`).join('');
        h += `<div class="subacts"><button class="link xs" data-a="subAdd" data-v="${i}|${k}">${ic('plus', 13)} mini-série</button><span class="xs mut">15–20 s de pausa · ex.: 10 + 4 + 3</span></div>`;
      }
      return h;
    }).join('');
    return `<div class="sets"><div class="set set-h"><span class="c">#</span><span>Tipo</span><span class="c">kg</span><span class="c">${ex.iso ? 'seg' : 'reps'}</span><span class="c">RIR</span><span></span></div>${rows}</div>
  <div class="acts"><button class="btn sm" data-a="setAdd" data-v="${i}">${ic('plus', 16)} Série</button><button class="btn sm" data-a="setDel" data-v="${i}">${ic('minus', 16)} Série</button><button class="btn sm" data-a="liveSwap" data-v="${i}">${ic('swap', 16)} Trocar</button><button class="btn sm" data-a="liveTech" data-v="${i}">${ic('zap', 16)} Técnica</button><button class="btn sm" data-a="liveMove" data-v="${i}|-1" aria-label="Subir">${ic('up', 16)}</button><button class="btn sm" data-a="liveMove" data-v="${i}|1" aria-label="Descer">${ic('down', 16)}</button></div>`;
  };
  PV.howTo = ex => `<details class="mt"><summary class="sm b" style="cursor:pointer">Como executar</summary><ol class="inst sm">${ex.steps.map(z => `<li>${esc(z)}</li>`).join('')}</ol><p class="xs mut mt2"><b>Erros comuns:</b> ${ex.errs.map(esc).join(' ')}</p><p class="xs mut mt2"><b>Respiração:</b> ${esc(ex.breath)}</p><div style="max-width:260px;margin:10px auto 0">${PV.bodyMap(Object.assign({}, ...ex.sec.map(m => ({ [m]: 's' })), ...ex.prim.map(m => ({ [m]: 'p' }))), { h: 170 })}</div></details>`;
  PV.biHead = (a, i) => (a.ex[i] && a.ex[i].plan.tech === 'bi' && a.ex[i + 1] ? i : a.ex[i - 1] && a.ex[i - 1].plan.tech === 'bi' && a.ex[i].plan.biOf ? i - 1 : -1);
  P.live = () => {
    const a = core().active;
    if (!a) return PV.head('Treino', '') + '<div class="card empty">Nenhum treino em andamento.</div>';
    const i = Math.min(a.cur, a.ex.length - 1), bh = PV.biHead(a, i);
    const first = bh >= 0 ? bh : i, lastI = bh >= 0 ? bh + 1 : i;
    const nxt = a.ex[lastI + 1];
    const exDone = x => x.sets.some(z => z.done) && x.sets.filter(z => z.t !== 'w').every(z => z.done);
    const doneEx = a.ex.filter(exDone).length;
    const body = bh >= 0
      ? `<div class="card glow"><p class="xs mut b">EXERCÍCIOS ${bh + 1} E ${bh + 2} DE ${a.ex.length}</p><div class="techbox mt2">${PV.techTag('bi')} <span class="xs">Faça uma série de <b>A</b> e, sem descanso, uma série de <b>B</b>. O descanso começa quando você conclui a série de B.</span></div>
  <p class="xs b mt" style="color:var(--acc)">A</p>${PV.liveHead(a, bh, true)}${PV.liveSets(a, bh)}${PV.howTo(D.EX[a.ex[bh].id])}</div>
  <div class="card glow"><p class="xs b" style="color:var(--acc)">B</p>${PV.liveHead(a, bh + 1, true)}${PV.liveSets(a, bh + 1)}${PV.howTo(D.EX[a.ex[bh + 1].id])}</div>`
      : `<div class="card glow"><p class="xs mut b">EXERCÍCIO ${i + 1} DE ${a.ex.length}</p>${PV.liveHead(a, i)}${PV.liveSets(a, i)}${PV.howTo(D.EX[a.ex[i].id])}</div>`;
    return `<div class="ph"><button class="ib" data-a="back" aria-label="Minimizar">${ic('down')}</button><div class="f1"><h1 style="font-size:17px">${esc(a.name)}</h1><p class="mut sm">${a.past ? esc(PV.dLong(a.date)) + ' · ' + a.past.dur + ' min' : `<span id="elapsed">${PV.dur(Date.now() - a.start)}</span>`} · ${doneEx}/${a.ex.length} exercícios${a.deload ? ' · recuperação' : ''}</p></div><button class="btn pri sm" data-a="finishWorkout">Finalizar</button></div>
${a.past ? `<div class="banner mb" style="border-color:var(--warn)">${ic('cal')}<div class="sm">Registrando o treino de <b>${esc(PV.dLong(a.date))}</b>. Preencha as séries que você fez e toque em ✓ em cada uma (o descanso não é cronometrado).</div></div>` : ''}
${a.lowReady ? `<div class="banner mb">${ic('heart')}<div>Prontidão baixa hoje. <a class="link" data-a="liveReduce">Remover 1 série de cada exercício</a> ou mantenha RIR 2+.</div></div>` : ''}
<div class="hs mb">${a.ex.map((x, j) => { const dn = exDone(x); const on = j >= first && j <= lastI; return `<button class="chip ${on ? 'on' : ''}" data-a="liveGo" data-v="${j}" style="${dn ? 'opacity:.55' : ''}">${dn ? ic('check', 14) : j + 1 + '.'} ${esc(D.EX[x.id].n.split(' ').slice(0, 2).join(' '))}${x.plan.tech === 'bi' ? ' +' : ''}</button>`; }).join('')}</div>
${body}
<div class="row gap mt"><button class="btn f1" data-a="liveGo" data-v="${first - 1}" ${first === 0 ? 'disabled' : ''}>${ic('left', 18)} Anterior</button><button class="btn pri f1" data-a="liveGo" data-v="${lastI + 1}" ${!nxt ? 'disabled' : ''}>Próximo ${ic('right', 18)}</button></div>
${nxt ? `<p class="sm mut c mt2">Próximo: <b>${esc(D.EX[nxt.id].n)}</b>${nxt.plan.tech === 'bi' && a.ex[lastI + 2] ? ' + ' + esc(D.EX[a.ex[lastI + 2].id].n) + ' (bi-set)' : ''}</p>` : '<p class="sm mut c mt2">Último exercício. Finalize para ver o relatório.</p>'}
${!nxt ? PV.cardioCard(a.dayKey, true) : ''}
<div class="row gap2 mt"><button class="btn ghost f1" data-a="liveAdd">${ic('plus', 16)} Exercício</button><button class="btn ghost f1" data-a="liveCore">${ic('abs', 16)} Abdômen extra</button></div>
<div id="restBar"></div><div style="height:90px"></div>`;
  };
  PV.afterRender = () => { PV.paintRest(); };
  PV.initTech = (set, t, inc) => {
    set.t = t;
    if (t === 'd' && !(set.drops && set.drops.length)) set.drops = S.dropPlan(set.kg, inc);
    if (t === 'rp' && !(set.mini && set.mini.length)) set.mini = ['', ''];
  };
  C.setF = (v, el) => {
    const [i, k, f] = el.dataset.k.split('|');
    actMut(a => { const z = a.ex[+i].sets[+k]; if (f === 't') PV.initTech(z, v, (core().incs || {})[a.ex[+i].id] || D.EX[a.ex[+i].id].inc); else z[f] = f === 'rir' ? v : (v === '' ? '' : +v); if (f === 'kg' && z.t === 'd' && z.drops && z.drops.every(d => d.reps === '' || d.reps == null)) z.drops = S.dropPlan(z.kg, (core().incs || {})[a.ex[+i].id] || D.EX[a.ex[+i].id].inc); });
    if (f === 't') PV.render();
  };
  C.dropF = (v, el) => { const [i, k, j, f] = el.dataset.k.split('|'); actMut(a => { const z = a.ex[+i].sets[+k]; z.drops = z.drops || []; z.drops[+j][f] = v === '' ? '' : +v; }); };
  C.miniF = (v, el) => { const [i, k, j] = el.dataset.k.split('|'); actMut(a => { const z = a.ex[+i].sets[+k]; z.mini = z.mini || []; z.mini[+j] = v === '' ? '' : +v; }); };
  A.subAdd = v => { const [i, k] = v.split('|').map(Number); actMut(a => { const z = a.ex[i].sets[k]; if (z.t === 'd') { z.drops = z.drops || []; const l = z.drops[z.drops.length - 1]; const base = l && l.kg !== '' ? +l.kg : +z.kg; z.drops.push({ kg: base ? S.roundTo(base * 0.75, D.EX[a.ex[i].id].inc || 1) : '', reps: '' }); } else { z.mini = z.mini || []; z.mini.push(''); } }); PV.render(); };
  A.subDel = v => { const [i, k, j] = v.split('|').map(Number); actMut(a => { const z = a.ex[i].sets[k]; if (z.t === 'd') z.drops.splice(j, 1); else z.mini.splice(j, 1); }); PV.render(); };
  A.liveTech = i => { const e = core().active.ex[+i]; PV.sheet('Técnica em ' + D.EX[e.id].n, `<p class="sm mut">Aplica a técnica na última série (ou em todas, no bi-set). Você também pode mudar o tipo de qualquer série na coluna "Tipo".</p>${[['', 'Séries normais'], ['d', 'Drop set'], ['rp', 'Rest-pause'], ['f', 'Até a falha'], ['bi', 'Bi-set com o próximo exercício']].map(t => `<button class="li" style="width:100%;text-align:left" data-a="liveTechPick" data-v="${i}|${t[0]}"><div class="f1"><div class="t sm">${t[1]} ${t[0] ? PV.techTag(t[0]) : ''}</div>${t[0] ? `<div class="s">${esc(D.TECH[t[0]].how)}</div>` : ''}</div>${(e.plan.tech || '') === t[0] ? ic('check', 16) : ''}</button>`).join('')}`, { tall: true }); };
  A.liveTechPick = v => {
    const [i0, t] = v.split('|'), i = +i0, a = core().active;
    if (t === 'bi' && !a.ex[i + 1]) { PV.toast('Bi-set precisa de um exercício depois deste', 'bad'); return; }
    actMut(x => {
      const e = x.ex[i], inc = (core().incs || {})[e.id] || D.EX[e.id].inc;
      if (e.plan.tech === 'bi' && x.ex[i + 1]) x.ex[i + 1].plan.biOf = false;
      e.sets.forEach(z => { if (z.t !== 'w' && !z.done) { z.t = 'v'; delete z.drops; delete z.mini; } });
      e.plan.tech = t || null;
      if (t === 'bi') { e.sets.forEach(z => { if (z.t !== 'w' && !z.done) z.t = 'bi'; }); x.ex[i + 1].plan.biOf = true; }
      else if (t) { const open = e.sets.filter(z => z.t !== 'w' && !z.done); if (open.length) PV.initTech(open[open.length - 1], t, inc); }
    });
    PV.closeSheet(); PV.render();
  };
  A.liveCore = () => {
    const a = core().active, have = new Set(a.ex.map(e => e.id)), p = prof();
    const blk = D.CORE_BLOCKS.find(b => !b.some(x => have.has(x[0]))) || D.CORE_BLOCKS[0];
    const rows = S.adaptDay({ ex: blk.map(b => [b[0], b[1], b[2], 45, 1]) }, p.equip, p.restr).ex;
    actMut(x => {
      const start = x.ex.length;
      rows.forEach((r, j) => { const sug = PV.rx(r[0], { sets: r[1], reps: r[2], rir: 1 }); x.ex.push({ id: r[0], plan: { sets: r[1], reps: r[2], rest: 45, rir: 1, tech: j === 0 && rows.length === 2 ? 'bi' : null, biOf: j === 1 }, sets: Array.from({ length: r[1] }, (_, n) => ({ t: j === 0 && rows.length === 2 ? 'bi' : 'v', kg: sug.kg != null ? sug.kg : '', reps: '', rir: '', done: false, target: sug.targets[n] })) }); });
      x.cur = start;
    });
    PV.toast('Finalizador de abdômen adicionado (bi-set)'); PV.render(); window.scrollTo(0, 0);
  };
  A.setDone = v => {
    const [i, k] = v.split('|').map(Number), a = core().active, s = a.ex[i].sets[k], ex = D.EX[a.ex[i].id];
    if (!s.done) {
      const row = document.querySelector(`[data-row="${i}|${k}"]`);
      const rIn = row && row.querySelector('[data-k$="|reps"]'), kIn = row && row.querySelector('[data-k$="|kg"]');
      let reps = s.reps !== '' ? s.reps : (rIn && rIn.value !== '' ? +rIn.value : '');
      if (reps === '' && rIn && rIn.placeholder) reps = +rIn.placeholder;
      const kgv = kIn && kIn.value !== '' ? +kIn.value : s.kg;
      if (!(+reps > 0)) { PV.toast('Informe as repetições', 'bad'); return; }
      if (!ex.bw && !(kgv >= 0)) { PV.toast('Informe a carga', 'bad'); return; }
      const h = PV.exHistory(a.ex[i].id), prev = h.length ? Math.max(...h.map(x => S.bestOf(x.sets, ex))) : 0;
      actMut(x => { const ss = x.ex[i].sets[k]; ss.reps = +reps; ss.kg = kgv === '' ? 0 : +kgv; ss.done = true; ss.at = Date.now(); const nx = x.ex[i].sets[k + 1]; if (nx && !nx.done && (nx.kg === '' || nx.kg == null)) nx.kg = ss.kg; x.restDur = s.t === 'w' ? 60 : x.ex[i].plan.rest; x.restEnd = s.t === 'bi' || x.past ? 0 : Date.now() + x.restDur * 1000; });
      if (s.t === 'bi' && a.ex[i + 1]) PV.toast('Agora ' + D.EX[a.ex[i + 1].id].n + ', sem descanso');
      const zz = core().active.ex[i].sets[k];
      if (zz.t === 'd' && !(zz.drops || []).some(d => +d.reps > 0)) PV.toast('Preencha as quedas do drop set (kg e reps) logo abaixo', 'bad');
      if (zz.t === 'rp' && !(zz.mini || []).some(r => +r > 0)) PV.toast('Preencha as reps de cada pausa do rest-pause logo abaixo', 'bad');
      const nowBest = S.bestOf([{ t: 'v', kg: kgv, reps }], ex);
      if (s.t !== 'w' && prev > 0 && nowBest > prev) { PV.toast('🏆 Novo recorde pessoal!'); PV.haptic([30, 40, 30]); } else PV.haptic();
    } else actMut(x => { x.ex[i].sets[k].done = false; });
    PV.render();
  };
  A.setAdd = i => { actMut(a => { const ss = a.ex[+i].sets, l = ss[ss.length - 1] || {}; ss.push({ t: 'v', kg: l.kg || '', reps: '', rir: '', done: false }); }); PV.render(); };
  A.setDel = i => { actMut(a => { const ss = a.ex[+i].sets; const j = ss.map(s => s.done).lastIndexOf(false); if (ss.length > 1 && j >= 0) ss.splice(j, 1); }); PV.render(); };
  A.liveGo = j => { const a = core().active; if (+j < 0 || +j >= a.ex.length) return; actMut(x => { x.cur = +j; }); PV.render(); window.scrollTo(0, 0); };
  A.liveMove = v => { const [i, d] = v.split('|').map(Number), n = i + d; actMut(a => { if (n < 0 || n >= a.ex.length) return; [a.ex[i], a.ex[n]] = [a.ex[n], a.ex[i]]; a.cur = n; }); PV.render(); };
  A.liveReduce = () => { actMut(a => { a.ex.forEach(e => { const j = e.sets.map(s => s.t !== 'w' && !s.done).lastIndexOf(true); if (j >= 0 && e.sets.filter(s => s.t !== 'w').length > 1) e.sets.splice(j, 1); }); a.lowReady = false; }); PV.toast('Volume reduzido para hoje'); PV.render(); };
  A.liveSwap = i => { const a = core().active, id = a.ex[+i].id; PV.sheet('Equipamento ocupado ou desconforto?', '<p class="sm mut">Troque por uma alternativa que trabalha o mesmo músculo:</p>' + PV.altList(id).map(x => `<button class="li" style="width:100%;text-align:left" data-a="liveSwapPick" data-v="${i}|${x}"><div class="f1"><div class="t sm">${esc(D.EX[x].n)}</div><div class="s">${D.EX[x].prim.map(m => D.MUSCLES[m]).join(', ')}</div></div>${ic('right', 16)}</button>`).join(''), { tall: true }); };
  A.liveSwapPick = v => { const [i, id] = v.split('|'); const h = PV.exHistory(id), ex = D.EX[id]; actMut(a => { const e = a.ex[+i]; const sug = PV.rx(id, e.plan); e.id = id; let j = 0; e.sets.forEach(s => { if (!s.done) { s.kg = sug.kg != null ? sug.kg : ''; if (s.t !== 'w') s.target = sug.targets[j]; } if (s.t !== 'w') j++; }); }); PV.closeSheet(); PV.render(); };
  A.liveAdd = () => { ui.addTo = '__live'; PV.sheet('Adicionar exercício', `<button class="btn sm mb" data-a="exNew">${ic('plus', 15)} Cadastrar exercício novo</button><input class="in" placeholder="Buscar" data-c="exq"><div id="exr" class="mt2">${PV.exResults('', 'liveAddPick')}</div>`, { tall: true }); };
  A.liveAddPick = id => { const c = D.EX[id].c; actMut(a => { a.ex.push({ id, plan: { sets: 3, reps: c ? '8-10' : '10-15', rest: c ? 120 : 60, rir: c ? 2 : 1 }, sets: [0, 1, 2].map(() => ({ t: 'v', kg: '', reps: '', rir: '', done: false })) }); a.cur = a.ex.length - 1; }); PV.closeSheet(); PV.render(); };
  A.restAdj = d => { actMut(a => { a.restEnd = Math.max(Date.now(), a.restEnd) + +d * 1000; }); PV.paintRest(); };
  A.restSkip = () => { actMut(a => { a.restEnd = 0; }); PV.paintRest(); };
  PV.paintRest = () => {
    const box = PV.$('#restBar'); const a = core().active;
    if (!box || !a) return;
    const left = (a.restEnd - Date.now()) / 1000;
    if (left <= 0) { box.innerHTML = ''; return; }
    if (!box.firstChild) box.innerHTML = `<div class="rest" role="timer" aria-live="polite"><div class="rest-in"><div><div class="xs mut b">DESCANSO</div><div class="num" id="restNum">${mmss(left)}</div></div><div class="f1">${PV.bar(1 - left / (a.restDur || 60), 'var(--acc)', 6)}</div><button class="ib s" data-a="restAdj" data-v="-15" aria-label="Menos 15 segundos">−15</button><button class="ib s" data-a="restAdj" data-v="15" aria-label="Mais 15 segundos">+15</button><button class="ib s" data-a="restSkip" aria-label="Pular descanso">${ic('skip', 16)}</button></div></div>`;
    else { const n = PV.$('#restNum'); if (n) n.textContent = mmss(left); const b = box.querySelector('.pbar i'); if (b) b.style.width = Math.max(0, Math.min(100, (1 - left / (a.restDur || 60)) * 100)) + '%'; }
  };
  setInterval(() => {
    const a = core().active; if (!a) return;
    const el = PV.$('#elapsed'); if (el && !a.past) el.textContent = PV.dur(Date.now() - a.start);
    if (a.restEnd) {
      const left = (a.restEnd - Date.now()) / 1000;
      if (left <= 0 && !a._beeped) { a._beeped = true; a.restEnd = 0; if (core().settings.sound !== false) PV.beep(); PV.haptic([200, 100, 200]); const b = PV.$('#restBar'); if (b) b.innerHTML = ''; PV.toast('Descanso concluído — próxima série!'); }
      else if (left > 0) { a._beeped = false; PV.paintRest(); }
    }
  }, 1000);
  A.finishWorkout = () => {
    const a = core().active;
    const pending = a.ex.reduce((s, e) => s + e.sets.filter(x => !x.done && x.t !== 'w').length, 0);
    const doneN = a.ex.reduce((s, e) => s + e.sets.filter(x => x.done).length, 0);
    if (!doneN) { PV.confirm('Nenhuma série concluída', 'Deseja descartar este treino?', 'Descartar', () => { St.mut('core', c => { c.active = null; }); ui.page = null; PV.render(); }, true); return; }
    const go = () => {
      const prs = [];
      const ex = a.ex.map(e => ({ id: e.id, plan: e.plan, sets: e.sets.filter(s => s.done).map(s => { const o = { t: s.t, kg: +s.kg || 0, reps: +s.reps, rir: s.rir === '' ? '' : +s.rir }; const dr = (s.drops || []).filter(d => +d.reps > 0); if (s.t === 'd' && dr.length) o.drops = dr.map(d => ({ kg: +d.kg || 0, reps: +d.reps })); const mi = (s.mini || []).filter(r => +r > 0); if (s.t === 'rp' && mi.length) o.mini = mi.map(Number); return o; }) })).filter(e => e.sets.length);
      ex.forEach(e => { const x = D.EX[e.id], h = PV.exHistory(e.id).filter(y => y.date <= a.date); const prev = h.length ? Math.max(...h.map(y => S.bestOf(y.sets, x))) : 0; const now = S.bestOf(e.sets, x); if (h.length && now > prev) prs.push({ id: e.id, v: S.r1(now), prev: S.r1(prev) }); });
      const s = { id: a.id, dayKey: a.dayKey, name: a.name, date: a.date, start: a.start, end: a.past ? a.start + a.past.dur * 60000 : Date.now(), ex, prs, deload: !!a.deload, cardio: a.cardioDone || null };
      if (a.past) s.late = true;
      St.addSession(s);
      St.mut('core', c => { c.active = null; });
      ui.page = null; ui.stack = []; PV.go('relTreino', s.id);
    };
    if (pending) PV.confirm('Finalizar treino?', `${pending} série(s) não foram concluídas e não entram no histórico.`, 'Finalizar', go); else go();
  };
  PV.reportBody = s => {
    const prev = St.sessions().filter(x => x.dayKey === s.dayKey && x.end < s.start).pop();
    const vol = S.sessionVolume(s), sets = S.sessionSets(s);
    const pv = prev ? S.sessionVolume(prev) : null;
    return `<div class="card glow"><div class="grid3"><div><p class="xs mut">Duração</p><div class="num b" style="font-size:20px">${PV.dur(s.end - s.start)}</div></div><div><p class="xs mut">Séries válidas</p><div class="num b" style="font-size:20px">${sets}</div></div><div><p class="xs mut">Volume</p><div class="num b" style="font-size:20px">${fmt(vol)}<span class="xs mut"> kg</span></div></div></div>
${prev ? `<p class="sm mt">Comparado à sessão anterior (${esc(PV.dShort(prev.date))}): <b class="${vol >= pv ? 'up' : 'dn'}">${vol >= pv ? '+' : ''}${fmt((vol - pv) / (pv || 1) * 100, 1)}% de volume</b> · ${sets - S.sessionSets(prev) >= 0 ? '+' : ''}${sets - S.sessionSets(prev)} séries</p>` : '<p class="sm mut mt">Primeira vez neste treino: ele vira a referência para as próximas sessões.</p>'}</div>
${(s.prs || []).length ? `<div class="card"><div class="ch">${ic('trophy')}<h3>Recordes pessoais</h3></div>${s.prs.map(p => `<div class="li"><div class="f1 t sm">${esc(D.EX[p.id] ? D.EX[p.id].n : p.id)}</div><span class="pill">${kg(p.prev)} → ${kg(p.v)}</span></div>`).join('')}<p class="xs mut mt2">Valores em 1RM estimado (Epley) ou repetições, para exercícios com peso corporal.</p></div>` : ''}
${(() => {
  const all = St.sessions(), comp = S.compliance(all, D.EX, { incs: core().incs, base: core().baseLoads }), c = comp[s.id];
  const bs = S.bySession(all, D.EX, comp).find(t => t.s.id === s.id);
  const rows = (bs ? bs.ex : []).filter(e => e.pct != null);
  const score = bs ? bs.score : null;
  return `<div class="card"><div class="ch">${ic('trend')}<h3>Comparado com a última vez</h3>${score != null ? `<span class="pill ${score >= 0.85 ? '' : 'warn'}">${pctTxt(score)} do esperado</span>` : ''}</div>
${rows.length ? rows.map(e => { const it = c && c.items.find(i => i.id === e.id); return `<div class="li"><div class="f1"><div class="t sm">${esc(D.EX[e.id].n)}</div><div class="s">${it ? `prescrição ${pctTxt(it.ratio)} · ` : ''}1RM est. ${fmt(e.prev, 1)} → ${fmt(e.best, 1)} kg</div></div><span class="pill ${e.pct >= 1 ? '' : e.pct <= -1 ? 'bad' : 'n'}">${e.pct >= 1 ? '▲ +' : e.pct <= -1 ? '▼ ' : '= '}${fmt(e.pct, 1)}%</span></div>`; }).join('') : '<p class="sm mut">Primeira vez com estes exercícios: na próxima o app compara automaticamente.</p>'}</div>
${c && c.items.length ? PV.improveCard(score != null && score < 0.85 ? 'Para subir o índice no próximo treino' : 'Para manter no próximo treino', PV.improve({ sessions: [s], comp, vol: bs.vol, setsDone: bs.sets, plannedSets: bs.planned, from: s.date, to: s.date })) : ''}`;
})()}
<div class="card"><h3>Exercícios</h3>${s.ex.map(e => { const x = D.EX[e.id] || { n: e.id }; return `<div class="li"><div class="f1"><div class="t sm">${esc(x.n)}</div><div class="s">${e.sets.map(z => (z.t === 'w' ? 'A ' : z.t !== 'v' ? D.SET_TYPES[z.t] + ' ' : '') + S.setTxt(z, kg) + (z.rir !== '' && z.rir != null ? ' @' + z.rir : '')).join(' · ')}</div></div></div>`; }).join('')}</div>`;
  };
  P.relTreino = id => { const s = St.sessions().find(x => x.id === id); if (!s) return PV.head('Relatório', ''); return PV.head('Treino concluído', s.name) + PV.reportBody(s) + `${s.cardio ? '' : (PV.dayCardio(s.dayKey) ? `<div class="banner mt">${ic('activity')}<div class="f1">Cardio planejado: ${esc(PV.cardioTxt(PV.dayCardio(s.dayKey)))}. <a class="link" data-a="cardioFromSession" data-v="${esc(s.id)}">Registrar</a></div></div>` : '')}
<p class="note mt">As sugestões de carga da próxima sessão já foram atualizadas pela dupla progressão.</p><button class="btn w mt" data-a="go" data-v="analise">${ic('trend', 16)} Ver análise da semana</button><button class="btn pri w mt" data-a="nav" data-v="home">Voltar ao início</button>`; };

  /* ---------- AI COACH ---------- */
  const QUESTIONS = ['Estou evoluindo?', 'O que posso comer agora?', 'Como substituir meu jantar?', 'Estou consumindo proteína suficiente?', 'Por que meu peso não está diminuindo?', 'Qual músculo estou treinando pouco?', 'Devo aumentar minha carga?', 'Como está minha evolução abdominal?', 'Estou realizando cardio suficiente?', 'O que preciso melhorar nesta semana?', 'Como adaptar meu treino hoje?', 'Qual refeição posso fazer com o que tenho em casa?'];
  PV.sample = null;
  V.coach = () => {
    const msgs = St.doc('chat').msgs || [];
    const ai = PV.sample && core().settings.aiOn !== false;
    return `<div class="row sb mb"><div><h1>AI Coach</h1><p class="xs mut">${ai ? 'IA conectada · analisa seus dados reais' : 'Modo local · respostas por regras com seus dados'}</p></div>${msgs.length ? `<button class="ib" data-a="chatClear" aria-label="Limpar conversa">${ic('trash')}</button>` : ''}</div>
${PV.aiOffer ? PV.aiOffer() : ''}${msgs.length ? '' : `<div class="card glow"><div class="row gap">${ic('spark', 26, 'acc')}<div><b>Pergunte sobre seu treino, dieta e evolução.</b><p class="sm mut">Eu uso apenas o que você registrou. Quando faltar dado, eu aviso.</p></div></div></div>`}
<div class="hs mt mb">${QUESTIONS.map(q => `<button class="chip" data-a="chatQ" data-v="${esc(q)}">${esc(q)}</button>`).join('')}</div>
<div class="msgs" id="msgs">${msgs.map(m => `<div class="msg ${m.r === 'u' ? 'u' : 'a'}">${m.r === 'u' ? esc(m.t) : PV.md(m.t)}</div>`).join('')}</div>
<div class="composer"><input class="in f1" id="chatIn" placeholder="Pergunte ao coach…" style="margin:0" ${ui.chatBusy ? 'disabled' : ''}><button class="btn pri" data-a="chatSend" aria-label="Enviar" ${ui.chatBusy ? 'disabled' : ''}>${ic('send', 18)}</button></div>
<p class="note">O AI Coach não substitui médico, nutricionista ou educador físico.</p>`;
  };
  A.chatQ = q => { const i = PV.$('#chatIn'); if (i) i.value = q; A.chatSend(); };
  A.chatClear = () => PV.confirm('Limpar conversa?', 'O histórico do chat será apagado.', 'Limpar', () => { St.mut('chat', c => { c.msgs = []; }); PV.render(); }, true);
  A.chatSend = async () => {
    const inp = PV.$('#chatIn'); const q = inp ? inp.value.trim() : ''; if (!q || ui.chatBusy) return;
    St.mut('chat', c => { c.msgs = (c.msgs || []).concat({ r: 'u', t: q, at: Date.now() }).slice(-60); });
    ui.chatBusy = true; PV.render();
    const box = PV.$('#msgs'); const bubble = document.createElement('div'); bubble.className = 'msg a'; bubble.textContent = 'Analisando seus dados…'; box.appendChild(bubble); bubble.scrollIntoView({ block: 'end' });
    let answer = '';
    const ai = PV.sample && core().settings.aiOn !== false;
    if (ai) {
      try {
        const hist = (St.doc('chat').msgs || []).slice(-10, -1).map(m => ({ role: m.r === 'u' ? 'user' : 'assistant', content: m.t }));
        while (hist.length && hist[0].role !== 'user') hist.shift();
        const prompt = PV.coachPrompt(q);
        const input = hist.concat([{ role: 'user', content: prompt }]);
        const r = await PV.sample(input, { cache: false, onText: ({ text }) => { bubble.innerHTML = PV.md(text); bubble.scrollIntoView({ block: 'end' }); } });
        answer = r.text;
      } catch (e) {
        if (e && e.code === 'not_granted') PV.sample = null;
        answer = PV.localCoach(q) + '\n\n_(IA indisponível no momento; resposta pelo motor local.)_';
      }
    } else answer = PV.localCoach(q);
    St.mut('chat', c => { c.msgs = (c.msgs || []).concat({ r: 'a', t: answer, at: Date.now() }).slice(-60); });
    ui.chatBusy = false; PV.render();
    const m = PV.$('#msgs'); if (m && m.lastChild) m.lastChild.scrollIntoView({ block: 'end' });
  };
  PV.coachData = () => {
    const d = today(), p = prof(), t = PV.targets(), gi = PV.goalInfo(), F = PV.F();
    const days = []; for (let i = 0; i < 14; i++) days.push(S.addDays(d, -i));
    const logged = days.filter(x => (St.day(x).log || []).length);
    const avg = k => logged.length ? Math.round(logged.reduce((s, x) => s + PV.consumed(x)[k], 0) / logged.length) : null;
    const w = PV.weights().filter(x => S.diffDays(d, x.d) < 60);
    const ss = St.sessions().filter(s => S.diffDays(d, s.date) < 21);
    const v7 = S.volumeByMuscle(St.sessions().filter(s => S.diffDays(d, s.date) < 7), D.EX);
    const pr = PV.program(), nk = PV.nextDayKey();
    const plan = PV.plan(d), cons = PV.consumed(d);
    const ci = (St.bodyList('checkins') || []).slice(-3);
    const an = S.analyzeWeek({ goal: gi.goal, today: d, weights: PV.weights(), checkin: ci[ci.length - 1] || {} });
    const sleep = days.map(x => St.day(x).rec).filter(Boolean).map(r => S.sleepHours(r.bed, r.wake)).filter(x => x);
    return {
      data_hoje: d, hora: PV.now(),
      perfil: { sexo: p.sex, idade: p.age, altura_cm: p.height, peso_atual: PV.curWeight(), gordura_pct: p.bf || null, experiencia_anos: p.exp, foco_estetico: PV.focusName(), musculos_prioritarios: PV.prio().map(m => D.MUSCLES[m]), objetivo_estetico_texto: p.aesthetic || null, restricoes_fisicas: (p.restr || []).concat(p.restrNote ? [p.restrNote] : []), restricoes_alimentares: p.foodRestr, nao_consome: (core().exclude || []).map(x => F[x] && F[x].n), tem_em_casa: (core().pantry || []).map(x => F[x] && F[x].n), local_treino: D.EQUIP[p.equip].n, dias_treino: (p.trainDays || []).map(x => PV.WD[x]) },
      fase: { objetivo: D.GOALS[gi.goal].n, motivo: gi.why, ritmo_esperado_pct_semana: D.GOALS[gi.goal].rate },
      metas_diarias: { kcal: t.kcal, proteina_g: t.p, carbo_g: t.c, gordura_g: t.f, fibras_g: t.fib, agua_ml: PV.waterGoal(d).ml, tmb: t.bmr, tdee: t.tdee },
      hoje: { consumido: { kcal: Math.round(cons.kcal), p: Math.round(cons.p), c: Math.round(cons.c), g: Math.round(cons.f) }, restante_kcal: Math.round(t.kcal - cons.kcal), restante_proteina: Math.round(t.p - cons.p), agua_ml: PV.water(d), refeicoes_feitas: Object.keys(St.day(d).done || {}), recuperacao: St.day(d).rec || null, prontidao: S.readiness(St.day(d).rec || null).score },
      plano_alimentar_hoje: plan.meals.map(m => ({ refeicao: m.n, horario: m.t, itens: m.items.map(i => (F[i.f] ? F[i.f].n : i.f) + ' ' + Math.round(i.g) + (F[i.f] && F[i.f].unit || 'g')).join(', '), kcal: Math.round(m.tot.kcal), p: Math.round(m.tot.p) })),
      ultimos_14_dias: { dias_com_registro_alimentar: logged.length, media_kcal: avg('kcal'), media_proteina: avg('p'), media_agua_ml: Math.round(days.reduce((s, x) => s + PV.water(x), 0) / 14), media_sono_h: sleep.length ? S.r1(S.mean(sleep)) : null },
      peso: { registros_60d: w.map(x => [x.d, x.kg]), media_7d_atual: an.a0 ? S.r1(an.a0) : null, media_7d_anterior: an.a1 ? S.r1(an.a1) : null, variacao_pct_semana: an.pct != null ? S.r1(an.pct) : null, analise: an.items.map(i => i.t + ': ' + i.why) },
      medidas: (St.bodyList('meas') || []).slice(-3),
      checkins: ci,
      treino: { divisao: (D.SPLITS[pr.split] || {}).n, proximo: pr.days[nk].n + ' — ' + pr.days[nk].f, semana_recuperacao: PV.deloadOn(), sessoes_21d: ss.map(s => ({ data: s.date, treino: s.name, series: S.sessionSets(s), volume_kg: Math.round(S.sessionVolume(s)), recordes: (s.prs || []).length })), series_ultimos_7d_por_musculo: Object.fromEntries(Object.keys(v7).filter(m => v7[m] > 0 || PV.prio().includes(m)).map(m => [D.MUSCLES[m], v7[m]])), faixas_recomendadas: Object.fromEntries(PV.prio().map(m => [D.MUSCLES[m], D.VOLUME_TARGET[m] || D.VOLUME_TARGET.default])), sugestoes_proximo_treino: pr.days[nk].ex.map(e => { const s = PV.rx(e[0], PV.rxRow(e)); return { exercicio: D.EX[e[0]].n, plano: e[1] + 'x' + e[2], carga_hoje_kg: s.kg, carga_anterior_kg: s.lastKg, variacao_kg: s.delta, meta_reps_por_serie: s.targets, sugestao: s.title, motivo: s.why, estagnado: s.stag }; }) },
      analise_semanal: (() => { try { return PV.analysis(6).weeks.map((w, i) => ({ semana: 'S' + (i + 1), inicio: w.ws, pct_do_esperado: w.score != null ? Math.round(w.score * 100) : null, treinos: w.done + '/' + w.planned, volume_pct: w.vol != null ? Math.round(w.vol * 100) : null, progressao_pct: w.prog != null ? Math.round(w.prog * 100) : null, parcial: w.partial })); } catch (e) { return null; } })(),
      cardio_14d: St.cardio().filter(c => S.diffDays(d, c.d) < 14).map(c => ({ data: c.d, tipo: (D.CARDIO[c.type] || { n: c.type }).n, min: c.min, km: c.km || null, kcal: c.kcal, origem_kcal: S.CARDIO_METHOD[c.kcalSrc] || 'estimado', fc: c.hr || null })), meta_cardio_min_semana: PV.cardioGoal(),
      suplementos: (core().supps || []).map(s => ({ nome: s.n, dose: s.dose + s.unit, na_dieta: !!s.diet, refeicao: s.diet ? s.meal : null })),
      exames: (() => { const h = PV.health(); if (!h.items.length) return null; return { aviso: 'Resultados informados pelo usuário; o app classifica por faixas de referência e não substitui o médico.', resultados: h.items.map(i => ({ exame: i.lab.n, valor: i.v + ' ' + i.lab.unit, data: i.d, status: { ok: 'verde', att: 'amarelo', bad: 'vermelho' }[i.ev.s], classificacao: i.ev.l })), comparacao_com_exame_anterior: S.labEvolution(PV.exams(), PV.sexCode()).map(e => ({ exame: e.lab.n, de: e.prev.v, para: e.cur.v, tendencia: { better: 'melhorou', worse: 'piorou', stable: 'estável' }[e.dir] })), ajustes_dieta_ativos: PV.healthDiet().used.map(id => D.HEALTH_FX[id].n) }; })(),
      tecnicas_no_programa: pr.order.flatMap(k => pr.days[k].ex.filter(e => e[6]).map(e => pr.days[k].n + ': ' + D.EX[e[0]].n + ' (' + D.TECH[e[6]].n + ')'))
    };
  };
  PV.coachPrompt = q => `Você é o PV AI Coach, assistente de treino e nutrição do app PV FIT AI (português do Brasil, unidades kg, cm, g, ml, kcal; moeda R$).
Regras:
- Use SOMENTE os dados do JSON abaixo. Nunca invente números, registros ou informações nutricionais. Se faltar dado, diga exatamente o que falta registrar.
- Sempre explique o porquê de cada recomendação, citando os dados.
- Sugira mudanças graduais; nunca mudanças drásticas com base em um único dia. Mudanças no plano dependem da aprovação do usuário (diga onde ele aplica no app, ex.: Evolução → Check-in).
- Não recomende esteroides anabolizantes, medicamentos ou doses perigosas. Não existe perda de gordura localizada.
- Sobre exames: explique o significado de forma simples e oriente levar ao médico; nunca diagnostique nem indique dose de vitamina, ferro ou remédio.
- Não substitui médico, nutricionista ou educador físico; para dor articular persistente, recomende avaliação profissional.
- Seja direto, como um personal trainer experiente: respostas curtas, listas quando ajudar, no máximo ~200 palavras.
DADOS DO USUÁRIO (JSON):
${JSON.stringify(PV.coachData())}

PERGUNTA: ${q}`;
  PV.localCoach = q => {
    const n = q.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const d = today(), t = PV.targets(), gi = PV.goalInfo(), F = PV.F();
    const days14 = []; for (let i = 0; i < 14; i++) days14.push(S.addDays(d, -i));
    const logged = days14.filter(x => (St.day(x).log || []).length);
    const an = S.analyzeWeek({ goal: gi.goal, today: d, weights: PV.weights(), checkin: (St.bodyList('checkins') || []).slice(-1)[0] || {} });
    const v7 = S.volumeByMuscle(St.sessions().filter(s => S.diffDays(d, s.date) < 7), D.EX);
    const pr = PV.program(), nk = PV.nextDayKey();
    const plan = PV.plan(d), cons = PV.consumed(d);
    const out = [];
    const has = (...w) => w.some(x => n.includes(x));
    if (has('evolu')) {
      out.push(an.pct != null ? `**Peso:** média de 7 dias ${fmt(an.a0, 1)} kg vs ${fmt(an.a1, 1)} kg na semana anterior (${an.pct > 0 ? '+' : ''}${fmt(an.pct, 2)}%). Faixa esperada para ${D.GOALS[gi.goal].n}: ${an.rate[0]}% a ${an.rate[1]}%/semana.` : '**Peso:** preciso de pelo menos 2 semanas de pesagens para avaliar a tendência.');
      const ups = pr.order.flatMap(k => pr.days[k].ex).map(e => e[0]).filter((v, i, a) => a.indexOf(v) === i).map(id => { const h = PV.exHistory(id); if (h.length < 2) return null; const b = h.map(x => S.bestOf(x.sets, D.EX[id])); return { id, d: b[b.length - 1] - b[0] }; }).filter(Boolean);
      out.push(ups.length ? `**Cargas:** ${ups.filter(u => u.d > 0).length} de ${ups.length} exercícios com histórico subiram desde o primeiro registro.` : '**Cargas:** registre pelo menos 2 sessões por exercício para eu comparar.');
    }
    if (has('exame', 'colesterol', 'vitamina', 'ferritina', 'ferro', 'glicose', 'glicemia', 'triglicer', 'hdl', 'ldl', 'saude')) {
      const hh = PV.health(), ev = S.labEvolution(PV.exams(), PV.sexCode());
      out.push(hh.items.length ? `**Exames:** ${hh.count.ok} no verde, ${hh.count.att} no amarelo e ${hh.count.bad} no vermelho.\n` + hh.items.filter(i => i.ev.s !== 'ok').map(i => `- **${i.lab.n}** ${String(i.v).replace('.', ',')} ${i.lab.unit} (${i.ev.l}): ${i.ev.how}`).join('\n') + (ev.length ? `\n**Comparado ao exame anterior:** ` + ev.map(e => `${e.lab.n} ${{ better: 'melhorou', worse: 'piorou', stable: 'estável' }[e.dir]}`).join(', ') + '.' : '') + `\nDetalhes em Central Saúde. ${D.LAB_MED}` : 'Ainda não há exames registrados. Abra Central Saúde para registrar os resultados ou ler o laudo por foto.');
    }
    if (has('abdom', 'abdomin', 'barriga', 'tanquinho')) {
      const cs = S.coreSets(pr.days, pr.order, (prof().trainDays || []).length);
      out.push(`**Abdômen:** seu programa tem ${fmt(cs.abs, 1)} séries semanais de abdômen e ${fmt(cs.obl, 1)} de oblíquos. Para aparecer, o músculo precisa de treino direto com progressão (já no programa) e a gordura corporal precisa cair — isso vem do déficit calórico (${fmt(t.kcal)} kcal/dia) e do cardio, não de mais abdominais. Não existe perda de gordura localizada.`);
    }
    if (has('comer agora', 'posso comer')) { const nm = plan.meals.find(m => !(St.day(d).done || {})[m.id] && m.t >= PV.now()) || plan.meals.find(m => !(St.day(d).done || {})[m.id]); out.push(`Restam **${fmt(t.kcal - cons.kcal)} kcal** e **${fmt(Math.max(0, t.p - cons.p))} g de proteína** hoje.` + (nm ? ` Sua próxima refeição do plano é **${nm.n} (${nm.t})**: ${nm.items.map(i => F[i.f].n + ' ' + Math.round(i.g) + (F[i.f].unit || 'g')).join(', ')}.` : ' Todas as refeições do plano foram marcadas.')); }
    if (has('jantar', 'substitu')) { const j = plan.meals.find(m => m.id === 'jantar'); out.push(j ? `Para o jantar (${fmt(j.target.kcal)} kcal, ${fmt(j.target.p)} g de proteína), há 3 opções equivalentes em Nutrição → Plano → Jantar → **Trocar refeição**. Para trocar só um alimento, toque no ícone de troca ao lado dele (“Não quero comer isso hoje”).` : 'O jantar está desativado nas suas refeições (Nutrição → Metas).'); }
    if (has('proteina')) { const ap = logged.length ? logged.reduce((s, x) => s + PV.consumed(x).p, 0) / logged.length : null; out.push(ap != null ? `Média de proteína nos ${logged.length} dias com registro: **${fmt(ap)} g** vs meta de **${t.p} g** (${fmt(t.p / PV.curWeight(), 1)} g/kg). ${ap >= t.p * 0.9 ? 'Está adequado.' : 'Está abaixo: priorize a fonte proteica em todas as refeições.'}` : 'Ainda não há registros alimentares para calcular. Marque as refeições do plano como feitas.'); }
    if (has('peso nao', 'nao esta diminuindo', 'nao diminui', 'diminuindo', 'estagn')) out.push(an.items.map(i => `**${i.t}:** ${i.why}`).join('\n'));
    if (has('musculo', 'treinando pouco')) { const low = Object.keys(D.MUSCLES).filter(m => (PV.prio().includes(m) || ['quads', 'hams', 'glutes', 'chest', 'triceps', 'biceps'].includes(m)) && v7[m] < (D.VOLUME_TARGET[m] || D.VOLUME_TARGET.default)[0]); out.push(St.sessions().some(s => S.diffDays(d, s.date) < 7) ? (low.length ? `Nos últimos 7 dias, abaixo da faixa recomendada: ${low.map(m => `**${D.MUSCLES[m]}** (${fmt(v7[m], 1)} séries; mín. ${(D.VOLUME_TARGET[m] || D.VOLUME_TARGET.default)[0]})`).join(', ')}.` : 'Todos os grupos principais estão dentro da faixa de volume nos últimos 7 dias.') : 'Não há treinos registrados nos últimos 7 dias para avaliar o volume.'); }
    if (has('carga', 'aumentar')) out.push(`Próximo treino: **${pr.days[nk].n}**.\n` + pr.days[nk].ex.map(e => { const s = PV.rx(e[0], PV.rxRow(e)); return `- **${D.EX[e[0]].n}:** ${s.title}${s.kg != null ? ` (meta ${s.targets.join(' · ')} ${s.unit})` : ''}`; }).join('\n') + '\nA carga só sobe quando todas as séries chegam ao topo da faixa com o RIR adequado.');
    if (has('abdom', 'abdomen')) { const ms = (St.bodyList('meas') || []).filter(m => m.waist); out.push((ms.length >= 2 ? `Cintura: ${fmt(ms[0].waist, 1)} → ${fmt(ms[ms.length - 1].waist, 1)} cm desde ${PV.dShort(ms[0].d)}.` : 'Registre a cintura em Evolução → Medidas (ao menos 2 vezes) para eu acompanhar.') + ` Séries de abdômen nos últimos 7 dias: ${fmt(v7.abs, 1)}. A definição abdominal depende do % de gordura geral — não existe perda localizada.`); }
    if (has('cardio')) { const c7 = St.cardio().filter(c => S.diffDays(d, c.d) < 7); out.push(`Cardio nos últimos 7 dias: **${c7.length} sessões, ${c7.reduce((s, c) => s + +c.min, 0)} min, ${fmt(c7.reduce((s, c) => s + (+c.kcal || 0), 0))} kcal** (meta ${PV.cardioGoal()} min/semana).\n` + S.cardioPlan(gi.goal, S.readiness(St.day(d).rec || null).score, prof().restr).map(x => '- ' + x).join('\n')); }
    if (has('melhorar', 'semana')) { const r = PV.report(7); out.push('**Pontos de melhoria (7 dias):**\n' + (r.improve.length ? r.improve.map(x => '- ' + x).join('\n') : '- Nada crítico; mantenha a consistência.')); }
    if (has('adaptar', 'treino hoje', 'hoje')) { const rd = S.readiness(St.day(d).rec || null); out.push(rd.score == null ? 'Registre sono e disposição de hoje (Início → Recuperação) para eu adaptar o treino.' : `Prontidão **${rd.score}/100**. ${rd.advice}`); }
    if (has('em casa', 'tenho')) { const pan = core().pantry || []; if (!pan.length) out.push('Marque o que você tem em casa em Nutrição → Metas → “Tenho em casa”.'); else { const opts = Object.keys(D.TEMPLATES).flatMap(k => D.TEMPLATES[k].map(tp => ({ k, tp }))).filter(o => o.tp.it.every(i => pan.includes(i.f) || ['alface', 'tomate', 'cenoura', 'brocolis', 'azeite'].includes(i.f))); out.push(opts.length ? 'Com o que você tem em casa, dá para fazer:\n' + opts.slice(0, 5).map(o => `- **${o.tp.n}** (${D.MEALS.find(m => m.id === o.k).n}): ${o.tp.prep}`).join('\n') : 'Nenhum cardápio do app fecha só com os itens marcados. Use Nutrição → Equivalências com o filtro “Só o que tenho em casa”.'); } }
    if (!out.length) out.push('Sem a IA conectada, eu respondo com base nas regras do app. Tente uma das perguntas sugeridas acima (evolução, proteína, cargas, cardio, abdômen, o que comer agora, músculos com pouco volume, adaptar o treino de hoje).');
    return out.join('\n\n');
  };

  /* ---------- HIDRATAÇÃO ---------- */
  A.water = ml => { St.mutDay(PV.vday(), d => { d.water = (d.water || []).concat({ ml: +ml, t: PV.now() }); }); PV.haptic(); const g = PV.waterGoal(PV.vday()).ml, w = PV.water(PV.vday()); PV.toast(w >= g && w - ml < g ? 'Meta de água atingida! 💧' : '+' + ml + ' ml'); PV.render(); };
  A.waterUndo = () => { St.mutDay(PV.vday(), d => { (d.water || []).pop(); }); PV.render(); };
  A.waterDel = i => { St.mutDay(PV.vday(), d => { (d.water || []).splice(+i, 1); }); PV.render(); };
  A.waterCustom = () => { PV.form = { wc: '' }; PV.sheet('Quantidade personalizada', `${PV.fi('wc', 'Mililitros', '', 'number', 'inputmode="numeric"')}<button class="btn pri w mt" data-a="waterCustomOk">Registrar</button>`); };
  A.waterCustomOk = () => { const v = +PV.form.wc; if (!(v > 0 && v <= 2000)) { PV.toast('Entre 1 e 2000 ml', 'bad'); return; } PV.closeSheet(); A.water(v); };
  P.agua = () => {
    const d = PV.vday(), g = PV.waterGoal(d), w = PV.water(d), list = St.day(d).water || [];
    const wk = [6, 5, 4, 3, 2, 1, 0].map(i => { const x = S.addDays(d, -i); return { l: PV.WDS[S.weekday(x)], v: PV.water(x), g: PV.waterGoal(x).ml }; });
    const avg = Math.round(wk.reduce((s, x) => s + x.v, 0) / 7);
    const p = prof();
    return PV.head('Hidratação', PV.isTrainDay(d) ? 'Meta de dia de treino' : 'Meta de dia de descanso') + PV.dayBar() + `
<div class="card glow"><div class="row gap"><div class="bottle-wrap">${PV.waterBottle(w / g.ml, 210)}</div><div class="f1"><div class="big" style="color:var(--water)">${fmt(w / 1000, 2)}<small>L</small></div><p class="mut sm">de ${fmt(g.ml / 1000, 2)} L · <b>${Math.round(w / g.ml * 100)}%</b></p><p class="xs mut mt2">${w >= g.ml ? 'Meta atingida. Não é preciso forçar além disso.' : 'Faltam ' + fmt((g.ml - w) / 1000, 2) + ' L'}</p>${list.length ? `<button class="btn sm mt" data-a="waterUndo">${ic('refresh', 15)} Desfazer último</button>` : ''}</div></div>
<div class="grid3 mt">${[150, 200, 300, 500, 750, 1000].map(v => `<button class="btn" data-a="water" data-v="${v}">${v >= 1000 ? '1 L' : v + ' ml'}</button>`).join('')}</div><button class="btn w mt2" data-a="waterCustom">${ic('plus', 16)} Personalizada</button></div>
<div class="card"><div class="ch"><h3>Últimos 7 dias</h3><span class="xs mut">média ${fmt(avg / 1000, 2)} L</span></div>${PV.cols(wk.map(x => ({ l: x.l, v: x.v / 1000, c: x.v >= x.g ? 'var(--water)' : 'color-mix(in srgb, var(--water) 45%, transparent)' })), { goal: g.ml / 1000, goalLabel: 'meta', h: 130 })}</div>
<div class="card"><h3>Hoje</h3>${list.length ? list.map((x, i) => `<div class="li"><div class="f1"><span class="t sm">${x.ml} ml</span> <span class="s">· ${esc(x.t)}</span></div><button class="ib s" data-a="waterDel" data-v="${i}" aria-label="Excluir">${ic('trash', 15)}</button></div>`).join('') : '<p class="sm mut mt2">Nenhum registro ainda.</p>'}</div>
<div class="card"><h3>Como sua meta é calculada</h3>${g.parts.map(x => `<div class="row sb sm mt2"><span>${esc(x[0])}</span><b>${fmt(x[1])} ml</b></div>`).join('')}${g.capped ? '<p class="xs mut mt2">Limitada a 5 L por segurança.</p>' : ''}
<div class="fgrid mt">${PV.fs('sweat', 'Sudorese', p.sweat, [['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']]).replace('data-c="fin"', 'data-c="profSet"')}${PV.fs('heat', 'Clima', p.heat, [['normal', 'Ameno'], ['quente', 'Quente'], ['muito', 'Muito quente']]).replace('data-c="fin"', 'data-c="profSet"')}</div>
<p class="note mt2">Não force a ingestão além da meta. Se você tem restrição médica de líquidos, defina a meta manual em Perfil conforme orientação médica.</p></div>
${PV.waterRemindCard()}`;
  };
  C.profSet = (v, el) => { St.mut('core', c => { c.profile[el.dataset.k] = v; }); PV.render(); };
  C.setSet = (v, el) => { St.mut('core', c => { c.settings[el.dataset.k] = isNaN(+v) ? v : +v; }); PV.render(); };
  PV.reminders = () => {
    const h = +core().settings.waterRemind; if (!h || !core().onboarded || core().settings.waterNotify !== false) return '';
    const nowH = new Date().getHours(); if (nowH < 8 || nowH >= 22) return '';
    const list = St.day(today()).water || []; const last = list.length ? list[list.length - 1].t : '07:00';
    const [lh, lm] = last.split(':').map(Number); const diff = (nowH * 60 + new Date().getMinutes()) - (lh * 60 + lm);
    if (diff < h * 60 || PV.water(today()) >= PV.waterGoal(today()).ml) return '';
    return `<div class="banner mb" style="border-color:var(--water)">${ic('drop')}<div class="f1">Faz ${Math.floor(diff / 60)} h sem registrar água. <a class="link" data-a="water" data-v="300">+300 ml</a></div></div>`;
  };
  const sb0 = PV.syncBanner; PV.syncBanner = () => sb0() + PV.reminders();

  /* ---------- SONO E RECUPERAÇÃO ---------- */
  P.sono = () => {
    const d = PV.vday(), r = St.day(d).rec || {};
    if (PV.form._rec !== d) PV.form = Object.assign({}, r, { _rec: d, bed: r.bed || '23:00', wake: r.wake || '07:00' });
    const rd = S.readiness(St.day(d).rec || null);
    const pts = []; for (let i = 29; i >= 0; i--) { const x = S.addDays(d, -i), rr = St.day(x).rec; const h = rr && rr.bed ? S.sleepHours(rr.bed, rr.wake) : null; if (h) pts.push({ x, y: h }); }
    const sore = PV.form.sore, f = PV.form;
    const lastS = St.sessions().slice(-1)[0];
    return PV.head('Sono e recuperação', 'Prontidão estimada para treinar') + PV.dayBar() + `<div class="row gap2 mb">${PV.hkLine(d) ? `<span class="pill f1" style="text-align:center">${ic('heart', 12)} ${esc(PV.hkLine(d))}</span>` : ''}<button class="btn sm ${PV.hkLine(d) ? '' : 'w'}" data-a="hkSheet">${ic('heart', 14)} Importar do Apple Saúde</button></div>
<div class="card glow"><div class="row gap">${PV.ring((rd.score || 0) / 100, 104, 10, rd.score >= 75 ? 'var(--acc)' : rd.score >= 50 ? 'var(--warn)' : 'var(--bad)', `<div><div class="num" style="font-size:26px;font-weight:700">${rd.score != null ? rd.score : '–'}</div><div class="xs mut">prontidão</div></div>`)}<div class="f1"><p class="sm">${esc(rd.advice)}</p>${lastS ? `<p class="xs mut mt2">Último treino: ${esc(lastS.name.split(' — ')[0])} (${S.diffDays(d, lastS.date) === 0 ? 'hoje' : S.diffDays(d, lastS.date) + ' dia(s) atrás'})</p>` : ''}</div></div>
${rd.parts.length ? `<div class="mt">${rd.parts.map(p => `<div class="mt2"><div class="row sb xs"><span class="b">${esc(p.n)} <span class="mut2">(peso ${p.w}%)</span></span><span class="mut">${esc(p.note)}</span></div>${PV.bar(p.v / 100, p.v >= 70 ? 'var(--acc)' : p.v >= 45 ? 'var(--warn)' : 'var(--bad)', 6)}</div>`).join('')}</div>` : ''}</div>
<div class="card"><h3>Registro de hoje</h3><div class="fgrid mt">${PV.fi('bed', 'Dormiu às', f.bed, 'time')}${PV.fi('wake', 'Acordou às', f.wake, 'time')}</div>
<p class="f mt">Qualidade do sono</p>${PV.scale('q', f.q, ['Péssima', '', '', '', 'Ótima'])}
<p class="f mt">Disposição física</p>${PV.scale('energy', f.energy, ['Exausto', '', '', '', 'Muito disposto'])}
<p class="f mt">Dores / fadiga muscular</p>${PV.scale('sore', sore, ['Nenhuma', '', '', '', 'Muita dor'])}
<p class="f mt">Estresse</p>${PV.scale('stress', f.stress, ['Baixo', '', '', '', 'Muito alto'])}
<button class="btn pri w mt" data-a="saveRec">Salvar e calcular prontidão</button></div>
<div class="card"><h3>Sono — últimos 30 dias</h3>${PV.chart('sleep', { h: 170, series: [{ pts, color: 'var(--fat)', area: true }], ref: 7, refLabel: '7 h', empty: 'Registre seu sono para ver a evolução' })}</div>
<div class="card"><h3>Recomendações de recuperação</h3><ul class="dots sm mt2"><li>Durma 7–9 h com horário regular; o sono é o principal fator de recuperação.</li><li>Evite cafeína nas 6–8 h antes de dormir.</li><li>Proteína distribuída ao longo do dia e carboidratos perto do treino aceleram a recuperação.</li><li>Dias de descanso são parte do plano e não reduzem seu índice de performance.</li><li>Dor articular (não muscular) que persiste deve ser avaliada por um profissional.</li></ul></div>`;
  };
  A.saveRec = () => {
    const f = PV.form;
    if (!f.bed || !f.wake) { PV.toast('Informe os horários', 'bad'); return; }
    const rec = { bed: f.bed, wake: f.wake }; ['q', 'energy', 'sore', 'stress'].forEach(k => { if (f[k]) rec[k] = +f[k]; });
    St.mutDay(PV.vday(), d => { d.rec = rec; });
    PV.form = {}; PV.toast('Recuperação registrada'); PV.render();
  };

  /* ---------- CARDIO ---------- */
  /* ---------- CARDIO ---------- */
  PV.cardioCalib = () => S.cardioCalib(St.cardio());
  PV.cardioEst = f => S.cardioEstimate({ type: f.type, min: f.min, km: f.km, incl: f.incl, hr: f.hr, int: f.int, kg: PV.curWeight(), age: prof().age, sex: prof().sex, calib: (PV.cardioCalib() || {}).factor });
  PV.cardioGoal = () => { const g = core().settings.cardioGoalMin; if (+g > 0) return +g; return ['cutting', 'definicao', 'recomp'].includes(PV.goalInfo().goal) ? 120 : 60; };
  const kcalTag = c => `${fmt(c.kcal)} kcal <span class="mut2">(${esc(S.CARDIO_METHOD[c.kcalSrc] || 'estimado')})</span>`;
  P.cardio = () => {
    const d = today(), list = St.cardio().slice().sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : (b.t || '') < (a.t || '') ? -1 : 1)), gi = PV.goalInfo();
    const ws = S.weekStart(d), cw = S.cardioStats(list, ws, d), pw = S.cardioStats(list, S.addDays(ws, -7), S.addDays(ws, -1));
    const goal = PV.cardioGoal(), gk = +core().settings.cardioGoalKcal || 0;
    const mode = ui.cMode || 'min';
    const wks = [7, 6, 5, 4, 3, 2, 1, 0].map(i => { const w0 = S.addDays(ws, -7 * i); const st = S.cardioStats(list, w0, S.addDays(w0, 6)); return { l: PV.dShort(w0).replace(' ', '/'), st }; });
    const months = [5, 4, 3, 2, 1, 0].map(i => { const m0 = S.addMonths(d, -i), m1 = S.addDays(S.addMonths(m0, 1), -1); return { m0, st: S.cardioStats(list, m0, m1) }; });
    const MO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    const last30 = S.cardioStats(list, S.addDays(d, -29), d);
    const cal = PV.cardioCalib();
    const both = list.filter(c => c.kcalSrc === 'informado' && c.kcalEst > 0);
    const dPct = (a, b) => (b ? `<span class="${a >= b ? 'up' : 'dn'}">${a >= b ? '▲ +' : '▼ '}${fmt((a - b) / b * 100, 0)}%</span>` : '');
    const runs = list.filter(c => (c.type === 'corrida' || c.type === 'caminhada' || c.type === 'esteira') && +c.km > 0).map(c => ({ x: c.d, y: S.r1(+c.min / +c.km) })).reverse();
    return PV.head('Central de cardio', 'Minutos, calorias e evolução') + `
<div class="card glow"><div class="row gap">${PV.ring(cw.min / goal, 112, 11, cw.min >= goal ? 'var(--acc)' : 'var(--warn)', `<div><div class="num" style="font-size:24px;font-weight:700">${cw.min}</div><div class="xs mut">de ${goal} min</div></div>`)}<div class="f1"><p class="xs mut b">ESTA SEMANA</p><div class="big" style="font-size:30px">${fmt(cw.kcal)}<small>kcal</small></div><p class="xs mut">${cw.n} sessões${cw.km ? ' · ' + fmt(cw.km, 1) + ' km' : ''}${gk ? ' · meta ' + fmt(gk) + ' kcal' : ''}</p><p class="xs mt2">vs semana passada: min ${dPct(cw.min, pw.min) || '–'} · kcal ${dPct(cw.kcal, pw.kcal) || '–'}</p>${cw.kcal ? `<p class="xs mut">${fmt(cw.kcalInf)} kcal do relógio · ${fmt(cw.kcalEst)} estimadas</p>` : ''}</div></div>
<div class="row gap2 mt"><button class="btn pri f1" data-a="cardioSheet">${ic('plus', 18)} Registrar cardio</button><button class="btn" data-a="cardioGoals" aria-label="Metas de cardio">${ic('target', 18)}</button></div></div>
${(() => { const m0 = S.monthStart(d), cm = S.cardioStats(list, m0, d), pm0 = S.addMonths(d, -1), pm = S.cardioStats(list, pm0, S.addDays(m0, -1)); const MOx = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']; const gm = Math.round(goal * 4.3); return `<div class="card"><div class="ch">${ic('cal')}<h3>Total de ${MOx[+m0.slice(5, 7) - 1]}</h3><span class="pill n">até hoje</span></div><div class="grid2"><div class="tile"><div class="lbl">Sessões</div><div class="num">${cm.n}</div><div class="xs">${dPct(cm.n, pm.n) || '<span class="mut2">—</span>'}</div></div><div class="tile"><div class="lbl">Minutos</div><div class="num">${cm.min}</div><div class="xs">${dPct(cm.min, pm.min) || '<span class="mut2">—</span>'} <span class="mut">· meta ~${gm}</span></div></div><div class="tile"><div class="lbl">Calorias</div><div class="num">${fmt(cm.kcal)}</div><div class="xs">${dPct(cm.kcal, pm.kcal) || '<span class="mut2">—</span>'}</div></div><div class="tile"><div class="lbl">Distância</div><div class="num">${cm.km ? fmt(cm.km, 1) + ' km' : '–'}</div><div class="xs">${cm.km && pm.km ? dPct(cm.km, pm.km) : '<span class="mut2">—</span>'}</div></div></div>${PV.bar(cm.min / gm, cm.min >= gm ? 'var(--acc)' : 'var(--warn)', 7)}<p class="xs mut mt2">${cm.min} de ~${gm} min da meta mensal · mês anterior: ${pm.n} sessões, ${pm.min} min, ${fmt(pm.kcal)} kcal${cm.kcal ? ` · este mês: ${fmt(cm.kcalInf)} kcal do relógio + ${fmt(cm.kcalEst)} estimadas` : ''}</p></div>`; })()}
<div class="card"><div class="ch"><h3>Últimas 8 semanas</h3></div><div class="seg mb">${[['min', 'Minutos'], ['kcal', 'Calorias'], ['n', 'Sessões']].map(([k, l]) => `<button class="${mode === k ? 'on' : ''}" data-a="cMode" data-v="${k}">${l}</button>`).join('')}</div>
${PV.cols(wks.map(w => ({ l: w.l.split('/')[0], v: w.st[mode], c: mode === 'kcal' ? 'var(--carb)' : 'var(--acc)' })), { h: 130, goal: mode === 'min' ? goal : mode === 'kcal' && gk ? gk : 0, goalLabel: 'meta' })}
<p class="xs mut mt2">Média semanal: ${fmt(S.mean(wks.map(w => w.st.min)))} min · ${fmt(S.mean(wks.map(w => w.st.kcal)))} kcal</p></div>
<div class="card"><h3>Por mês</h3><table class="tbl mt2"><thead><tr><th>Mês</th><th class="r">Sessões</th><th class="r">Min</th><th class="r">kcal</th><th class="r">km</th></tr></thead><tbody>${months.slice().reverse().map((m, i, arr) => `<tr><td><b>${MO[+m.m0.slice(5, 7) - 1]}/${m.m0.slice(2, 4)}</b></td><td class="r">${m.st.n}</td><td class="r">${m.st.min}</td><td class="r">${fmt(m.st.kcal)} ${arr[i + 1] && arr[i + 1].st.kcal ? '<span class="xs">' + dPct(m.st.kcal, arr[i + 1].st.kcal) + '</span>' : ''}</td><td class="r">${m.st.km ? fmt(m.st.km, 1) : '–'}</td></tr>`).join('')}</tbody></table></div>
${last30.n ? `<div class="card"><h3>Por atividade (30 dias)</h3><table class="tbl mt2"><thead><tr><th>Atividade</th><th class="r">Sessões</th><th class="r">Min</th><th class="r">kcal</th><th class="r">kcal/min</th></tr></thead><tbody>${Object.keys(last30.by).sort((a, b) => last30.by[b].kcal - last30.by[a].kcal).map(k => { const b = last30.by[k]; return `<tr><td>${esc((D.CARDIO[k] || { n: k }).n)}</td><td class="r">${b.n}</td><td class="r">${b.min}</td><td class="r">${fmt(b.kcal)}</td><td class="r">${fmt(b.kcal / (b.min || 1), 1)}</td></tr>`; }).join('')}</tbody></table><p class="xs mut mt2">kcal/min mostra qual atividade gasta mais no seu tempo disponível.</p></div>` : ''}
<div class="card"><div class="ch">${ic('activity')}<h3>Relógio x estimativa do app</h3></div>${both.length ? `<p class="sm">Em ${both.length} sessão(ões) com calorias do relógio, ele marcou em média <b>${fmt(S.mean(both.map(c => (c.kcal - c.kcalEst) / c.kcalEst * 100)), 0)}%</b> ${S.mean(both.map(c => c.kcal - c.kcalEst)) >= 0 ? 'a mais' : 'a menos'} que a estimativa do app.</p>${cal ? `<p class="xs mut mt2">Calibração ativa: as próximas estimativas sem relógio são multiplicadas por <b>${fmt(cal.factor, 2)}</b> (mediana de ${cal.n} sessões).</p>` : `<p class="xs mut mt2">Com 3 sessões informadas, o app passa a calibrar as estimativas pelo seu relógio.</p>`}` : '<p class="sm mut">Informe as calorias do relógio ou do aparelho ao registrar. O app compara com a própria estimativa e, a partir de 3 sessões, calibra as estimativas para você.</p>'}</div>
<div class="card glow"><h3>Estratégia para ${esc(D.GOALS[gi.goal].n.toLowerCase())}</h3><ul class="dots sm mt2">${S.cardioPlan(gi.goal, S.readiness(St.day(d).rec || null).score, prof().restr).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
${runs.length >= 2 ? `<div class="card"><h3>Ritmo (min/km)</h3>${PV.chart('pace', { h: 150, series: [{ pts: runs, color: 'var(--acc)' }] })}<p class="xs mut">Menor é melhor: sinal de evolução cardiovascular.</p></div>` : ''}
<div class="card"><div class="ch"><h3>Atividades</h3><button class="link" data-a="cardioNew">${ic('plus', 15)} Cadastrar</button></div><div class="chips">${Object.keys(D.CARDIO).map(k => `<span class="chip ${D.CARDIO[k].custom ? 'on' : ''}">${esc(D.CARDIO[k].n)} · MET ${fmt(D.CARDIO[k].met, 1)}</span>`).join('')}</div>${(core().customCardio || []).map(c => `<div class="li"><div class="f1 t sm">${esc(c.n)} <span class="s">· MET ${fmt(c.met, 1)}</span></div><button class="ib s" data-a="cardioNew" data-v="${esc(c.id)}" aria-label="Editar">${ic('edit', 15)}</button><button class="ib s" data-a="cardioDelCustom" data-v="${esc(c.id)}" aria-label="Excluir">${ic('trash', 15)}</button></div>`).join('')}</div>
<div class="card"><h3>Histórico</h3>${list.length ? list.slice(0, 40).map(c => `<div class="li"><div class="f1"><div class="t sm">${esc((D.CARDIO[c.type] || { n: c.type }).n)} · ${c.min} min${c.km ? ' · ' + fmt(+c.km, 2) + ' km' : ''}</div><div class="s">${esc(PV.dShort(c.d))}${c.t ? ' ' + esc(c.t) : ''} · ${esc(c.int)}${c.km ? ' · ' + fmt(+c.km / (c.min / 60), 1) + ' km/h · ' + mmss(c.min * 60 / c.km) + '/km' : ''}${c.hr ? ' · FC ' + c.hr + ' bpm' : ''}${c.fromWorkout ? ' · no treino' : ''}</div><div class="s">${kcalTag(c)}${c.kcalSrc === 'informado' && c.kcalEst ? ` · app estimou ${fmt(c.kcalEst)}` : ''}</div></div><button class="ib s" data-a="cardioSheet" data-v="${esc(c.id)}" aria-label="Editar">${ic('edit', 15)}</button><button class="ib s" data-a="delCardio" data-v="${esc(c.id)}" aria-label="Excluir">${ic('trash', 15)}</button></div>`).join('') : '<p class="sm mut mt2">Nenhuma sessão registrada.</p>'}</div>
<p class="note">Estimativas: FC média (equação de Keytel), velocidade (equações do ACSM) ou METs (Compendium of Physical Activities). Calorias do relógio também são estimativas, só que com mais dados seus.</p>`;
  };
  A.cMode = v => { ui.cMode = v; PV.render(); };
  A.cardioGoals = () => {
    PV.form = { cgm: PV.cardioGoal(), cgk: core().settings.cardioGoalKcal || '' };
    PV.sheet('Metas de cardio', `<div class="fgrid">${PV.fi('cgm', 'Minutos por semana', PV.form.cgm, 'number', 'inputmode="numeric"')}${PV.fi('cgk', 'kcal por semana (opcional)', PV.form.cgk, 'number', 'inputmode="numeric"')}</div><p class="note mt2">Referência da OMS para saúde: 150–300 min/semana de atividade moderada. Em definição, 90–150 min de cardio leve a moderado costumam bastar sem prejudicar a recuperação.</p><button class="btn pri w mt" data-a="cardioGoalsSave">Salvar</button>`);
  };
  A.cardioGoalsSave = () => { const m = +PV.form.cgm, k = PV.form.cgk === '' ? '' : +PV.form.cgk; if (!(m >= 10 && m <= 1500) || (k !== '' && !(k >= 50 && k <= 20000))) { PV.toast('Valores inválidos', 'bad'); return; } St.mut('core', c => { c.settings.cardioGoalMin = m; c.settings.cardioGoalKcal = k; }); PV.closeSheet(); PV.render(); };
  A.cardioSheet = (id, el, ev, preset) => {
    const ex = id ? St.cardio().find(c => c.id === id) : null;
    const p = preset || {};
    PV.form = ex ? { _id: ex.id, ct: ex.type, cm: ex.min, ck: ex.km, cincl: ex.incl || '', ch: ex.hr, ci: ex.int, cd: ex.d, ctime: ex.t || '', ckcal: ex.kcalSrc === 'informado' ? ex.kcal : '', _fw: ex.fromWorkout || '' }
      : { ct: p.type || 'caminhada', cm: p.min || 30, ck: '', cincl: '', ch: '', ci: p.int || 'moderada', cd: today(), ctime: PV.now(), ckcal: '', _fw: p.fromWorkout || '', _sid: p.sessionId || '' };
    const f = PV.form;
    PV.sheet(ex ? 'Editar cardio' : (p.fromWorkout ? 'Cardio do treino' : 'Registrar cardio'), `<div class="fgrid"><div class="full">${PV.fs('ct', 'Atividade', f.ct, Object.keys(D.CARDIO).map(k => [k, D.CARDIO[k].n])).replace('data-c="fin"', 'data-c="cfin"')}<button class="link mt2" data-a="cardioNew">${ic('plus', 14)} Cadastrar outra atividade</button></div>
${PV.fi('cm', 'Tempo (min)', f.cm, 'number', 'inputmode="numeric"').replace('data-c="fin"', 'data-c="cfin"')}${PV.fs('ci', 'Intensidade', f.ci, [['leve', 'Leve'], ['moderada', 'Moderada'], ['intensa', 'Intensa']]).replace('data-c="fin"', 'data-c="cfin"')}
${PV.fi('ck', 'Distância (km)', f.ck, 'number', 'inputmode="decimal" placeholder="opcional"').replace('data-c="fin"', 'data-c="cfin"')}${PV.fi('cincl', 'Inclinação (%)', f.cincl, 'number', 'inputmode="decimal" placeholder="esteira"').replace('data-c="fin"', 'data-c="cfin"')}
${PV.fi('ch', 'FC média (bpm)', f.ch, 'number', 'inputmode="numeric" placeholder="opcional"').replace('data-c="fin"', 'data-c="cfin"')}${PV.fi('ckcal', 'kcal gastas (relógio/aparelho)', f.ckcal, 'number', 'inputmode="numeric" placeholder="opcional"').replace('data-c="fin"', 'data-c="cfin"')}
${PV.fi('cd', 'Data', f.cd, 'date')}${PV.fi('ctime', 'Hora', f.ctime, 'time')}</div>
<div class="tile mt" id="cEst">${PV.cardioPreview()}</div>
<button class="btn pri w mt" data-a="saveCardio">${ex ? 'Salvar alterações' : 'Salvar'}</button>`, { tall: true });
  };
  PV.cardioPreview = () => {
    const f = PV.form, e = PV.cardioEst({ type: f.ct, min: +f.cm, km: f.ck, incl: f.cincl, hr: f.ch, int: f.ci });
    const inf = +f.ckcal > 0 ? +f.ckcal : null;
    return `<div class="row sb"><div><div class="xs mut">Estimativa do app</div><div class="num b">≈ ${fmt(e.kcal)} kcal</div><div class="xs mut">${esc(S.CARDIO_METHOD[e.method])}${e.calibrated ? ' · calibrado pelo seu relógio' : ''}</div></div>${inf ? `<div class="r"><div class="xs mut">Relógio/aparelho</div><div class="num b" style="color:var(--acc)">${fmt(inf)} kcal</div><div class="xs ${inf >= e.kcal ? 'up' : 'dn'}">${inf >= e.kcal ? '+' : ''}${fmt((inf - e.kcal) / (e.kcal || 1) * 100, 0)}% vs app</div></div>` : ''}</div><p class="xs mut mt2">${inf ? 'O valor do relógio será usado nas estatísticas.' : 'Informe a FC média ou a distância para uma estimativa mais precisa, ou as kcal do relógio para usar o valor dele.'}</p>`;
  };
  C.cfin = (v, el) => { PV.form[el.dataset.k] = v; const b = PV.$('#cEst'); if (b) b.innerHTML = PV.cardioPreview(); };
  A.saveCardio = () => {
    const f = PV.form, min = +f.cm;
    if (!(min > 0 && min <= 600)) { PV.toast('Tempo inválido (1–600 min)', 'bad'); return; }
    if (f.ck !== '' && f.ck != null && !(+f.ck > 0 && +f.ck < 300)) { PV.toast('Distância inválida', 'bad'); return; }
    if (f.ch !== '' && f.ch != null && !(+f.ch >= 40 && +f.ch <= 230)) { PV.toast('FC média deve estar entre 40 e 230 bpm', 'bad'); return; }
    if (f.ckcal !== '' && f.ckcal != null && !(+f.ckcal >= 1 && +f.ckcal <= 5000)) { PV.toast('kcal inválidas (1–5000)', 'bad'); return; }
    if (f.cincl !== '' && f.cincl != null && !(+f.cincl >= 0 && +f.cincl <= 40)) { PV.toast('Inclinação entre 0 e 40%', 'bad'); return; }
    const e = PV.cardioEst({ type: f.ct, min, km: f.ck, incl: f.cincl, hr: f.ch, int: f.ci });
    const inf = +f.ckcal > 0 ? Math.round(+f.ckcal) : null;
    const rec = { id: f._id || PV.uid(), d: f.cd || today(), t: f.ctime || '', type: f.ct, min, km: f.ck === '' || f.ck == null ? '' : +f.ck, incl: f.cincl === '' || f.cincl == null ? '' : +f.cincl, hr: f.ch === '' || f.ch == null ? '' : +f.ch, int: f.ci, kcal: inf || e.kcal, kcalEst: e.kcal, kcalSrc: inf ? 'informado' : e.method, fromWorkout: f._fw || undefined };
    St.mut('cardio', c => { c.list = c.list || []; const i = c.list.findIndex(x => x.id === rec.id); if (i >= 0) c.list[i] = rec; else c.list.push(rec); });
    if (f._fw && core().active && core().active.id === f._fw) actMut(x => { x.cardioDone = rec.id; });
    if (f._sid) { const ss = St.sessions().find(x => x.id === f._sid); if (ss) St.mut('w-' + ss.date.slice(0, 7), w => { const t = (w.sessions || []).find(x => x.id === f._sid); if (t) t.cardio = rec.id; }); }
    PV.closeSheet(); PV.toast(`Cardio salvo · ${fmt(rec.kcal)} kcal${inf ? ' (relógio)' : ' (estimado)'}`); PV.render();
  };
  PV.todayCardioCard = () => {
    const d = today(), done = PV.sessionsOn(d), list = St.cardio().filter(c => c.d === d);
    const sess = done[done.length - 1], plan = sess ? PV.dayCardio(sess.dayKey) : null;
    const tot = list.reduce((a, c) => a + (+c.kcal || 0), 0);
    return `<div class="card ${list.length ? '' : 'glow'}"><div class="ch">${ic('activity')}<h3>Cardio de hoje</h3>${list.length ? `<span class="pill">${list.reduce((a, c) => a + +c.min, 0)} min · ${fmt(tot)} kcal</span>` : ''}</div>
${list.map(c => `<div class="li"><div class="f1"><div class="t sm">${esc((D.CARDIO[c.type] || { n: c.type }).n)} · ${c.min} min</div><div class="s">${kcalTag(c)}</div></div><button class="ib s" data-a="cardioSheet" data-v="${esc(c.id)}" aria-label="Editar">${ic('edit', 15)}</button></div>`).join('')}
${!list.length && plan ? `<p class="sm">Planejado para o treino de hoje (${esc(sess.name.split(' — ')[0])}): <b>${esc(PV.cardioTxt(plan))}</b></p>` : ''}
<div class="acts">${sess && plan && !list.length ? `<button class="btn pri sm" data-a="cardioFromSession" data-v="${esc(sess.id)}">${ic('plus', 15)} Registrar cardio do treino</button>` : `<button class="btn ${list.length ? '' : 'pri'} sm" data-a="cardioSheet">${ic('plus', 15)} Registrar cardio</button>`}<button class="btn sm ghost" data-a="go" data-v="cardio">${ic('trend', 15)} Ver estatísticas</button></div></div>`;
  };
  A.cardioFromSession = sid => { const ss = St.sessions().find(x => x.id === sid); const c = ss && PV.dayCardio(ss.dayKey); A.cardioSheet(null, null, null, c ? { type: c.type, min: c.min, int: c.int, sessionId: sid } : {}); };
  A.delCardio = id => PV.confirm('Excluir sessão de cardio?', 'Ela sai do histórico e das estatísticas.', 'Excluir', () => { St.mut('cardio', c => { c.list = (c.list || []).filter(x => x.id !== id); }); PV.render(); }, true);

  /* ---------- SUPLEMENTOS ---------- */
  P.supl = () => {
    const ss = core().supps || [], taken = St.day(PV.vday()).supp || {};
    return PV.head('Suplementos', 'Doses, horários, estoque e dieta') + PV.dayBar() + `
<button class="btn pri w" data-a="suppSheet">${ic('plus', 18)} Cadastrar suplemento</button>
${ss.length ? ss.map(s => { const low = s.stock !== '' && s.stock != null && +s.stock <= 7; return `<div class="card"><div class="row gap"><div class="f1"><b>${esc(s.n)}</b><p class="xs mut">${esc(s.dose)} ${esc(s.unit)}${s.time ? ' · ' + esc(s.time) : ''} · ${esc((D.MEALS.find(m => m.id === s.meal) || {}).n || '')}${s.stock !== '' && s.stock != null ? ' · estoque: ' + s.stock + ' doses' : ''}</p></div><button class="btn sm ${taken[s.id] ? 'pri' : ''}" data-a="suppTaken" data-v="${esc(s.id)}">${taken[s.id] ? ic('check', 16) + ' Tomei' : 'Tomar'}</button></div>
${low ? `<p class="xs mt2" style="color:var(--warn)">Estoque baixo: ${s.stock} doses restantes.</p>` : ''}
<div class="tog mt2"><div><b class="sm">Incluir na dieta</b><p class="xs mut">${+s.kcal ? `${fmt(+s.kcal)} kcal · P ${fmt(+s.p, 1)} · C ${fmt(+s.c, 1)} · G ${fmt(+s.f, 1)} por dose entram na conta da refeição` : 'Sem calorias relevantes'}</p></div><button class="sw ${s.diet ? 'on' : ''}" data-a="suppDiet" data-v="${esc(s.id)}" aria-label="Incluir na dieta"></button></div>
${s.diet ? `<p class="xs mt2" style="color:var(--acc)">Na dieta: ${esc((PV.mealsCfg().find(m => m.id === s.meal) || {}).n || s.meal)}${+s.p >= 10 ? ' — substitui parte da proteína dessa refeição' : ''}.</p>` : ''}${s.ev ? `<p class="xs mut mt2">${esc(s.ev)}</p>` : ''}<div class="row gap2 mt2"><button class="btn sm" data-a="suppEdit" data-v="${esc(s.id)}">${ic('edit', 15)} Editar</button><button class="btn sm ghost" data-a="suppDel" data-v="${esc(s.id)}">${ic('trash', 15)}</button></div></div>`; }).join('') : '<div class="card empty mt">Nenhum suplemento cadastrado.</div>'}
<div class="card"><h3>Histórico (14 dias)</h3>${ss.length ? ss.map(s => `<div class="row gap2 mt2"><span class="sm f1">${esc(s.n)}</span>${[13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(i => `<i style="width:12px;height:12px;border-radius:4px;background:${(St.day(S.addDays(today(), -i)).supp || {})[s.id] ? 'var(--acc)' : 'var(--track)'}"></i>`).join('')}</div>`).join('') : '<p class="sm mut">—</p>'}</div>
<p class="note mt">O app registra apenas o que você informa e não recomenda esteroides anabolizantes, medicamentos prescritos ou doses acima das evidências. Converse com um profissional antes de iniciar qualquer suplemento.</p>`;
  };
  A.suppSheet = id => {
    const s = id ? (core().supps || []).find(x => x.id === id) : null;
    PV.form = s ? Object.assign({}, s) : { n: '', dose: '', unit: 'g', time: '', meal: 'cafe', stock: '', kcal: 0, p: 0, c: 0, f: 0, diet: false, ev: '' };
    PV.sheet(s ? 'Editar suplemento' : 'Novo suplemento', `${s ? '' : `<p class="xs mut b">MODELOS (valores genéricos — ajuste pelo rótulo)</p><div class="chips mt2">${D.SUPP_PRESETS.map((x, i) => `<button class="chip" data-a="suppPreset" data-v="${i}">${esc(x.n)}</button>`).join('')}</div>`}
<div class="fgrid mt" id="suppF">${PV.suppFields()}</div><button class="btn pri w mt" data-a="suppSave" data-v="${s ? esc(s.id) : ''}">Salvar</button>`, { tall: true });
  };
  PV.suppFields = () => { const f = PV.form; return `<div class="full">${PV.fi('n', 'Nome', f.n)}</div>${PV.fi('dose', 'Dose', f.dose, 'number', 'inputmode="decimal"')}${PV.fs('unit', 'Unidade', f.unit, [['g', 'g'], ['mg', 'mg'], ['ml', 'ml'], ['cáps', 'cápsula(s)'], ['comp', 'comprimido(s)'], ['scoop', 'scoop']])}${PV.fi('time', 'Horário', f.time, 'time')}${PV.fs('meal', 'Junto com', f.meal, D.MEALS.map(m => [m.id, m.n]))}${PV.fi('stock', 'Estoque (doses)', f.stock, 'number', 'inputmode="numeric" placeholder="opcional"')}${PV.fi('kcal', 'kcal por dose', f.kcal, 'number', 'inputmode="decimal"')}${PV.fi('p', 'Proteína (g/dose)', f.p, 'number', 'inputmode="decimal"')}${PV.fi('c', 'Carbo (g/dose)', f.c, 'number', 'inputmode="decimal"')}${PV.fi('f', 'Gordura (g/dose)', f.f, 'number', 'inputmode="decimal"')}`; };
  A.suppPreset = i => { const x = D.SUPP_PRESETS[+i]; Object.assign(PV.form, { n: x.n, dose: x.dose, unit: x.unit, kcal: x.kcal, p: x.p, c: x.c, f: x.f, meal: x.meal, ev: x.ev, key: x.key || '' }); PV.$('#suppF').innerHTML = PV.suppFields(); };
  A.suppSave = id => {
    const f = PV.form;
    if (!f.n || !(+f.dose > 0)) { PV.toast('Informe nome e dose', 'bad'); return; }
    if (['kcal', 'p', 'c', 'f'].some(k => f[k] !== '' && (isNaN(+f[k]) || +f[k] < 0))) { PV.toast('Valores nutricionais inválidos', 'bad'); return; }
    const rec = { id: id || PV.uid(), n: f.n, dose: +f.dose, unit: f.unit, time: f.time || '', meal: f.meal, stock: f.stock === '' ? '' : +f.stock, kcal: +f.kcal || 0, p: +f.p || 0, c: +f.c || 0, f: +f.f || 0, diet: !!f.diet, ev: f.ev || '', key: f.key || '' };
    St.mut('core', c => { c.supps = c.supps || []; const i = c.supps.findIndex(x => x.id === rec.id); if (i >= 0) c.supps[i] = rec; else c.supps.push(rec); });
    PV.closeSheet(); PV.toast('Suplemento salvo'); PV.render();
  };
  A.suppEdit = id => A.suppSheet(id);
  A.suppDel = id => PV.confirm('Excluir suplemento?', 'O histórico de consumo também deixa de aparecer.', 'Excluir', () => { St.mut('core', c => { c.supps = (c.supps || []).filter(x => x.id !== id); }); PV.render(); }, true);
  /* Incluir na dieta: escolhe a refeição e mostra o que sai do cardápio para o suplemento entrar. */
  A.suppDiet = id => {
    const s = (core().supps || []).find(x => x.id === id); if (!s) return;
    if (s.diet) { St.mut('core', c => { const x = c.supps.find(y => y.id === id); x.diet = false; }); PV.toast('Removido da dieta: o cardápio voltou ao normal'); PV.render(); return; }
    const meals = PV.mealsCfg().filter(m => m.on !== false), prot = +s.p >= 10;
    const sug = prot ? (['pos', 'lanche2', 'lanche1', 'ceia', 'cafe'].find(m => meals.some(x => x.id === m)) || meals[0].id) : (meals.some(x => x.id === s.meal) ? s.meal : 'almoco');
    PV.sheet('Incluir ' + s.n + ' na dieta', `<p class="sm mut">${prot ? `Cada dose tem ${fmt(+s.p, 1)} g de proteína. Ele entra no lugar de parte da proteína da refeição escolhida (frango, ovo, carne…) e o app recalcula as quantidades para manter suas metas.` : 'Sem calorias relevantes: ele aparece na refeição escolhida como lembrete de horário, sem mudar as quantidades.'}</p><p class="f mt">Em qual refeição?</p>${meals.map(m => `<button class="li" style="width:100%;text-align:left" data-a="suppDietPick" data-v="${esc(id)}|${m.id}"><div class="f1"><div class="t sm">${esc(m.n)} <span class="mut">· ${esc(m.t)}</span></div>${m.id === sug ? '<div class="s">sugerido</div>' : ''}</div>${ic('right', 16)}</button>`).join('')}`, { tall: true });
  };
  A.suppDietPick = v => {
    const [id, meal] = v.split('|');
    St.mut('core', c => { const x = c.supps.find(y => y.id === id); x.diet = true; x.meal = meal; });
    PV.closeSheet();
    const m = PV.plan(today()).meals.find(x => x.id === meal), F = PV.F();
    const ch = m && m.swap ? m.swap.changes.filter(c => c.to < c.from) : [];
    PV.sheet('Pronto: está na dieta', `<p class="sm">${esc((core().supps.find(y => y.id === id) || {}).n)} entrou em <b>${esc(m ? m.n : meal)}</b>.</p>${ch.length ? `<p class="sm mt2">Para manter as metas, saiu:</p><ul class="dots sm mt2">${ch.map(c => `<li>${esc((F[c.f] || {}).n || c.f)}: ${Math.round(c.from)} g → <b>${Math.round(c.to)} g</b></li>`).join('')}</ul>` : ''}<p class="xs mut mt2">Veja em Nutrição → Plano. Para desfazer, desligue "Incluir na dieta".</p><button class="btn pri w mt" data-a="closeSheet">Ok</button>`);
    PV.render();
  };
  A.suppTaken = (id, silent) => {
    const s = (core().supps || []).find(x => x.id === id); if (!s) return;
    const was = !!(St.day(PV.vday()).supp || {})[id];
    if (was && silent === true) return;
    St.mutDay(PV.vday(), d => { d.supp = d.supp || {}; d.supp[id] = !was; if (s.diet) { d.log = (d.log || []).filter(x => !(x.suppId === id)); if (!was) d.log.push({ id: PV.uid(), meal: s.meal, f: 'sup:' + id, g: s.dose, t: PV.now(), suppId: id }); } });
    if (s.stock !== '' && s.stock != null) St.mut('core', c => { const x = c.supps.find(y => y.id === id); x.stock = Math.max(0, +x.stock + (was ? 1 : -1)); });
    if (silent !== true) { PV.haptic(); PV.render(); }
  };

  /* ---------- CHECK-IN SEMANAL ---------- */
  P.checkin = embedded => {
    const d = today(), cis = St.bodyList('checkins').slice().sort((a, b) => (a.d < b.d ? -1 : 1));
    const last = cis[cis.length - 1], gi = PV.goalInfo();
    if (!PV.form._ci) {
      const planned = [0, 1, 2, 3, 4, 5, 6].filter(i => PV.isTrainDay(S.addDays(d, -i))).length;
      const done = St.sessions().filter(s => S.diffDays(d, s.date) < 7).length;
      const logged = [0, 1, 2, 3, 4, 5, 6].map(i => S.addDays(d, -i)).filter(x => (St.day(x).log || []).length);
      const t = PV.targets();
      const adh = Math.round(logged.filter(x => Math.abs(PV.consumed(x).kcal - t.kcal) / t.kcal <= 0.15).length / 7 * 100);
      const a0 = S.weekAvg(PV.weights(), d);
      PV.form = { _ci: 1, weight: a0 ? S.r1(a0) : '', waist: '', sleep: '', energy: '', hunger: '', stress: '', gym: '', pain: '', adherence: logged.length ? adh : '', workouts: planned ? Math.min(100, Math.round(done / planned * 100)) : 100, satisf: '' };
    }
    const f = PV.form;
    const res = ui.ciResult;
    const body2 = `${last ? `<p class="sm mut mb">Último check-in: ${esc(PV.dLong(last.d))}${S.diffDays(d, last.d) < 6 ? ` · o próximo é recomendado em ${6 - S.diffDays(d, last.d) + 1} dia(s)` : ''}</p>` : ''}
${res ? PV.ciResult(res) : ''}
<div class="card"><h3>Check-in da semana</h3><p class="xs mut">Peso médio, adesão e treinos já vêm calculados dos seus registros — ajuste se precisar.</p>
<div class="fgrid mt">${PV.fi('weight', 'Peso médio da semana (kg)', f.weight, 'number', 'inputmode="decimal" step="0.1"')}${PV.fi('waist', 'Cintura (cm)', f.waist, 'number', 'inputmode="decimal"')}${PV.fi('adherence', 'Adesão alimentar (%)', f.adherence, 'number', 'inputmode="numeric"')}${PV.fi('workouts', 'Treinos cumpridos (%)', f.workouts, 'number', 'inputmode="numeric"')}</div>
${[['sleep', 'Qualidade do sono', ['Péssima', '', '', '', 'Ótima']], ['energy', 'Nível de energia', ['Muito baixo', '', '', '', 'Muito alto']], ['hunger', 'Fome', ['Nenhuma', '', '', '', 'Muita']], ['stress', 'Estresse', ['Baixo', '', '', '', 'Muito alto']], ['gym', 'Desempenho na academia', ['Caindo', '', '', '', 'Evoluindo']], ['pain', 'Dores musculares', ['Nenhuma', '', '', '', 'Muitas']], ['satisf', 'Satisfação com os resultados', ['Nada', '', '', '', 'Muito']]].map(([k, l, lb]) => `<p class="f mt">${l}</p>${PV.scale(k, f[k], lb)}`).join('')}
<button class="btn pri w mt" data-a="saveCheckin">Enviar check-in e analisar</button></div>
${cis.length ? `<div class="card"><h3>Histórico</h3>${cis.slice().reverse().map(c => `<div class="li"><div class="f1"><div class="t sm">${esc(PV.dShort(c.d))} · ${c.weight ? fmt(+c.weight, 1) + ' kg' : '–'}${c.waist ? ' · cintura ' + fmt(+c.waist, 1) : ''}</div><div class="s">adesão ${c.adherence !== '' ? c.adherence + '%' : '–'} · treinos ${c.workouts}% · energia ${c.energy || '–'}/5 · sono ${c.sleep || '–'}/5</div></div></div>`).join('')}</div>` : ''}`;
    return embedded ? body2 : PV.head('Check-in semanal', D.GOALS[gi.goal].n) + body2;
  };
  PV.ciResult = r => `<div class="card glow"><div class="ch">${ic('spark')}<h3>Análise da semana</h3></div>${r.pct != null ? `<p class="sm">Média de peso: <b>${fmt(r.a0, 1)} kg</b> (semana anterior ${fmt(r.a1, 1)} kg) → <b>${r.pct > 0 ? '+' : ''}${fmt(r.pct, 2)}%</b>. Faixa esperada: ${r.rate[0]}% a ${r.rate[1]}%/semana.</p>` : ''}
${r.items.map(i => `<div class="sug mt2 ${i.action ? '' : ''}"><div class="sm b">${esc(i.t)}</div><p class="xs mut mt2">${esc(i.why)}</p>${i.action ? `<div class="row gap2 mt2"><button class="btn pri sm" data-a="ciApprove" data-v="${i.action.delta}">Aprovar ajuste</button><button class="btn sm" data-a="ciReject">Agora não</button></div>` : ''}</div>`).join('')}</div>`;
  A.saveCheckin = () => {
    const f = PV.form, d = today();
    if (f.adherence !== '' && !(+f.adherence >= 0 && +f.adherence <= 100)) { PV.toast('Adesão deve ser 0–100%', 'bad'); return; }
    const rec = { d }; ['weight', 'waist', 'adherence', 'workouts', 'sleep', 'energy', 'hunger', 'stress', 'gym', 'pain', 'satisf'].forEach(k => { rec[k] = f[k] === '' || f[k] == null ? '' : +f[k]; });
    St.mut('body', b => { b.checkins = (b.checkins || []).filter(x => x.d !== d).concat(rec); if (rec.waist) { b.meas = (b.meas || []); const m = b.meas.find(x => x.d === d); if (m) m.waist = rec.waist; else b.meas.push({ d, waist: rec.waist }); b.meas.sort((a, c) => (a.d < c.d ? -1 : 1)); } });
    const r = S.analyzeWeek({ goal: PV.goalInfo().goal, today: d, weights: PV.weights(), checkin: rec });
    ui.ciResult = r; PV.form = {}; PV.toast('Check-in salvo'); PV.render(); window.scrollTo(0, 0);
  };
  A.ciApprove = delta => { St.mut('core', c => { c.profile.kcalAdj = (+c.profile.kcalAdj || 0) + +delta; c.appliedAdj = (c.appliedAdj || []).concat({ d: today(), delta: +delta }); }); ui.ciResult = null; PV.toast(`Ajuste de ${delta > 0 ? '+' : ''}${delta} kcal aplicado. Nova meta: ${fmt(PV.targets().kcal)} kcal`); PV.render(); };
  A.ciReject = () => { ui.ciResult = null; PV.toast('Plano mantido'); PV.render(); };

  /* ---------- MEU FOCO (antes "Shape em V"): segue o foco escolhido no perfil ---------- */
  PV.FOCUS_MEAS = { shapev: ['shoulders', 'waist'], costas: ['shoulders', 'chest'], ombros: ['shoulders'], peitoral: ['chest'], bracos: ['arm', 'forearm'], pernas: ['thigh', 'calf'], gluteos: ['hip', 'thigh'], abdomen: ['waist', 'abdomen'], emagrecer: ['waist', 'abdomen', 'hip'], forca: ['thigh', 'chest'], saude: ['waist'], equilibrado: ['chest', 'arm', 'thigh', 'waist'] };
  P.shape = embedded => {
    const ms = (St.bodyList('meas') || []).slice().sort((a, b) => (a.d < b.d ? -1 : 1)), p = prof(), d = today();
    const fo = PV.focus(), prio = PV.prio(), name = PV.focusName();
    const vlike = fo.some(k => ['shapev', 'costas', 'ombros'].includes(k));
    const last = ms.slice().reverse().find(m => m.shoulders && m.waist) || (p.shoulders && p.waist ? { shoulders: +p.shoulders, waist: +p.waist, d } : null);
    const ratio = last ? last.shoulders / last.waist : null;
    const rpts = ms.filter(m => m.shoulders && m.waist).map(m => ({ x: m.d, y: Math.round(m.shoulders / m.waist * 1000) / 1000 }));
    const ss7 = St.sessions().filter(s => S.diffDays(d, s.date) < 7);
    const v7 = S.volumeByMuscle(ss7, D.EX);
    const pr = PV.program(), planned = S.plannedVolume(pr.order.map(k => pr.days[k]), D.EX, (p.trainDays || []).length);
    const src = ss7.length ? v7 : planned;
    const mx = Math.max(...Object.values(src), 1), heat = {};
    Object.keys(src).forEach(m => { if (src[m] > 0) heat[m] = src[m] / mx; });
    const freq = m => ss7.filter(s => (s.ex || []).some(e => D.EX[e.id] && (D.EX[e.id].prim.includes(m)) && S.working(e.sets).length)).length;
    const lm = ms[ms.length - 1] || {};
    const absSets = planned.abs + planned.obliques;
    const mkeys = []; (fo.length ? fo : ['equilibrado']).forEach(k => (PV.FOCUS_MEAS[k] || []).forEach(x => { if (!mkeys.includes(x)) mkeys.push(x); }));
    const mlabel = k => (PV.MEAS.find(x => x[0] === k) || [k, k])[1];
    const mcharts = mkeys.filter(k => !(vlike && k === 'shoulders' && false)).slice(0, 4).map(k => { const pts = ms.filter(m => m[k]).map(m => ({ x: m.d, y: +m[k] })); const f0 = pts[0], fl = pts[pts.length - 1]; return `<div class="card"><div class="row sb"><h3>${esc(mlabel(k))}</h3>${pts.length > 1 ? `<span class="sm ${(k === 'waist' || k === 'abdomen' || (k === 'hip' && fo.includes('emagrecer'))) ? (fl.y <= f0.y ? 'up' : 'dn') : (fl.y >= f0.y ? 'up' : 'dn')}">${fl.y - f0.y >= 0 ? '+' : ''}${fmt(fl.y - f0.y, 1)} cm</span>` : ''}</div>${PV.chart('fm_' + k, { h: 130, series: [{ pts, color: 'var(--acc)', area: true }], empty: 'Registre ' + mlabel(k).toLowerCase() + ' em Evolução → Medidas' })}</div>`; }).join('');
    const focusCard = `<div class="card glow"><p class="xs mut b">SEU FOCO</p><h2 class="mt2">${esc(name)}</h2><p class="sm mut mt2">${fo.length ? fo.map(k => esc(D.FOCUS[k].d)).join(' · ') : 'Nenhum foco escolhido: o treino desenvolve o corpo por igual.'}</p><div class="chips mt">${prio.map(m => `<span class="pill">${esc(D.MUSCLES[m])}</span>`).join(' ')}</div><button class="btn sm mt" data-a="go" data-v="perfil">${ic('edit', 14)} ${fo.length ? 'Mudar foco' : 'Escolher um foco'}</button></div>`;
    const ratioCard = vlike ? `<div class="card"><p class="xs mut b">RELAÇÃO OMBROS / CINTURA</p><div class="row gap mt2"><div class="big">${ratio ? fmt(ratio, 2) : '–'}</div><div class="f1 xs mut">${ratio ? `Ombros ${fmt(last.shoulders, 1)} cm ÷ cintura ${fmt(last.waist, 1)} cm. Referência estética clássica: ~1,6 (proporção áurea). ${ratio >= 1.6 ? 'Você já está nela.' : 'Faltam ' + fmt(1.6 * last.waist - last.shoulders, 1) + ' cm de ombro ou ' + fmt(last.waist - last.shoulders / 1.6, 1) + ' cm a menos de cintura.'}` : 'Registre ombros e cintura em Evolução → Medidas.'}</div></div>
${rpts.length ? PV.chart('ratio', { h: 150, series: [{ pts: rpts, color: 'var(--acc)', area: true }], ref: 1.6, refLabel: '1,6', yf: v => fmt(v, 2) }) : ''}<p class="note mt2">Referência estética, não indicador de saúde.</p></div>` : '';
    const absOn = fo.some(k => ['shapev', 'abdomen', 'emagrecer', 'saude'].includes(k)) || !fo.length;
    const body = `${focusCard}${ratioCard}${mcharts}
<div class="card"><h3>${ss7.length ? 'Volume dos últimos 7 dias' : 'Volume semanal planejado'}</h3><div class="mt">${PV.bodyMap(heat, { h: 220 })}</div>
${prio.map(m => { const tg = ['abs', 'obliques'].includes(m) ? (D.VOLUME_TARGET[m]) : S.focusRange(m); const v = src[m] || 0; return `<div class="mt2"><div class="row sb xs"><b>${esc(D.MUSCLES[m])}</b><span class="mut">${fmt(v, 1)} séries${ss7.length ? ' · ' + freq(m) + 'x na semana' : ''} <span class="mut2">(${tg[0]}–${tg[1]})</span></span></div>${PV.bar(v / tg[1], v < tg[0] ? 'var(--warn)' : 'var(--acc)', 7)}</div>`; }).join('')}<p class="note mt2">Os demais grupos continuam no treino, dentro da faixa de manutenção.</p></div>
<div class="card"><h3>Simetria e proporções</h3>${lm.arm || lm.calf || lm.neck || lm.chest ? `<table class="tbl mt2"><tbody>${lm.arm && lm.calf ? `<tr><td>Braço vs panturrilha</td><td class="r">${fmt(lm.arm, 1)} / ${fmt(lm.calf, 1)} cm</td><td class="r ${Math.abs(lm.arm - lm.calf) <= 2 ? 'up' : 'mut'}">${Math.abs(lm.arm - lm.calf) <= 2 ? 'equilibrado' : (lm.arm > lm.calf ? 'panturrilha menor' : 'braço menor')}</td></tr>` : ''}${lm.arm && lm.neck ? `<tr><td>Braço vs pescoço</td><td class="r">${fmt(lm.arm, 1)} / ${fmt(lm.neck, 1)} cm</td><td class="r ${Math.abs(lm.arm - lm.neck) <= 2 ? 'up' : 'mut'}">${Math.abs(lm.arm - lm.neck) <= 2 ? 'equilibrado' : 'diferença ' + fmt(Math.abs(lm.arm - lm.neck), 1)}</td></tr>` : ''}${lm.chest && lm.waist ? `<tr><td>Peitoral / cintura</td><td class="r">${fmt(lm.chest / lm.waist, 2)}</td><td class="r mut">ref. ~1,4</td></tr>` : ''}${lm.thigh && lm.calf ? `<tr><td>Coxa / panturrilha</td><td class="r">${fmt(lm.thigh / lm.calf, 2)}</td><td class="r mut">ref. ~1,5</td></tr>` : ''}</tbody></table><p class="note mt2">Proporções clássicas de fisiculturismo, apenas como referência estética.</p>` : '<p class="sm mut mt2">Registre braço, panturrilha, pescoço, peitoral e coxa em Medidas para ver as proporções.</p>'}</div>
${absOn ? `<div class="card"><h3>Plano abdominal</h3><ul class="dots sm mt2"><li>${fmt(absSets, 1)} séries semanais de abdômen/core no seu programa, em 2–3 sessões.</li><li>Trate o abdômen como músculo: carga progressiva (abdominal na polia), 10–15 reps, RIR 1.</li><li>Estabilidade: roda abdominal e Pallof press protegem a lombar e afinam a cintura funcionalmente.</li><li>A definição aparece com a redução do % de gordura geral: <b>não existe perda de gordura localizada</b>. Dieta, cardio e sono decidem.</li></ul></div>` : ''}
<div class="card"><h3>Estratégia cardiovascular</h3><ul class="dots sm mt2">${S.cardioPlan(PV.goalInfo().goal, S.readiness(St.day(d).rec || null).score, p.restr, PV.focus()).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
    return embedded ? body : PV.head('Meu foco: ' + name, prio.map(m => D.MUSCLES[m]).slice(0, 5).join(', ')) + body;
  };

  /* ---------- RELATÓRIOS ---------- */
  PV.report = n => {
    const d = today(), t = PV.targets(), days = []; for (let i = 0; i < n; i++) days.push(S.addDays(d, -i));
    const logged = days.filter(x => (St.day(x).log || []).length);
    const avgK = logged.length ? logged.reduce((s, x) => s + PV.consumed(x).kcal, 0) / logged.length : null;
    const avgP = logged.length ? logged.reduce((s, x) => s + PV.consumed(x).p, 0) / logged.length : null;
    const adh = logged.filter(x => Math.abs(PV.consumed(x).kcal - t.kcal) / t.kcal <= 0.15).length;
    const ss = St.sessions().filter(s => days.includes(s.date)), planned = days.filter(x => PV.isTrainDay(x)).length;
    const vol = ss.reduce((s, x) => s + S.sessionVolume(x), 0), prs = ss.reduce((s, x) => s + (x.prs || []).length, 0);
    const wGoal = days.filter(x => PV.water(x) >= PV.waterGoal(x).ml).length, wAvg = days.reduce((s, x) => s + PV.water(x), 0) / n;
    const card = St.cardio().filter(c => days.includes(c.d));
    const sl = days.map(x => St.day(x).rec).filter(r => r && r.bed).map(r => S.sleepHours(r.bed, r.wake));
    const w = PV.weights(), wIn = w.filter(x => days.includes(x.d));
    const wch = wIn.length >= 2 ? wIn[wIn.length - 1].kg - wIn[0].kg : null;
    const ms = (St.bodyList('meas') || []).filter(m => m.waist && days.includes(m.d));
    const waistCh = ms.length >= 2 ? ms[ms.length - 1].waist - ms[0].waist : null;
    const good = [], improve = [], recs = [];
    if (logged.length && avgP >= t.p * 0.9) good.push(`Proteína média de ${fmt(avgP)} g/dia (meta ${t.p} g).`); else if (logged.length) { improve.push(`Proteína média de ${fmt(avgP)} g/dia, abaixo da meta de ${t.p} g.`); recs.push('Inclua a fonte proteica do plano em todas as refeições; o whey pode completar o pós-treino.'); }
    if (logged.length < n * 0.6) { improve.push(`Alimentação registrada em ${logged.length} de ${n} dias.`); recs.push('Use “Comi” no plano: um toque registra a refeição inteira.'); } else good.push(`Registro alimentar em ${logged.length} de ${n} dias.`);
    if (planned) { if (ss.length >= planned) good.push(`${ss.length} treinos de ${planned} planejados.`); else { improve.push(`${ss.length} treinos de ${planned} planejados.`); recs.push('Se a agenda está apertada, considere a divisão Upper/Lower (4 dias).'); } }
    if (prs) good.push(`${prs} recorde(s) pessoal(is).`);
    if (wGoal >= n * 0.7) good.push(`Meta de água em ${wGoal} de ${n} dias.`); else { improve.push(`Meta de água em ${wGoal} de ${n} dias.`); recs.push('Deixe uma garrafa visível e registre com os botões rápidos.'); }
    if (sl.length) { const a = S.mean(sl); if (a >= 7) good.push(`Sono médio de ${fmt(a, 1)} h.`); else { improve.push(`Sono médio de ${fmt(a, 1)} h (ideal 7–9 h).`); recs.push('Antecipe o horário de dormir em 30 min nesta semana.'); } } else improve.push('Sem registros de sono no período.');
    return { n, logged: logged.length, avgK, avgP, adh, sessions: ss.length, planned, vol, prs, wGoal, wAvg, card, sl, wch, waistCh, good, improve, recs, t };
  };
  P.relat = () => {
    const n = { diario: 1, semanal: 7, mensal: 30 }[ui.rep], r = PV.report(n);
    const rows = [['Adesão alimentar', r.logged ? `${Math.round(r.adh / n * 100)}% dos dias na meta (±15%)` : 'sem registros'], ['Calorias médias', r.avgK != null ? fmt(r.avgK) + ' kcal (meta ' + fmt(r.t.kcal) + ')' : '–'], ['Proteína média', r.avgP != null ? fmt(r.avgP) + ' g (meta ' + r.t.p + ')' : '–'], ['Treinos', `${r.sessions} de ${r.planned} planejados`], ['Volume de treino', fmt(r.vol) + ' kg'], ['Recordes pessoais', r.prs], ['Peso', r.wch != null ? (r.wch > 0 ? '+' : '') + fmt(r.wch, 1) + ' kg' : '–'], ['Cintura', r.waistCh != null ? (r.waistCh > 0 ? '+' : '') + fmt(r.waistCh, 1) + ' cm' : '–'], ['Hidratação', `média ${fmt(r.wAvg / 1000, 2)} L · meta em ${r.wGoal}/${n} dias`], ['Cardio', `${r.card.length} sessões · ${r.card.reduce((s, c) => s + +c.min, 0)} min · ≈ ${r.card.reduce((s, c) => s + c.kcal, 0)} kcal`], ['Sono', r.sl.length ? 'média ' + fmt(S.mean(r.sl), 1) + ' h' : '–']];
    { const hh = PV.health(); if (hh.items.length) { rows.push(['Exames (último resultado)', `${hh.count.ok} verde · ${hh.count.att} amarelo · ${hh.count.bad} vermelho`]); const ev = S.labEvolution(PV.exams(), PV.sexCode()); if (ev.length) rows.push(['Exames vs. anterior', `${ev.filter(e => e.dir === 'better').length} melhoraram · ${ev.filter(e => e.dir === 'worse').length} pioraram`]); hh.items.filter(i => i.ev.s === 'bad').forEach(i => r.improve.push(`${i.lab.n}: ${i.ev.l.toLowerCase()} — veja Central Saúde`)); } }
    PV._repText = `Relatório ${ui.rep} — PV FIT AI (${PV.dLong(today())})\n` + rows.map(x => `${x[0]}: ${x[1]}`).join('\n') + `\n\nPontos positivos:\n${r.good.map(x => '- ' + x).join('\n') || '-'}\n\nPontos de melhoria:\n${r.improve.map(x => '- ' + x).join('\n') || '-'}\n\nRecomendações:\n${r.recs.map(x => '- ' + x).join('\n') || '- Manter o plano.'}`;
    return PV.head('Relatórios', 'Performance do período') + `<div class="seg mb">${[['diario', 'Diário'], ['semanal', 'Semanal'], ['mensal', 'Mensal']].map(([k, l]) => `<button class="${ui.rep === k ? 'on' : ''}" data-a="rep" data-v="${k}">${l}</button>`).join('')}</div>
<div class="card"><table class="tbl"><tbody>${rows.map(x => `<tr><td class="mut">${x[0]}</td><td class="r b">${esc(x[1])}</td></tr>`).join('')}</tbody></table></div>
<div class="card"><h3 class="up">Pontos positivos</h3><ul class="dots sm">${r.good.map(x => `<li>${esc(x)}</li>`).join('') || '<li>—</li>'}</ul><h3 class="mt" style="color:var(--warn)">Pontos de melhoria</h3><ul class="dots sm">${r.improve.map(x => `<li>${esc(x)}</li>`).join('') || '<li>—</li>'}</ul><h3 class="mt">Recomendações</h3><ul class="dots sm">${r.recs.map(x => `<li>${esc(x)}</li>`).join('') || '<li>Manter o plano atual.</li>'}</ul></div>
<div class="grid2 mt"><button class="btn" data-a="copyRep">${ic('copy', 16)} Copiar relatório</button><button class="btn" data-a="exportJSON">${ic('dl', 16)} Dados (JSON)</button><button class="btn" data-a="exportCSV" data-v="pesos">${ic('dl', 16)} Pesos (CSV)</button><button class="btn" data-a="exportCSV" data-v="treinos">${ic('dl', 16)} Treinos (CSV)</button><button class="btn" data-a="exportCSV" data-v="alimentacao">${ic('dl', 16)} Alimentação (CSV)</button><button class="btn" data-a="exportCSV" data-v="cardio">${ic('dl', 16)} Cardio (CSV)</button></div>
<button class="btn pri w mt2" data-a="exportPDF">${ic('dl', 16)} Baixar este relatório em PDF</button>`;
  };
  A.rep = v => { ui.rep = v; PV.render(); };
  A.copyRep = () => PV.copy(PV._repText || '');
  PV.download = async (filename, text, mime) => {
    if (!St.inClaude) {
      try { const u = URL.createObjectURL(text instanceof Blob ? text : new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' })); const a = document.createElement('a'); a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); PV.toast('Arquivo baixado: ' + filename); } catch (e) { if (text instanceof Blob) PV.toast('Não foi possível salvar o arquivo aqui', 'bad'); else PV.showText(text); }
      return;
    }
    try {
      const dl = await window.claude.use('downloads');
      if (!dl) throw new Error('indisponível');
      try { await dl.save({ filename, data: text }); } catch (e) { await dl.save({ filename, data: new Blob([text], { type: mime || 'text/plain' }) }); }
      PV.toast('Arquivo pronto: ' + filename);
    } catch (e) { if (text instanceof Blob) PV.toast('Não foi possível salvar o arquivo aqui', 'bad'); else PV.showText(text); }
  };
  A.exportJSON = () => PV.download('pvfit-backup-' + today() + '.json', JSON.stringify(St.exportAll(), null, 1), 'application/json');
  A.exportCSV = kind => {
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    let rows = [];
    if (kind === 'pesos') rows = [['data', 'peso_kg']].concat(PV.weights().map(w => [w.d, w.kg]));
    if (kind === 'treinos') rows = [['data', 'treino', 'exercicio', 'tipo', 'carga_kg', 'reps', 'rir']].concat(St.sessions().flatMap(s => (s.ex || []).flatMap(e => e.sets.map(x => [s.date, s.name, D.EX[e.id] ? D.EX[e.id].n : e.id, D.SET_TYPES[x.t] || x.t, x.kg, x.reps, x.rir]))));
    if (kind === 'alimentacao') { const all = St.allDays(); rows = [['data', 'hora', 'refeicao', 'alimento', 'quantidade', 'kcal', 'proteina', 'carbo', 'gordura']].concat(Object.keys(all).sort().flatMap(d => (all[d].log || []).map(it => { const m = PV.itemMac(it); return [d, it.t, it.meal, PV.foodName(it), it.g || '', Math.round(m.kcal), S.r1(m.p), S.r1(m.c), S.r1(m.f)]; }))); }
    if (kind === 'cardio') rows = [['data', 'hora', 'atividade', 'min', 'km', 'inclinacao', 'fc', 'intensidade', 'kcal', 'origem_kcal', 'kcal_estimada_app']].concat(St.cardio().map(c => [c.d, c.t || '', (D.CARDIO[c.type] || { n: c.type }).n, c.min, c.km, c.incl || '', c.hr, c.int, c.kcal, S.CARDIO_METHOD[c.kcalSrc] || 'estimado (MET)', c.kcalEst || c.kcal]));
    PV.download('pvfit-' + kind + '-' + today() + '.csv', rows.map(r => r.map(q).join(';')).join('\n'), 'text/csv');
  };

  /* ---------- CONQUISTAS ---------- */
  P.conq = () => {
    const st = PV.gameStats(), g = S.gamify(st);
    return PV.head('Conquistas', 'Níveis, XP e sequências') + `<div class="card glow"><div class="row gap"><div class="ava" style="width:64px;height:64px;font-size:24px">${g.lv.level}</div><div class="f1"><h2>Nível ${g.lv.level}</h2><p class="sm mut">${fmt(g.xp)} XP · faltam ${fmt(g.lv.next - g.xp)} para o nível ${g.lv.level + 1}</p>${PV.bar((g.xp - g.lv.cur) / (g.lv.next - g.lv.cur), 'var(--acc)', 8)}</div></div></div>
<div class="grid3 mt"><div class="tile"><div class="lbl">Sequência de registros</div><div class="num">${st.logStreak} d</div></div><div class="tile"><div class="lbl">Semanas completas</div><div class="num">${st.fullWeeks}</div></div><div class="tile"><div class="lbl">Recordes</div><div class="num">${st.prs}</div></div></div>
<div class="sec"><h2>Conquistas</h2><span class="mut sm">${g.ach.filter(a => a.got).length}/${g.ach.length}</span></div><div class="ach">${g.ach.map(a => `<div class="${a.got ? 'got' : ''}">${ic(a.got ? 'trophy' : 'target', 18, a.got ? 'acc' : 'mut')}<b class="mt2">${esc(a.n)}</b><span>${esc(a.d)}</span></div>`).join('')}</div>
<div class="card mt"><h3>Como ganhar XP</h3><ul class="dots sm mt2"><li>Treino concluído: 50 XP · Recorde pessoal: 20 XP</li><li>Check-in semanal: 30 XP · Cardio: 15 XP</li><li>Meta de água: 15 XP · Meta de proteína: 15 XP</li><li>Dia com registro alimentar: 5 XP · Sono registrado: 5 XP</li></ul><p class="note mt2">Dias de descanso planejados não quebram nenhuma sequência de treino. Não há XP por comer menos nem por treinar além do plano.</p></div>`;
  };

  /* ---------- ÍNDICE ---------- */
  P.indice = () => {
    const d = today(), pi = PV.perf(d);
    const pts = []; for (let i = 13; i >= 0; i--) { const x = S.addDays(d, -i); if (PV.dayHasLog(x)) pts.push({ x, y: PV.perf(x).score }); }
    return PV.head('Índice de performance', 'Metodologia transparente') + `<div class="card glow c">${PV.ring(pi.score / 100, 150, 13, 'var(--acc)', `<div><div class="num" style="font-size:40px;font-weight:700">${pi.score}</div><div class="xs mut">de 100</div></div>`)}</div>
<div class="card">${pi.parts.map(p => `<div class="mt2"><div class="row sb sm"><b>${esc(p.n)}</b><span><b>${fmt(p.v, 1)}</b><span class="mut"> / ${p.max}</span></span></div>${PV.bar(p.v / p.max, 'var(--acc)', 7)}<p class="xs mut mt2">${esc(p.note)}</p></div>`).join('')}</div>
<div class="card"><h3>Últimos 14 dias</h3>${PV.chart('perf', { h: 160, series: [{ pts, color: 'var(--acc)', area: true }], zero: true })}</div>
<div class="card"><h3>Como é calculado</h3><ul class="dots sm mt2"><li><b>Alimentação (30):</b> 15 pontos se as calorias ficarem a ±10% da meta (caindo até 0 em ±40%) + até 15 pela proteína atingida.</li><li><b>Hidratação (20):</b> proporcional à meta de água do dia.</li><li><b>Treino (25):</b> 25 com o treino planejado concluído (12,5 em andamento). Dia de descanso planejado vale 25.</li><li><b>Sono (15):</b> 9 pela duração (7 h+ = máximo) + 6 pela qualidade percebida.</li><li><b>Consistência (10):</b> dias com algum registro nos últimos 7.</li></ul></div>`;
  };

  /* ---------- CENTRAL / AJUSTES ---------- */
  P.mais = () => {
    const s = core().settings, st = St.status;
    const stTxt = { nuvem: 'Sincronizado na nuvem (privado)' + (St.email ? ' · ' + St.email : ''), sincronizando: 'Sincronizando…', offline: 'Offline — salvando no aparelho', 'somente-local': 'Somente neste navegador', aparelho: 'Salvo somente neste aparelho', local: 'Carregando…' }[st] || st;
    return PV.head('Central', 'Módulos e ajustes') + `
<div class="mods">${[['user', 'Perfil e objetivos', 'perfil'], ['flask', 'Central Saúde', 'saude'], ['drop', 'Hidratação', 'agua'], ['moon', 'Sono', 'sono'], ['activity', 'Cardio', 'cardio'], ['pill', 'Suplementos', 'supl'], ['clip', 'Check-in', 'checkin'], [PV.focusIcon(), PV.focusTile(), 'shape'], ['file', 'Relatórios', 'relat'], ['trophy', 'Conquistas', 'conq'], ['cart', 'Compras', 'compras'], ['zap', 'Índice', 'indice'], ['trend', 'Análise', 'analise'], ['shield', 'Integrações', 'integr']].map(m => `<button class="mod" data-a="go" data-v="${m[2]}">${ic(m[0], 22)}${m[1]}</button>`).join('')}</div>
<div class="card mt"><h3>Aparência</h3><div class="seg mt2">${[['dark', 'Escuro'], ['light', 'Claro'], ['auto', 'Automático']].map(([k, l]) => `<button class="${s.theme === k ? 'on' : ''}" data-a="theme" data-v="${k}">${l}</button>`).join('')}</div>
<div class="tog mt"><span class="sm b">Som no fim do descanso</span><button class="sw ${s.sound !== false ? 'on' : ''}" data-a="setTog" data-v="sound" aria-label="Som"></button></div>
<div class="tog"><div><span class="sm b">AI Coach com IA</span><p class="xs mut">${PV.sample ? 'Disponível' : 'Indisponível nesta sessão (usa o motor local)'}</p></div><button class="sw ${s.aiOn !== false ? 'on' : ''}" data-a="setTog" data-v="aiOn" aria-label="IA"></button></div></div>
<div class="card"><h3>Dados e backup</h3><p class="sm mut mt2">${ic('shield', 14)} ${esc(stTxt)}</p><div class="grid2 mt"><button class="btn sm" data-a="exportJSON">${ic('dl', 16)} Exportar tudo</button><label class="btn sm" style="cursor:pointer">${ic('ul', 16)} Restaurar<input type="file" accept="application/json,.json" data-c="importJSON" style="display:none"></label></div>${St.backend === 'supabase' ? `<button class="btn sm w mt2" data-a="signOut">${ic('user', 16)} Sair da conta</button>` : St.hasSupabase && St.backend === 'local' ? `<button class="btn sm w mt2" data-a="useAccount">${ic('user', 16)} Entrar com uma conta (sincronizar)</button>` : ''}
<div class="card mt2" style="margin:10px 0 0"><div class="ch">${ic('refresh')}<h4>Recomeçar com nova meta</h4></div><p class="xs mut">Zera a tela (treinos, peso, dieta, água, sono, cardio e check-ins) e começa um ciclo novo. O ciclo atual fica guardado e pode ser consultado a qualquer momento.</p><div class="row gap2 mt2"><button class="btn pri sm f1" data-a="newCycle">${ic('refresh', 15)} Novo ciclo</button><button class="btn sm f1" data-a="go" data-v="ciclos">${ic('list', 15)} Ciclos anteriores${(core().cycles || []).length ? ' (' + core().cycles.length + ')' : ''}</button></div></div>
<button class="btn danger sm w mt2" data-a="wipe">${ic('trash', 16)} Apagar todos os dados e recomeçar do zero</button>${St.backend === 'supabase' ? `<button class="btn danger sm w mt2" data-a="deleteAccount">${ic('user', 16)} Excluir minha conta (libera o e-mail)</button>` : ''}
<p class="note mt2">${St.backend === 'local' ? 'Seus dados ficam apenas neste aparelho e não são enviados a ninguém. Exporte backups com frequência.' : 'Cada usuário só acessa os próprios dados (área privada protegida por regras de acesso). Fotos ficam só no aparelho.'}${St.inClaude ? ' O AI Coach só envia dados ao Claude quando você pergunta, com seu consentimento na primeira vez.' : ''} Você pode exportar ou excluir todos os seus dados a qualquer momento (LGPD).</p></div>
<div class="card"><h3>Sobre</h3><p class="sm mut mt2">PV FIT AI · Sua evolução. Sua estratégia. Sua melhor versão.</p><ul class="dots xs mut mt2"><li>TMB: Mifflin-St Jeor; Katch-McArdle com % de gordura.</li><li>Alimentos: Tabela TACO 4ª ed. (NEPA/UNICAMP) e rótulos informados.</li><li>Cardio: METs do Compendium of Physical Activities.</li><li>% de gordura por medidas: fórmula da Marinha dos EUA.</li><li>1RM estimado: fórmula de Epley.</li></ul><p class="note mt2">Estimativas para apoio. Não substitui avaliação médica, nutricional ou de educador físico.</p></div>`;
  };
  A.theme = v => { St.mut('core', c => { c.settings.theme = v; }); PV.applyTheme(); PV.render(); };
  A.setTog = k => { St.mut('core', c => { c.settings[k] = c.settings[k] === false; }); PV.render(); };
  C.importJSON = (v, el) => {
    const f = el.files && el.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { const data = JSON.parse(r.result); PV.confirm('Restaurar backup?', 'Os dados atuais serão substituídos pelos do arquivo.', 'Restaurar', () => { try { St.importAll(data); PV.syncCustom(); PV.applyTheme(); PV.toast('Backup restaurado'); ui.page = null; PV.render(); } catch (e) { PV.toast(e.message, 'bad'); } }, true); } catch (e) { PV.toast('Arquivo inválido', 'bad'); } };
    r.readAsText(f);
  };
  /* ---------- Ciclos (recomeçar sem perder nada) ---------- */
  PV.cycleRange = () => {
    const c = St.docs.core; if (!c) return { from: null, to: null };
    if (ui.cycleView) { const cy = (c.cycles || []).find(x => x.id === ui.cycleView); if (cy) return { from: cy.from, to: cy.to }; }
    return { from: c.cycleStart || null, to: null };
  };
  PV.cycleSummary = () => {
    const ss = St.sessions(), w = PV.weights(), ms = St.bodyList('meas').filter(m => m.waist), all = St.allDays();
    const dates = [].concat(ss.map(x => x.date), w.map(x => x.d), Object.keys(all), St.cardio().map(x => x.d)).filter(Boolean).sort();
    return { from: core().cycleStart || dates[0] || today(), sessions: ss.length, volume: Math.round(ss.reduce((a, x) => a + S.sessionVolume(x), 0)), prs: ss.reduce((a, x) => a + (x.prs || []).length, 0), w0: w.length ? w[0].kg : null, w1: w.length ? w[w.length - 1].kg : null, waist0: ms.length ? ms[0].waist : null, waist1: ms.length ? ms[ms.length - 1].waist : null, cardio: St.cardio().length, daysLogged: Object.keys(all).filter(k => (all[k].log || []).length).length };
  };
  A.newCycle = () => {
    const sm = PV.cycleSummary(), gi = PV.goalInfo();
    PV.form = { cyName: D.GOALS[gi.goal].n + ' · ' + PV.dShort(sm.from) + ' a ' + PV.dShort(today()), cyLoads: true, cyOnb: true };
    PV.sheet('Começar um novo ciclo', `<p class="sm">O ciclo atual (desde ${esc(PV.dShort(sm.from))}) fica <b>guardado</b>: ${sm.sessions} treinos, ${sm.daysLogged} dias de dieta${sm.w0 ? `, peso ${fmt(sm.w0, 1)} → ${fmt(sm.w1, 1)} kg` : ''}. Você pode abrir e comparar quando quiser.</p>
<p class="sm mt2">A partir de hoje o app começa limpo: treinos, peso, medidas, dieta, água, sono, cardio, check-ins, índice e conquistas do novo ciclo. Exames da Central Saúde, suplementos, exercícios e alimentos cadastrados continuam.</p>
<div class="mt">${PV.fi('cyName', 'Nome do ciclo que vai ser guardado', PV.form.cyName)}</div>
<div class="tog mt"><div><b class="sm">Usar minhas últimas cargas como ponto de partida</b><p class="xs mut">Recomendado: a força não volta a zero. O app prescreve a partir delas.</p></div><button class="sw on" data-a="cyTog" data-v="cyLoads" aria-label="Manter cargas"></button></div>
<div class="tog"><div><b class="sm">Refazer o questionário (nova meta, peso e medidas)</b><p class="xs mut">Seus dados atuais vêm preenchidos para você só ajustar.</p></div><button class="sw on" data-a="cyTog" data-v="cyOnb" aria-label="Refazer questionário"></button></div>
<button class="btn pri w mt" data-a="newCycleGo">${ic('refresh', 16)} Guardar ciclo atual e começar do zero</button><p class="xs mut mt2">Nada é apagado. Para apagar tudo de verdade, use "Excluir conta e todos os dados".</p>`, { tall: true });
  };
  A.cyTog = (k, el) => { PV.form[k] = !PV.form[k]; if (el) el.classList.toggle('on', PV.form[k]); };
  A.newCycleGo = () => {
    const f = PV.form, sm = PV.cycleSummary(), t = today();
    if (core().active) { PV.toast('Finalize ou descarte o treino em andamento antes', 'bad'); return; }
    const base = {};
    if (f.cyLoads) {
      Object.assign(base, core().baseLoads || {});
      const ss = St.sessions();
      ss.forEach(x => (x.ex || []).forEach(e => { const ws = S.working(e.sets); if (!ws.length) return; const top = Math.max(...ws.map(z => +z.kg || 0)); const ts = ws.filter(z => (+z.kg || 0) === top); base[e.id] = { kg: top, reps: Math.min(...ts.map(z => +z.reps)), rir: 2 }; }));
    }
    const rec = Object.assign({ id: PV.uid(), n: String(f.cyName || 'Ciclo anterior').slice(0, 60), to: S.addDays(t, -1), goal: PV.goalInfo().goal, closed: Date.now() }, sm);
    St.mut('core', c => {
      c.cycles = (c.cycles || []).concat(rec);
      c.cycleStart = t;
      if (f.cyLoads) c.baseLoads = base;
      c.deload = null; c.appliedAdj = []; c.profile.kcalAdj = 0;
      if (f.cyOnb) c.onboarded = false;
    });
    ui.cycleView = null; ui.vday = null; ui.page = null; ui.stack = []; ui.tab = 'home';
    PV.closeSheet(); PV.toast('Novo ciclo iniciado. O anterior foi guardado.'); PV.render();
  };
  P.ciclos = () => {
    const cs = (core().cycles || []).slice().reverse(), cur = core().cycleStart;
    return PV.head('Ciclos', 'Seus períodos anteriores ficam guardados') + `${cur ? `<div class="card glow"><p class="xs mut b">CICLO ATUAL</p><h3 class="mt2">Desde ${esc(PV.dLong(cur))}</h3>${ui.cycleView ? `<button class="btn pri sm mt2" data-a="cycleView" data-v="">Voltar ao ciclo atual</button>` : '<p class="xs mut mt2">Você está vendo este ciclo.</p>'}</div>` : ''}
${cs.length ? cs.map(c => { const dw = c.w0 != null && c.w1 != null ? c.w1 - c.w0 : null; const dws = c.waist0 != null && c.waist1 != null ? c.waist1 - c.waist0 : null; return `<div class="card ${ui.cycleView === c.id ? 'glow' : ''}"><div class="row sb"><div><b>${esc(c.n)}</b><p class="xs mut">${esc(PV.dShort(c.from))} a ${esc(PV.dShort(c.to))} · ${esc((D.GOALS[c.goal] || {}).n || '')}</p></div></div>
<div class="grid3 mt2"><div class="tile"><div class="lbl">Treinos</div><div class="b">${c.sessions}</div></div><div class="tile"><div class="lbl">Peso</div><div class="b">${dw != null ? (dw > 0 ? '+' : '') + fmt(dw, 1) + ' kg' : '–'}</div></div><div class="tile"><div class="lbl">Cintura</div><div class="b">${dws != null ? (dws > 0 ? '+' : '') + fmt(dws, 1) + ' cm' : '–'}</div></div></div>
<p class="xs mut mt2">${c.prs} recordes · ${fmt(c.volume)} kg de volume · ${c.daysLogged} dias de dieta registrados · ${c.cardio} cardios</p>
<button class="btn sm mt2" data-a="cycleView" data-v="${esc(c.id)}">${ic('trend', 15)} ${ui.cycleView === c.id ? 'Vendo este ciclo' : 'Ver este ciclo no app'}</button></div>`; }).join('') : '<div class="card empty">Nenhum ciclo anterior. Use "Novo ciclo" na Central quando quiser recomeçar com uma nova meta.</div>'}
<button class="btn w mt" data-a="newCycle">${ic('refresh', 16)} Começar novo ciclo</button>`;
  };
  A.cycleView = id => { ui.cycleView = id || null; PV.toast(id ? 'Mostrando o ciclo guardado (somente consulta)' : 'De volta ao ciclo atual'); ui.page = null; ui.stack = []; ui.tab = 'home'; PV.render(); };
  const sb1 = PV.syncBanner; PV.syncBanner = () => sb1() + (ui.cycleView ? `<div class="banner mb" style="border-color:var(--warn)">${ic('list')}<div class="f1 sm">Consultando o ciclo <b>${esc(((core().cycles || []).find(c => c.id === ui.cycleView) || {}).n || '')}</b>. <a class="link" data-a="cycleView" data-v="">Voltar ao ciclo atual</a></div></div>` : '');
  A.deleteAccount = () => PV.confirm('Excluir sua conta?', 'Sua conta de login e TODOS os seus dados (treinos, dieta, medidas, exames, fotos) serão apagados para sempre. O e-mail fica livre para um novo cadastro. Exporte um backup antes se quiser guardar algo.', 'Excluir conta', async () => {
    try { await St.deleteAccount(); PV.form = {}; ui.page = null; ui.ob = 0; PV.render(); PV.toast('Conta excluída. Você pode criar uma nova com o mesmo e-mail.'); }
    catch (e) { PV.form = {}; ui.page = null; PV.render(); PV.toast(e.message || 'Não foi possível excluir a conta', 'bad'); }
  }, true);
  A.wipe = () => PV.confirm('Apagar tudo e recomeçar?', 'Todos os seus registros, treinos, medidas, exames e fotos serão apagados e o app volta para a configuração inicial. Sua conta de login continua. Exporte um backup antes se quiser.', 'Apagar e recomeçar', async () => { await St.wipe(); St.doc('core'); ui.page = null; ui.ob = 0; PV.form = {}; PV.render(); PV.toast('Dados excluídos'); }, true);
  P.checkinPage = () => P.checkin(false);
  P.shapePage = () => P.shape(false);

  /* ---------- Login (site próprio com Supabase) ---------- */
  P.login = () => {
    if (St.status === 'conectando') return '<div class="empty" style="padding-top:40vh">Conectando…</div>';
    return `<div class="c" style="padding:8vh 0 18px"><div class="ava" style="width:84px;height:84px;margin:0 auto;font-size:28px">PV</div><h1 class="mt" style="font-size:32px">PV FIT AI</h1><p class="mut mt2">Sua evolução. Sua estratégia. Sua melhor versão.</p></div>
<div class="card"><h3>Entrar ou criar conta</h3><div class="mt">${PV.fi('lemail', 'E-mail', PV.form.lemail || '', 'email', 'autocomplete="email" inputmode="email"')}</div><div class="mt">${PV.fi('lpass', 'Senha (mín. 6 caracteres)', '', 'password', 'autocomplete="current-password"')}</div>
<div class="row gap mt"><button class="btn f1" data-a="signIn" data-v="1">Criar conta</button><button class="btn pri f1" data-a="signIn" data-v="0">Entrar</button></div>
<p class="note mt2">Cada pessoa só acessa os próprios dados. Seus registros sincronizam entre celular e computador.</p></div>
<button class="btn ghost w mt" data-a="localOnly">Usar sem conta (dados só neste aparelho)</button>`;
  };
  A.signIn = async create => {
    const email = String(PV.form.lemail || '').trim(), pass = String(PV.form.lpass || '');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { PV.toast('E-mail inválido', 'bad'); return; }
    if (pass.length < 6) { PV.toast('A senha precisa ter ao menos 6 caracteres', 'bad'); return; }
    try {
      const r = await St.signIn(email, pass, create === '1');
      if (r === 'confirm') { PV.toast('Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre.'); return; }
      PV.form = {}; PV.applyTheme(); PV.render();
    } catch (e) {
      const m = String(e && e.message || '');
      PV.toast(/Invalid login/i.test(m) ? 'E-mail ou senha incorretos' : /already registered/i.test(m) ? 'Este e-mail já tem conta: use Entrar' : /confirm/i.test(m) ? 'Confirme seu e-mail antes de entrar' : 'Não foi possível entrar: ' + m, 'bad');
    }
  };
  A.localOnly = () => { St.useLocalOnly(); PV.render(); };
  A.useAccount = () => St.useAccount();
  A.signOut = () => PV.confirm('Sair da conta?', 'Seus dados continuam salvos na nuvem.', 'Sair', async () => { await St.signOut(); ui.page = null; PV.render(); });

  /* ---------- Foto da refeição (IA) ---------- */
  A.photoMeal = () => {
    if (!PV.sample) { PV.sheet('Análise por foto', '<p class="sm mut">A análise por foto usa IA e não está ativa neste site. Registre pelo diário, pelo rótulo ou como refeição fora de casa.</p>'); return; }
    PV.sheet('Analisar foto da refeição', `<p class="sm mut">A IA estima os alimentos e as porções. <b>Os valores são estimativas</b>: confira e ajuste antes de salvar.</p><label class="btn pri w mt" style="cursor:pointer">${ic('camera', 18)} Escolher foto<input type="file" accept="image/*" data-c="photoMealFile" style="display:none"></label><div id="pmRes" class="mt"></div>`, { tall: true });
  };
  C.photoMealFile = async (v, el) => {
    const f = el.files && el.files[0]; if (!f) return;
    const box = PV.$('#pmRes'); box.innerHTML = '<div class="empty">Analisando a imagem…</div>';
    try {
      const lim = PV.sample.limits ? await PV.sample.limits() : { images: true };
      if (!lim || !lim.images) throw { message: 'Imagens não são aceitas nesta sessão.' };
      const blob = await PV.resizeImage(f, 1000);
      const F = PV.F(), names = D.FOODS.map(x => x.id + ': ' + x.n).join('; ');
      const r = await PV.sample(`Identifique os alimentos desta refeição brasileira e estime a quantidade de cada um em gramas. Use, quando possível, um destes ids da tabela TACO do app: ${names}. Responda SOMENTE com JSON no formato {"itens":[{"id":"arroz","nome":"Arroz branco cozido","g":150}],"obs":"texto curto"}. Use id null quando o alimento não estiver na lista e informe kcal, p, c, f estimados para a porção nesses casos. Não invente se não conseguir ver: diga em obs.`, { images: [blob], modelTier: 'default' });
      const m = r.text.match(/\{[\s\S]*\}/); const j = m ? JSON.parse(m[0]) : null;
      if (!j || !Array.isArray(j.itens) || !j.itens.length) throw { message: 'Não consegui identificar alimentos na foto.' };
      PV._pm = j.itens.slice(0, 12).map(x => ({ id: x.id && F[x.id] ? x.id : null, nome: String(x.nome || x.id || 'Alimento').slice(0, 60), g: Math.max(0, Math.min(1500, +x.g || 0)), kcal: +x.kcal || 0, p: +x.p || 0, c: +x.c || 0, f: +x.f || 0 }));
      box.innerHTML = `${PV._pm.map((x, i) => `<div class="li"><div class="f1"><div class="t sm">${esc(x.id ? F[x.id].n : x.nome)}</div><div class="s">${x.id ? 'TACO' : 'estimativa da IA: ' + fmt(x.kcal) + ' kcal'}</div></div><input class="in" style="width:90px;margin:0" type="number" inputmode="decimal" value="${x.g}" data-c="pmG" data-k="${i}" aria-label="Gramas"></div>`).join('')}${j.obs ? `<p class="xs mut mt2">${esc(String(j.obs).slice(0, 300))}</p>` : ''}<button class="btn pri w mt" data-a="pmSave">Confirmar e registrar</button>`;
    } catch (e) { box.innerHTML = `<div class="empty">${esc(e.message || 'Falha na análise')}. Registre manualmente.</div>`; }
  };
  C.pmG = (v, el) => { PV._pm[+el.dataset.k].g = +v; };
  A.pmSave = () => {
    const F = PV.F(), meal = PV.nearestMeal();
    St.mutDay(PV.vday(), d => { d.log = d.log || []; PV._pm.filter(x => x.g > 0).forEach(x => { if (x.id) d.log.push({ id: PV.uid(), meal, f: x.id, g: x.g, t: PV.now(), est: 1 }); else d.log.push({ id: PV.uid(), meal, name: x.nome, m: { kcal: x.kcal, p: x.p, c: x.c, f: x.f, fib: 0 }, t: PV.now(), est: 1 }); }); });
    PV.closeSheet(); PV.toast('Refeição registrada (estimativa)'); PV.render();
  };

  /* ---------- AI Coach no site próprio: função servidora /api/coach (chave da API fica no servidor) ---------- */
  const blobToB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(b); });
  PV.initRemoteAI = async () => {
    const url = (window.PV_CONFIG || {}).aiEndpoint;
    if (!url || location.protocol === 'file:' || (PV.sample && PV.sample.provider === 'gemini')) return;
    try {
      let tk = ''; try { if (St.sb) { const ss = await St.sb.auth.getSession(); tk = ss && ss.data && ss.data.session ? ss.data.session.access_token : ''; } } catch (e) { /* sem sessão */ }
      const r = await fetch(url, { method: 'GET', headers: tk ? { Authorization: 'Bearer ' + tk } : {} });
      const j = r.ok ? await r.json() : null;
      if (!j || !j.ai) return;
      const f = async (input, opts) => {
        opts = opts || {};
        const msgs = typeof input === 'string' ? [{ role: 'user', content: input }] : input.map(m => ({ role: m.role, content: m.content }));
        if ((opts.images && opts.images.length) || (opts.docs && opts.docs.length)) {
          const last = msgs[msgs.length - 1], parts = [];
          for (const b of opts.images || []) parts.push({ type: 'image', source: { type: 'base64', media_type: b.type || 'image/jpeg', data: await blobToB64(b) } });
          for (const b of opts.docs || []) parts.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: await blobToB64(b) } });
          parts.push({ type: 'text', text: typeof last.content === 'string' ? last.content : '' });
          last.content = parts;
        }
        let token = '';
        try { if (St.sb) { const s = await St.sb.auth.getSession(); token = s && s.data && s.data.session ? s.data.session.access_token : ''; } } catch (e) { /* sem sessão */ }
        if (!token) throw { code: 'not_granted', message: 'Entre na sua conta para usar a IA' };
        const rr = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ messages: msgs, maxTokens: opts.maxTokens || 0 }) });
        const jj = await rr.json().catch(() => ({}));
        if (!rr.ok) throw { code: jj.code || 'unavailable', message: jj.error || 'Falha na IA' };
        if (opts.onText) opts.onText({ text: jj.text, delta: jj.text });
        return { text: jj.text || '', truncated: false };
      };
      f.limits = async () => ({ images: !!j.images });
      PV.sample = f;
      if (!ui.page && ui.tab === 'coach') PV.render();
    } catch (e) { /* sem IA: o Coach usa o motor local */ }
  };

  /* ---------- Inicialização ---------- */
  PV.boot = async () => {
    St.onChange = kind => { PV.syncCustom(); const a = document.activeElement; const typing = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName); if (kind === 'data') PV.applyTheme(); if (!typing && !PV.$('.sheet-wrap')) PV.render(); };
    await St.init();
    PV.applyTheme(); PV.render();
    try { const g = new URLSearchParams(location.search).get('go'); if (g && P[g]) { PV.go(g); history.replaceState(null, '', location.pathname); } } catch (e) { /* segue */ }
    if (St.inClaude) { try { const s = await window.claude.use('sample'); if (s) { PV.sample = (inp, o) => { const q = Object.assign({}, o || {}); delete q.maxTokens; return s(inp, q); }; PV.sample.limits = s.limits ? (...a) => s.limits(...a) : undefined; if (!ui.page && ui.tab === 'coach') PV.render(); } } catch (e) { PV.sample = null; } }
    else PV.initRemoteAI();
    if (!St.inClaude && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    new MutationObserver(() => { if (core().settings.theme === 'auto') PV.applyTheme(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  };
  PV.syncCustom(); PV.applyTheme(); PV.render();
  PV.boot();
}
/* Celular com a página antiga em cache (sem a linha do extra.js): carrega o módulo de integrações mesmo assim */
if (!document.querySelector('script[src*="extra.v13"]')) { const s = document.createElement('script'); s.src = 'js/extra.v13.js'; s.onload = () => { try { window.PV.render(); } catch (e) { /* segue */ } }; document.head.appendChild(s); }
