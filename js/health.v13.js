/* PV FIT AI — Central Saúde (exames com semáforo, evolução, recomendações e ajustes da dieta)
   e lembretes de água com som e notificação. */
{
  const D = PVD, S = PVE, PV = window.PV, St = PV.store;
  const { esc, fmt, ic } = PV;
  const { P, A, C, ui } = PV;
  const today = PV.today, core = PV.core;
  const num = v => { const n = +v; return !isNaN(n) && Math.abs(n) >= 10000 ? n.toLocaleString('pt-BR') : String(v).replace('.', ','); };
  const COL = { ok: 'var(--acc)', att: 'var(--warn)', bad: 'var(--bad)' };
  const WORD = { ok: 'Manter', att: 'Atenção', bad: 'Melhorar' };
  const TREND = { better: ['▲', 'melhorou', ''], worse: ['▼', 'piorou', 'bad'], stable: ['=', 'estável', 'n'] };
  PV.labDot = (st, size) => `<i class="ldot" style="background:${COL[st]};width:${size || 12}px;height:${size || 12}px" aria-label="${WORD[st]}"></i>`;
  const bodyMut = fn => St.mut('body', b => { b.exams = b.exams || []; fn(b); });

  /* ---------- Página (modelo "relatório": grupos, tabela, para que serve, como melhorar) ---------- */
  const val = i => (i.lab.kind === 'qual' ? (i.lab.opts[i.v] || {}).l || i.v : num(i.v) + (i.lab.unit ? ' ' + i.lab.unit : ''));
  PV.healthDigest = hh => {
    const h = hh || PV.health(), sx = PV.sexCode();
    const groups = Object.keys(D.LAB_GROUPS).filter(g => h.items.some(i => i.lab.grp === g));
    const byG = g => h.items.filter(i => i.lab.grp === g).sort((a, b) => D.LABS.indexOf(a.lab) - D.LABS.indexOf(b.lab));
    const keep = groups.filter(g => byG(g).every(i => i.ev.s === 'ok' && !i.ev.improve));
    const habit = h.items.filter(i => (i.ev.s !== 'ok' || i.ev.improve) && i.lab.habit);
    const doctor = h.items.filter(i => i.ev.s !== 'ok' && !i.lab.habit);
    return { h, sx, groups, byG, keep, habit, doctor };
  };
  const groupLine = list => {
    const bad = list.filter(i => i.ev.s === 'bad').length, att = list.filter(i => i.ev.s === 'att').length, imp = list.filter(i => i.ev.s === 'ok' && i.ev.improve).length;
    if (!bad && !att) return imp ? 'Tudo dentro do normal, com espaço para melhorar.' : 'Tudo bom. É só manter.';
    return [bad ? bad + ' fora do normal' : '', att ? att + ' em atenção' : ''].filter(Boolean).join(' e ') + '; o resto está bom.';
  };
  /* Filtros: as bolinhas (Bom / Atenção / Fora do normal) mostram só aqueles exames; "Geral" mostra tudo.
     No histórico, cada exame abre o relatório só dele; o geral usa o resultado mais recente de cada marcador. */
  A.labFilter = st => { ui.labF = ui.labF === st ? 'all' : st; PV.render(); const el = PV.$('#labList'); if (el && st !== 'all') el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  A.labExamView = id => { ui.labExam = id || null; ui.labF = 'all'; PV.render(); window.scrollTo(0, 0); };
  P.saude = () => {
    const ex = PV.exams().slice().sort((a, b) => (a.d < b.d ? 1 : -1));
    const one = ui.labExam ? ex.find(e => e.id === ui.labExam) : null; if (ui.labExam && !one) ui.labExam = null;
    const g = PV.healthDigest(one ? S.labSummary([one], PV.sexCode()) : null), h = g.h;
    const F = ui.labF && ui.labF !== 'all' ? ui.labF : null, FN = { ok: 'Bom', att: 'Atenção', bad: 'Fora do normal' };
    const evo = one ? [] : S.labEvolution(PV.exams(), g.sx), evoMap = {}; evo.forEach(e => { evoMap[e.id] = e; });
    const hd = PV.healthDiet(), allFx = S.healthDiet(h.fx);
    const hasVitD = (core().supps || []).some(x => x.key === 'vitd' || /vitamina\s*d/i.test(x.n));
    const usesCreat = (core().supps || []).some(x => /creatina/i.test(x.n));
    const muscleFlags = h.items.filter(i => ['creat', 'tfg', 'tgo', 'ck', 'ferritina'].includes(i.id) && i.ev.s !== 'ok');
    const legend = `<div class="card"><h3>Como ler</h3><table class="tbl lab-tbl mt2"><tbody>${['ok', 'att', 'bad'].map(st => `<tr><td style="width:28px">${PV.labDot(st, 14)}</td><td class="sm"><b>${st === 'ok' ? 'Bom' : st === 'att' ? 'Atenção' : 'Fora do normal'}.</b> ${st === 'ok' ? 'Dentro do normal, é só manter.' : st === 'att' ? 'Está no limite, pode melhorar, ou está um pouco fora com explicação provável.' : 'Não quer dizer que é grave, mas precisa de avaliação médica.'}</td></tr>`).join('')}</tbody></table></div>`;
    const top = ex.length ? `${one ? `<div class="banner mb">${ic('file')}<div class="f1 sm">Relatório só do exame de <b>${esc(PV.dLong(one.d))}</b>${one.lab ? ' · ' + esc(one.lab) : ''}.</div><button class="btn sm" data-a="labExamView" data-v="">Ver geral</button></div>` : ''}<div class="card glow"><p class="xs mut b">${one ? 'EXAME DE ' + esc(PV.dShort(one.d).toUpperCase()) : 'GERAL · RESULTADO MAIS RECENTE DE CADA EXAME · ' + esc(PV.dShort(ex[0].d).toUpperCase())}</p>
<div class="grid3 mt">${['ok', 'att', 'bad'].map(st => `<button class="tile c labtile ${F === st ? 'on' : ''}" data-a="labFilter" data-v="${st}" style="--lc:${COL[st]}" aria-pressed="${F === st}"><div class="row gap2" style="justify-content:center">${PV.labDot(st, 14)}<span class="num" style="font-size:22px;font-weight:700">${h.count[st]}</span></div><div class="xs mut mt2">${FN[st]}</div></button>`).join('')}</div>
<div class="seg mt">${[['all', 'Geral'], ['ok', 'Bom'], ['att', 'Atenção'], ['bad', 'Fora']].map(([k, l]) => `<button class="${(F || 'all') === k ? 'on' : ''}" data-a="labFilter" data-v="${k}">${l}${k === 'all' ? ' (' + h.items.length + ')' : ''}</button>`).join('')}</div>
${!h.items.length && one && (one.files || []).length ? `<div class="banner mt" style="border-color:var(--warn)">${ic('info')}<div class="f1 sm">Este exame tem o laudo anexado, mas nenhum resultado foi lido ainda.</div><button class="btn sm pri" data-a="examReadFile" data-v="${esc(one.id)}|${esc(one.files[0].id)}">${ic('spark', 14)} Ler agora</button></div>` : ''}
<p class="sm mt">${h.count.bad + h.count.att === 0 ? 'Todos os resultados registrados estão bons.' : `No geral: ${h.count.ok} resultados bons, ${h.count.att} em atenção e ${h.count.bad} fora do normal.${h.count.bad ? ' Os vermelhos devem ser mostrados ao médico.' : ''}`}</p>
${evo.length ? `<p class="sm mt2">Desde o exame anterior: <b class="up">${evo.filter(e => e.dir === 'better').length} melhoraram</b> · <b class="dn">${evo.filter(e => e.dir === 'worse').length} pioraram</b> · ${evo.filter(e => e.dir === 'stable').length} estáveis</p>` : ''}
${muscleFlags.length ? `<div class="techbox mt">${ic('info', 16)}<div class="xs"><b>Três perguntas mudam a leitura de ${muscleFlags.map(i => esc(i.lab.n.split(' (')[0])).join(', ')}:</b> você treinou pesado nos 2 a 3 dias antes da coleta? Toma creatina, whey ou outro suplemento?${usesCreat ? ' (Você registrou creatina nos suplementos.)' : ''} Bebeu álcool na semana anterior? Conte isso ao médico.</div></div>` : ''}</div>`
      : `<div class="card glow"><h3>Seus exames explicados</h3><p class="sm mt2">Registre os resultados (ou leia o laudo por foto) e o app monta um relatório por grupo: cada exame com bolinha colorida, seu valor, o normal, <b>para que serve</b> e <b>como melhorar</b> na alimentação e nos hábitos. Ele também ajusta a dieta e compara com os próximos exames.</p></div>`;
    const sections = g.groups.map(grp => {
      const full = g.byG(grp), list = F ? full.filter(i => i.ev.s === F) : full, fix = list.filter(i => i.ev.s !== 'ok' || i.ev.improve);
      if (!list.length) return '';
      return `<div class="sec"><h2>${esc(grp)}</h2></div><div class="card"><p class="sm"><b>${esc(F ? list.length + ' ' + FN[F].toLowerCase() + ' neste grupo.' : groupLine(list))}</b> <span class="mut">${esc(D.LAB_GROUPS[grp])}</span></p>
<div class="labhead mt2"><span>Exame · para que serve</span><span>Seu valor · normal</span></div>${list.map(i => { const t = evoMap[i.id]; return `<div class="labrow tap" data-a="labOpen" data-v="${i.id}" role="button">${PV.labDot(i.ev.s)}<div class="f1"><b class="sm">${esc(i.lab.n)}</b><div class="xs mut">${esc(i.lab.what)}</div>${t && t.dir !== 'stable' ? `<div class="xs ${t.dir === 'better' ? 'up' : 'dn'}">${TREND[t.dir][0]} ${TREND[t.dir][1]} (antes ${num(t.prev.v)})</div>` : ''}</div><div class="r"><b class="sm">${esc(i.lab.kind === 'qual' ? val(i) : num(i.v))}</b>${i.lab.kind === 'qual' || !i.lab.unit ? '' : `<div class="xs mut">${esc(i.lab.unit)}</div>`}<div class="xs mut2">${esc(S.labNorm(i.id, g.sx, i.ref))}</div></div></div>`; }).join('')}
${fix.length ? `<div class="howbox mt">${fix.map(i => `<p class="sm"><b>${esc(i.lab.n)}${i.lab.kind === 'qual' ? '' : ' (' + esc(val(i)) + ')'} — ${esc(i.ev.l)}.</b> ${esc(i.ev.why)}</p>${i.ev.food ? `<p class="sm mt2">${ic('food', 13)} <b>Na alimentação:</b> ${esc(i.ev.food)}</p>` : ''}<p class="sm mt2">${ic('check', 13)} <b>O que fazer:</b> ${esc(i.ev.how)}</p>${i.ev.supp === 'vitd' && !hasVitD ? `<button class="btn sm mt2" data-a="suppFromExam" data-v="vitd">${ic('pill', 15)} Cadastrar Vitamina D (dose do médico)</button>` : ''}`).join('<hr class="sep">')}</div>` : ''}
<p class="xs mut mt2">Toque em um exame para ver o exemplo prático, a evolução e a referência.</p></div>`;
    }).join('');
    const final = h.items.length ? `<div class="sec"><h2>O que manter, melhorar e levar ao médico</h2></div><div class="card">
${g.keep.length ? `<p class="sm">${PV.labDot('ok')} <b>Manter:</b> ${g.keep.map(x => esc(x.toLowerCase())).join(', ')}.</p>` : ''}
${g.habit.length ? `<p class="sm mt2">${PV.labDot('att')} <b>Melhorar com hábitos:</b></p><ul class="dots sm">${g.habit.map(i => `<li><b>${esc(i.lab.n.split(' (')[0])} (${esc(val(i))}):</b> ${esc((i.ev.food || i.ev.how).split('. ')[0].replace(/\.+$/, ''))}.</li>`).join('')}</ul>` : ''}
${g.doctor.length ? `<p class="sm mt2">${PV.labDot('bad')} <b>Levar ao médico:</b></p><ul class="dots sm">${g.doctor.map(i => `<li><b>${esc(i.lab.n.split(' (')[0])} ${esc(val(i))}</b> — ${esc(i.ev.l.toLowerCase())}</li>`).join('')}</ul>` : ''}
</div>` : '';
    const diet = allFx.used.length ? `<div class="card"><div class="ch">${ic('food')}<h3>Dieta ajustada pelos exames</h3><button class="sw ${core().settings.healthDiet !== false ? 'on' : ''}" data-a="setTog" data-v="healthDiet" aria-label="Ajustar dieta pelos exames"></button></div>${allFx.used.map(id => { const f = D.HEALTH_FX[id]; return `<p class="sm mt2"><b>${esc(f.n)}</b> <span class="xs mut">· ${esc(f.why)}</span><br><span class="xs">${esc(f.tip)}</span>${Object.keys(f.extra).length ? `<br><span class="xs mut">Inclui: ${Object.keys(f.extra).map(m => f.extra[m].map(x => esc(((PV.F()[x[0]] || {}).n || x[0]).split(' (')[0]) + ' ' + x[1] + ' g (' + esc((D.MEALS.find(y => y.id === m) || {}).n || m) + ')').join(', ')).join(' · ')}</span>` : ''}</p>`; }).join('')}<p class="xs mut mt2">${hd.used.length ? 'Ativo: o cardápio em Nutrição já está com esses ajustes, mantendo calorias e macros.' : 'Desligado: o cardápio não usa os exames.'}</p></div>` : '';
    const evoCard = evo.length ? `<div class="sec"><h2>Evolução dos exames</h2></div><div class="card">${evo.map(e => `<div class="li" data-a="labOpen" data-v="${e.id}" style="cursor:pointer"><div class="f1"><div class="t sm">${esc(e.lab.n)}</div><div class="s">${esc(PV.dShort(e.prev.d))}: ${num(e.prev.v)} ${PV.labDot(e.from.s, 9)} → ${esc(PV.dShort(e.cur.d))}: <b>${num(e.cur.v)}</b> ${PV.labDot(e.to.s, 9)} ${esc(e.lab.unit)}</div></div><span class="pill ${TREND[e.dir][2]}">${TREND[e.dir][0]} ${TREND[e.dir][1]}</span></div>`).join('')}<p class="xs mut mt2">"Melhorou" = ficou mais perto (ou dentro) da faixa verde.</p></div>` : '';
    return PV.head('Central Saúde', 'Seus exames explicados') + (PV.aiOffer ? PV.aiOffer() : '') + top + `
<div class="row gap2 mt"><button class="btn pri f1" data-a="examSheet">${ic('plus', 16)} Registrar exame</button><button class="btn f1" data-a="examAI">${ic('camera', 16)} Ler laudo</button></div>
${h.items.length ? `<button class="btn ghost w mt2" data-a="healthPDF">${ic('dl', 16)} Baixar relatório dos exames em PDF</button>` : ''}
<label class="btn ghost w mt2" style="cursor:pointer">${ic('ul', 16)} Importar arquivo de exame (.json)<input type="file" accept="application/json,.json" data-c="examImport" style="display:none"></label>
${h.items.length ? legend : ''}<div id="labList"></div>${F ? `<div class="banner mt">${PV.labDot(F, 14)}<div class="f1 sm">Mostrando só <b>${FN[F].toLowerCase()}</b>: ${h.count[F]} exame(s).</div><button class="btn sm" data-a="labFilter" data-v="all">Ver tudo</button></div>` : ''}${sections || (F ? `<div class="card empty">Nenhum exame ${FN[F].toLowerCase()}${F === 'ok' ? '' : ' — ótimo sinal'}.</div>` : '')}${F ? '' : evoCard + final + diet}
<div class="sec"><h2>Meus exames</h2><span class="mut sm">${ex.length}</span></div>
${ex.length ? ex.map(e => { const cs = { ok: 0, att: 0, bad: 0 }; (e.res || []).forEach(r => { const ev = S.labEval(r.id, r.v, { sex: g.sx, ref: r.ref }); if (ev) cs[ev.s]++; }); return `<div class="card ${ui.labExam === e.id ? 'glow' : ''}"><div class="row sb tap" data-a="labExamView" data-v="${esc(e.id)}" role="button"><div class="f1"><b>${esc(PV.dLong(e.d))}</b><p class="xs mut">${e.lab ? esc(e.lab) + ' · ' : ''}${(e.res || []).length} resultado(s)${(e.files || []).length ? ' · ' + e.files.length + ' anexo(s)' : ''}</p>${(e.res || []).length ? `<p class="xs mt2">${['ok', 'att', 'bad'].map(st => `${PV.labDot(st, 9)} ${cs[st]}`).join(' &nbsp; ')}</p>` : ''}</div>${ic('right', 18)}</div><div class="row gap2 mt2">${!(e.res || []).length && (e.files || []).length ? `<button class="btn sm pri f1" data-a="examReadFile" data-v="${esc(e.id)}|${esc(e.files[0].id)}">${ic('spark', 14)} Ler o laudo anexado</button>` : `<button class="btn sm f1" data-a="labExamView" data-v="${esc(e.id)}">Ver relatório</button>`}<button class="btn sm" data-a="examSheet" data-v="${esc(e.id)}">${ic('edit', 14)} Editar</button></div></div>`; }).join('') : '<div class="card empty">Nenhum exame registrado.</div>'}
<p class="note mt">Faixas de sociedades médicas (SBPC/ML, SBEM, SBC, ADA/SBD, OMS, ASH, KDIGO) ou a do seu laudo. Este relatório explica os números; ${esc(D.LAB_MED.toLowerCase())} Os valores ficam na sua conta; os arquivos anexados ficam só neste aparelho.</p>`;
  };

  /* ---------- Detalhe de um exame: para que serve, exemplo, por quê, alimentação, o que fazer, evolução ---------- */
  A.labOpen = id => {
    const lab = D.LAB[id], h = S.labHistory(PV.exams(), id), sx = PV.sexCode();
    const lastRaw = PV.health().items.find(i => i.id === id); if (!lab || !lastRaw) return;
    const ev = lastRaw.ev, cur = lastRaw;
    const tr = lab.kind !== 'qual' && h.length > 1 ? S.labTrend(id, h[h.length - 2], h[h.length - 1], { sex: sx }) : null;
    PV.sheet(lab.n, `<div class="card" style="border-left:4px solid ${COL[ev.s]}"><div class="row gap">${PV.labDot(ev.s, 18)}<div class="f1"><div class="big" style="font-size:26px">${esc(val(cur))}</div><p class="sm b" style="color:${COL[ev.s]}">${esc(WORD[ev.s])} · ${esc(ev.l)}</p></div></div><p class="xs mut mt2">Normal: ${esc(S.labNorm(id, sx, cur.ref))}${ev.basis === 'laudo' ? ' (do seu laudo)' : ev.basis === 'típica' ? ' (faixa típica; informe a do seu laudo para mais precisão)' : ''} · exame de ${esc(PV.dShort(cur.d))}</p></div>
<h3 class="mt">Para que serve</h3><p class="sm mt2">${esc(lab.what)}</p><p class="sm mt2 mut">💡 ${esc(lab.ex)}</p>
${ev.why ? `<h3 class="mt">${ev.s === 'ok' ? 'Seu resultado' : 'Por que está assim'}</h3><p class="sm mt2">${esc(ev.why)}</p>` : ''}
${ev.food ? `<h3 class="mt">Na alimentação</h3><p class="sm mt2">${esc(ev.food)}</p>` : ''}
<h3 class="mt">${ev.s === 'ok' && !ev.improve ? 'Como manter' : 'O que fazer'}</h3><p class="sm mt2">${esc(ev.how)}</p>
${ev.fx ? `<p class="sm mt2" style="color:var(--acc)">${ic('food', 14)} Ajuste automático na dieta: ${esc(D.HEALTH_FX[ev.fx].n)}.</p>` : ''}
${h.length > 1 ? `<h3 class="mt">Evolução</h3>${tr ? `<p class="sm mt2">Comparado ao exame anterior: <span class="pill ${TREND[tr.dir][2]}">${TREND[tr.dir][0]} ${TREND[tr.dir][1]}</span> (${tr.pct > 0 ? '+' : ''}${num(tr.pct)}%)</p>` : ''}${PV.chart('lab_' + id, { h: 150, series: [{ pts: h.map(x => ({ x: x.d, y: x.v })), color: COL[ev.s], area: true }] })}<table class="tbl mt"><thead><tr><th>Data</th><th class="r">Valor</th><th></th></tr></thead><tbody>${h.slice().reverse().map(x => { const e2 = S.labEval(id, x.v, { sex: sx, ref: x.ref }); return `<tr><td>${esc(PV.dShort(x.d))}</td><td class="r">${num(x.v)} ${esc(lab.unit)}</td><td class="r">${e2 ? PV.labDot(e2.s, 10) : ''}</td></tr>`; }).join('')}</tbody></table>` : lab.kind === 'qual' ? '' : '<p class="xs mut mt">Registre o próximo exame para ver a evolução.</p>'}
${lab.src ? `<p class="xs mut mt">Referência: ${esc(lab.src)}</p>` : ''}<p class="note mt2">${esc(D.LAB_MED)}</p>`, { tall: true });
  };

  /* ---------- Registrar / editar exame ---------- */
  A.examSheet = (id, prefill) => {
    const e = id ? PV.exams().find(x => x.id === id) : null;
    const res = {}; ((prefill && prefill.res) || (e && e.res) || []).forEach(r => { res[r.id] = { v: r.v, lo: r.ref ? r.ref[0] : '', hi: r.ref ? r.ref[1] : '' }; });
    PV.form = { _exam: 1, _id: e ? e.id : (prefill && prefill._id) || PV.uid(), d: (prefill && prefill.d) || (e ? e.d : today()), lab: (prefill && prefill.lab) || (e ? e.lab || '' : ''), res, _files: [], _other: (prefill && prefill.outros) || (e && e.other) || [] };
    const groups = []; D.LABS.forEach(l => { if (!groups.includes(l.grp)) groups.push(l.grp); });
    PV.sheet(e ? 'Editar exame' : prefill ? 'Confira os valores lidos' : 'Registrar exame', `${prefill ? '<div class="banner mb">' + ic('info') + '<div class="sm">A IA leu o laudo. <b>Confira cada valor com o papel</b> antes de salvar: leitura de imagem pode errar.</div></div>' : ''}
<div class="fgrid">${PV.fi('d', 'Data da coleta', PV.form.d, 'date')}${PV.fi('lab', 'Laboratório (opcional)', PV.form.lab)}</div>
<p class="xs mut mt2">Preencha só o que tem no seu laudo, na unidade indicada. Em exames sem faixa de diretriz você pode informar a referência do laudo (mín–máx).</p>
${groups.map(g => `<p class="xs mut b mt">${esc(g.toUpperCase())}</p>${D.LABS.filter(l => l.grp === g).map(l => { const r = res[l.id] || {}; if (l.kind === 'qual') return `<div class="labin ${r.v ? 'on' : ''}"><label class="sm f1">${esc(l.n)}</label><select data-c="labV" data-k="${l.id}" aria-label="${esc(l.n)}" style="width:150px;min-height:40px;border-radius:10px;background:var(--card2);border:1px solid var(--line);font-weight:650"><option value="">—</option>${Object.keys(l.opts).map(k => `<option value="${k}" ${r.v === k ? 'selected' : ''}>${esc(l.opts[k].l.replace(' (negativo)', ''))}</option>`).join('')}</select></div>`; return `<div class="labin ${r.v !== undefined && r.v !== '' ? 'on' : ''}"><label class="sm f1">${esc(l.n)} <span class="xs mut">${esc(l.unit)}</span></label><input type="text" inputmode="decimal" value="${esc(r.v != null ? num(r.v) : '')}" placeholder="—" data-c="labV" data-k="${l.id}" aria-label="${esc(l.n)}">${l.bands ? '' : `<input class="ref" type="text" inputmode="decimal" value="${esc(r.lo != null && r.lo !== '' ? num(r.lo) : '')}" placeholder="mín" data-c="labR" data-k="${l.id}|lo" aria-label="Referência mínima"><input class="ref" type="text" inputmode="decimal" value="${esc(r.hi != null && r.hi !== '' ? num(r.hi) : '')}" placeholder="máx" data-c="labR" data-k="${l.id}|hi" aria-label="Referência máxima">`}</div>`; }).join('')}`).join('')}
${PV.form._other.length ? `<p class="xs mut b mt">OUTROS ITENS DO LAUDO (sem análise automática)</p><p class="xs mt2">${PV.form._other.map(o => esc(o.nome + ': ' + o.v + ' ' + (o.unit || ''))).join(' · ')}</p>` : ''}
<div class="mt"><label class="btn sm" style="cursor:pointer">${ic('paperclip', 15)} Anexar laudo (foto ou PDF)<input type="file" accept="image/*,application/pdf" multiple data-c="examFiles" style="display:none"></label> <span class="xs mut" id="exFilesN"></span></div>
${e && (e.files || []).length ? `<div class="mt2" id="exFiles">${e.files.map(f => `<div class="li"><span class="f1 sm">${ic('file', 14)} ${esc(f.n)}</span><button class="btn sm" data-a="examReadFile" data-v="${esc(e.id)}|${esc(f.id)}">${ic('spark', 14)} Ler</button><button class="btn sm" data-a="examFileOpen" data-v="${esc(f.id)}">Abrir</button><button class="ib s" data-a="examFileDel" data-v="${esc(e.id)}|${esc(f.id)}" aria-label="Excluir anexo">${ic('trash', 14)}</button></div>`).join('')}</div>` : ''}
<div class="row gap mt">${e ? `<button class="btn danger" data-a="examDel" data-v="${esc(e.id)}" aria-label="Excluir exame">${ic('trash', 16)}</button>` : ''}<button class="btn pri f1" data-a="examSave">Salvar e analisar</button></div>`, { tall: true });
    if (prefill && prefill.files) PV.form._files = prefill.files.slice();
  };
  C.labV = (v, el) => { const id = el.dataset.k; PV.form.res[id] = PV.form.res[id] || {}; PV.form.res[id].v = v.trim(); el.parentElement.classList.toggle('on', v.trim() !== ''); };
  C.labR = (v, el) => { const [id, k] = el.dataset.k.split('|'); PV.form.res[id] = PV.form.res[id] || {}; PV.form.res[id][k] = v.trim(); };
  C.examFiles = (v, el) => { const fs = Array.from(el.files || []).filter(f => f.size <= 15e6); PV.form._files = (PV.form._files || []).concat(fs); const n = PV.$('#exFilesN'); if (n) n.textContent = PV.form._files.length + ' arquivo(s) para anexar'; if (fs.length < (el.files || []).length) PV.toast('Arquivos acima de 15 MB foram ignorados', 'bad'); };
  const toNum = v => (v === '' || v == null ? NaN : +String(v).replace(',', '.'));
  A.examSave = async () => {
    const f = PV.form;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.d || '') || f.d > today()) { PV.toast('Data da coleta inválida', 'bad'); return; }
    const res = [], bad = [];
    Object.keys(f.res).forEach(id => {
      const r = f.res[id]; if (r.v === '' || r.v == null) return;
      if (D.LAB[id].kind === 'qual') { if (D.LAB[id].opts[r.v]) res.push({ id, v: r.v }); return; }
      const v = toNum(r.v); if (isNaN(v) || v < 0 || v > 1e7) { bad.push(D.LAB[id].n); return; }
      const o = { id, v };
      const lo = toNum(r.lo), hi = toNum(r.hi);
      if (!isNaN(lo) && !isNaN(hi)) { if (lo >= hi) { bad.push(D.LAB[id].n + ' (referência)'); return; } o.ref = [lo, hi]; }
      res.push(o);
    });
    if (bad.length) { PV.toast('Confira: ' + bad.slice(0, 3).join(', '), 'bad'); return; }
    if (!res.length && !(f._files || []).length) { PV.toast('Informe ao menos um resultado ou anexe o laudo', 'bad'); return; }
    const files = [];
    for (const file of f._files || []) {
      const fid = PV.uid();
      try { await PV.photos.add({ id: fid, kind: 'exam', examId: f._id, d: f.d, n: file.name || 'laudo', type: file.type, blob: file }); files.push({ id: fid, n: (file.name || 'laudo').slice(0, 60) }); } catch (e) { PV.toast('Não foi possível guardar o anexo neste aparelho', 'bad'); }
    }
    bodyMut(b => {
      const i = b.exams.findIndex(x => x.id === f._id);
      const old = i >= 0 ? b.exams[i] : null;
      const rec = { id: f._id, d: f.d, lab: (f.lab || '').slice(0, 60), res, files: ((old && old.files) || []).concat(files), at: Date.now() };
      if (f._other && f._other.length) rec.other = f._other.slice(0, 40);
      if (i >= 0) b.exams[i] = rec; else b.exams.push(rec);
    });
    PV.closeSheet();
    const h = PV.health();
    PV.toast(`Exame salvo: ${h.count.ok} verde · ${h.count.att} amarelo · ${h.count.bad} vermelho`);
    if (ui.page !== 'saude') PV.go('saude'); else PV.render();
  };
  /* Importa exames de um arquivo .json ({exams:[...]} ou um exame só). Junta pelo id, sem apagar os outros. */
  C.examImport = (v, el) => {
    const f = el.files && el.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result), list = Array.isArray(j) ? j : j.exams ? j.exams : [j];
        const clean = list.filter(e => e && /^\d{4}-\d{2}-\d{2}$/.test(e.d || '') && Array.isArray(e.res)).map(e => ({
          id: String(e.id || PV.uid()).slice(0, 60), d: e.d, lab: String(e.lab || '').slice(0, 80), files: [], at: Date.now(),
          res: e.res.filter(x => x && D.LAB[x.id] && (D.LAB[x.id].kind === 'qual' ? !!D.LAB[x.id].opts[x.v] : !isNaN(+x.v))).map(x => { const o = { id: x.id, v: D.LAB[x.id].kind === 'qual' ? x.v : +x.v }; if (Array.isArray(x.ref) && x.ref.length === 2 && x.ref.every(n => !isNaN(+n)) && +x.ref[0] < +x.ref[1]) o.ref = [+x.ref[0], +x.ref[1]]; return o; }),
          other: Array.isArray(e.other) ? e.other.slice(0, 40).map(o => ({ nome: String(o.nome || '').slice(0, 40), v: String(o.v || '').slice(0, 30), unit: String(o.unit || '').slice(0, 30) })) : undefined
        })).filter(e => e.res.length);
        if (!clean.length) throw new Error('sem resultados reconhecidos');
        const n = clean.reduce((a, e) => a + e.res.length, 0);
        PV.confirm('Importar exames?', `${clean.length} exame(s) com ${n} resultados (${clean.map(e => PV.dShort(e.d)).join(', ')}). Um exame com o mesmo código é atualizado; os outros continuam.`, 'Importar', () => {
          bodyMut(b => { clean.forEach(e => { if (!e.other) delete e.other; const i = b.exams.findIndex(x => x.id === e.id); if (i >= 0) { e.files = b.exams[i].files || []; b.exams[i] = e; } else b.exams.push(e); }); });
          const h = PV.health(); PV.toast(`Importado: ${h.count.ok} verde · ${h.count.att} amarelo · ${h.count.bad} vermelho`); PV.render();
        });
      } catch (e) { PV.toast('Arquivo inválido: ' + e.message, 'bad'); }
    };
    r.readAsText(f);
    el.value = '';
  };
  A.examDel = id => PV.confirm('Excluir exame?', 'Os resultados e anexos deste exame serão apagados.', 'Excluir', async () => {
    const e = PV.exams().find(x => x.id === id);
    for (const f of (e && e.files) || []) { try { await PV.photos.del(f.id); } catch (err) { /* segue */ } }
    bodyMut(b => { b.exams = b.exams.filter(x => x.id !== id); });
    PV.render();
  }, true);
  A.examFileOpen = async fid => {
    try { const all = await PV.photos.list(); const f = all.find(x => x.id === fid); if (!f) throw new Error(); const u = URL.createObjectURL(f.blob); const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
    catch (e) { PV.toast('Anexo não está neste aparelho (os arquivos ficam só onde foram anexados)', 'bad'); }
  };
  A.examFileDel = v => { const [eid, fid] = v.split('|'); PV.confirm('Excluir anexo?', 'O arquivo é apagado deste aparelho.', 'Excluir', async () => { try { await PV.photos.del(fid); } catch (e) { /* segue */ } bodyMut(b => { const e = b.exams.find(x => x.id === eid); if (e) e.files = (e.files || []).filter(x => x.id !== fid); }); PV.closeSheet(); PV.render(); }, true); };
  A.suppFromExam = key => {
    const x = D.SUPP_PRESETS.find(p => p.key === key); if (!x) return;
    A.suppSheet();
    Object.assign(PV.form, { n: x.n, dose: x.dose, unit: x.unit, kcal: 0, p: 0, c: 0, f: 0, meal: x.meal, ev: x.ev, key: x.key });
    const el = PV.$('#suppF'); if (el) el.innerHTML = PV.suppFields();
    PV.toast('Ajuste a dose conforme a prescrição do seu médico');
  };

  /* ---------- Leitura do laudo por IA (foto ou PDF) ---------- */
  A.examAI = () => {
    if (!PV.sample) { PV.sheet('Ler laudo', `<p class="sm mut">A leitura automática usa IA e não está ativa aqui. Você pode registrar os valores à mão e anexar o laudo${St.inClaude ? '' : ', ou ativar a IA grátis com uma chave do Google em seu nome'}.</p>${St.inClaude ? '' : `<button class="btn w mt" data-a="geminiSheet">${PV.ic('spark', 16)} Ativar IA grátis</button>`}<button class="btn pri w mt" data-a="examSheet">${ic('plus', 16)} Registrar à mão</button>`); return; }
    if (!core().settings.aiExamOk) {
      PV.confirm('Enviar o laudo para a IA?', 'O texto ou a imagem do exame é enviado ao serviço de IA só para extrair os números, e você confere tudo antes de salvar. Os resultados ficam na sua conta. Autoriza?', 'Autorizo', () => { St.mut('core', c => { c.settings.aiExamOk = true; }); A.examAI(); });
      return;
    }
    PV.sheet('Ler laudo por foto ou PDF', `<p class="sm mut">Escolha o <b>PDF do laboratório</b> (melhor opção: o app lê o texto de todas as páginas) ou fotos de cada página, bem iluminadas e retas. A IA extrai os números e você confere antes de salvar.</p><label class="btn pri w mt" style="cursor:pointer">${ic('camera', 18)} Escolher fotos ou PDF<input type="file" accept="image/*,application/pdf" multiple data-c="examAIFiles" style="display:none"></label><div id="exAI" class="mt"></div>`, { tall: true });
  };
  /* ---------- PDF: texto com pdf.js (carregado só quando precisa). Laudo escaneado vira imagem das páginas. ---------- */
  PV.loadScript = src => new Promise((ok, no) => {
    if (document.querySelector(`script[data-src="${src}"]`)) { ok(); return; }
    const sc = document.createElement('script'); sc.src = src; sc.dataset.src = src; sc.onload = () => ok(); sc.onerror = () => no(new Error('não consegui carregar o leitor de PDF')); document.head.appendChild(sc);
  });
  PV.pdfLib = async () => {
    // o "worker" roda na própria página (sem Worker separado): funciona dentro do Claude e no site
    if (!window.pdfjsWorker) await PV.loadScript('js/vendor/pdf.worker.min.js');
    if (!window.pdfjsLib) await PV.loadScript('js/vendor/pdf.min.js');
    if (!window.pdfjsLib) throw new Error('leitor de PDF indisponível');
    return window.pdfjsLib;
  };
  PV.pdfLines = items => {
    const rows = [];
    items.forEach(it => { if (!it.str || !it.str.trim()) return; const y = it.transform[5], x = it.transform[4]; let r = rows.find(q => Math.abs(q.y - y) <= 2.5); if (!r) { r = { y, parts: [] }; rows.push(r); } r.parts.push([x, it.str]); });
    rows.sort((a, b) => b.y - a.y);
    return rows.map(r => r.parts.sort((a, b) => a[0] - b[0]).map(q => q[1]).join(' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  };
  /* tira cabeçalhos/rodapés que se repetem em muitas páginas (nome, convênio, endereço do laboratório…) */
  PV.pdfClean = pages => {
    const cnt = {}; pages.forEach(ls => new Set(ls).forEach(l => { cnt[l] = (cnt[l] || 0) + 1; }));
    const rep = Math.max(3, Math.ceil(pages.length * 0.5));
    return pages.map(ls => ls.filter(l => cnt[l] < rep));
  };
  PV.pdfRead = async (file, onStep) => {
    const lib = await PV.pdfLib();
    const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
    const n = Math.min(doc.numPages, 60), pages = [];
    for (let i = 1; i <= n; i++) { if (onStep) onStep(`Lendo página ${i} de ${n}…`); const pg = await doc.getPage(i); pages.push(PV.pdfLines((await pg.getTextContent()).items)); }
    const clean = PV.pdfClean(pages), chars = clean.reduce((a, ls) => a + ls.join('').length, 0);
    if (chars >= 150) return { pages: clean, images: [], n: doc.numPages };
    // PDF escaneado (só imagem): renderiza as páginas como foto
    const images = [];
    for (let i = 1; i <= Math.min(n, 6); i++) {
      if (onStep) onStep(`PDF escaneado: preparando a página ${i}…`);
      const pg = await doc.getPage(i), vp = pg.getViewport({ scale: 2 }), cv = document.createElement('canvas');
      cv.width = vp.width; cv.height = vp.height; await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      images.push(await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.85)));
    }
    return { pages: [], images, n: doc.numPages };
  };
  /* junta páginas em blocos de até ~24 mil caracteres (uma chamada de IA por bloco) */
  PV.chunkPages = (pages, max) => {
    max = max || 24000; const out = []; let cur = '';
    pages.forEach((ls, i) => { const t = `--- página ${i + 1} ---\n` + ls.join('\n') + '\n'; if (cur && cur.length + t.length > max) { out.push(cur); cur = ''; } cur += t.length > max ? t.slice(0, max) : t; });
    if (cur.trim()) out.push(cur);
    return out;
  };
  const LAB_PROMPT = () => {
    const list = D.LABS.map(l => (l.kind === 'qual' ? `${l.id} = ${l.n} (v: "nr" para não reagente/normal, "r" para reagente/alterado)` : `${l.id} = ${l.n} (${l.unit})`)).join('; ');
    return `Você vai ler um laudo de exames de sangue/urina brasileiro. Extraia SOMENTE os resultados que aparecem de forma legível. Mapeie para estes ids do app, na unidade indicada: ${list}.
Regras: use ponto como separador decimal; se a unidade do laudo for diferente e a conversão for simples e segura (ex.: g/L → g/dL), converta; se não tiver certeza, coloque o item em "outros" e não em "res". Leucócitos e plaquetas em número por mm³ (ex.: 6.500 → 6500; 250 mil → 250000). Inclua a faixa de referência do laudo (ref_min, ref_max) quando houver. Não invente valores. Se o mesmo exame aparecer duas vezes, use o resultado atual (não o "resultado anterior").
Responda SOMENTE com JSON: {"data":"AAAA-MM-DD da coleta ou null","lab":"nome do laboratório ou null","res":[{"id":"vitd","v":23.5,"ref_min":20,"ref_max":60}],"outros":[{"nome":"...","v":"...","unit":"..."}],"obs":"curto"}`;
  };
  PV.labCleanRes = list => (list || []).filter(x => x && D.LAB[x.id] && (D.LAB[x.id].kind === 'qual' ? !!D.LAB[x.id].opts[x.v] : x.v !== null && x.v !== '' && !isNaN(+x.v))).map(x => { if (D.LAB[x.id].kind === 'qual') return { id: x.id, v: x.v }; const o = { id: x.id, v: +x.v }; if (x.ref_min != null && x.ref_max != null && !isNaN(+x.ref_min) && !isNaN(+x.ref_max) && +x.ref_min < +x.ref_max && ((!D.LAB[x.id].bands && !D.LAB[x.id].bandsM) || D.LAB[x.id].refHighFromLab)) o.ref = [+x.ref_min, +x.ref_max]; return o; });
  const parseJ = t => { const m = String(t || '').match(/\{[\s\S]*\}/); if (!m) return null; try { return JSON.parse(m[0]); } catch (e) { return null; } };
  /* Lê fotos e/ou PDFs e devolve {d, lab, res, outros}. step(texto) mostra o progresso. */
  PV.examRead = async (files, step) => {
    step = step || (() => {});
    const images = [], texts = [];
    for (const f of files) {
      if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '')) {
        step('Abrindo o PDF…');
        const r = await PV.pdfRead(f, step);
        PV.chunkPages(r.pages).forEach(t => texts.push(t));
        r.images.forEach(b => images.push(b));
      } else if (/^image\//.test(f.type)) images.push(await PV.resizeImage(f, 1800));
    }
    if (images.length) { const lim = PV.sample.limits ? await PV.sample.limits() : { images: true }; if (!lim || !lim.images) throw { message: 'Fotos não são aceitas nesta sessão. Use o PDF original do laboratório' }; }
    const calls = texts.map((t, i) => ({ text: t, label: texts.length > 1 ? `Analisando parte ${i + 1} de ${texts.length}…` : 'Analisando os resultados…' }));
    if (images.length) calls.push({ images: images.slice(0, 8), label: 'Lendo as imagens…' });
    if (!calls.length) throw { message: 'Não encontrei texto nem imagem neste arquivo' };
    const out = { d: null, lab: null, res: {}, outros: [] };
    for (const c of calls) {
      step(c.label);
      const r = await PV.sample(LAB_PROMPT() + (c.text ? '\n\nTEXTO DO LAUDO (extraído do PDF):\n' + c.text : ''), c.images ? { images: c.images, modelTier: 'default', maxTokens: 8000 } : { modelTier: 'default', maxTokens: 8000 });
      const j = parseJ(r && r.text); if (!j) continue;
      if (!out.d && /^\d{4}-\d{2}-\d{2}$/.test(j.data || '') && j.data <= today()) out.d = j.data;
      if (!out.lab && j.lab) out.lab = String(j.lab).slice(0, 60);
      PV.labCleanRes(j.res).forEach(x => { if (!out.res[x.id]) out.res[x.id] = x; });
      (j.outros || []).forEach(o => { if (out.outros.length < 30 && o && o.nome) out.outros.push({ nome: String(o.nome).slice(0, 40), v: String(o.v || '').slice(0, 20), unit: String(o.unit || '').slice(0, 15) }); });
    }
    const res = Object.values(out.res);
    if (!res.length) throw { message: 'Nenhum resultado reconhecido. Registre à mão' };
    return { d: out.d || today(), lab: out.lab || '', res, outros: out.outros };
  };
  C.examAIFiles = async (v, el) => {
    const files = Array.from(el.files || []).slice(0, 6); if (!files.length) return;
    const box = PV.$('#exAI'), step = t => { if (box) box.innerHTML = `<div class="empty">${esc(t)}</div>`; };
    step('Lendo o laudo… isso pode levar alguns segundos.');
    try {
      const big = files.find(f => f.size > 25e6); if (big) throw { message: 'Arquivo grande demais (máx. 25 MB)' };
      const r = await PV.examRead(files, step);
      PV.closeSheet();
      A.examSheet(null, Object.assign(r, { files }));
      PV.toast(`${r.res.length} resultados lidos. Confira e salve.`);
    } catch (e) { if (box) box.innerHTML = `<div class="empty">${esc((e && e.message) || 'Falha na leitura')}.</div><button class="btn w mt" data-a="examSheet">${ic('plus', 16)} Registrar à mão</button>`; }
  };
  /* Lê de novo um laudo já anexado a um exame (ex.: PDF salvo sem resultados) */
  A.examReadFile = async v => {
    const [eid, fid] = v.split('|');
    if (!PV.sample) { PV.toast('A leitura automática usa IA e não está ativa aqui', 'bad'); return; }
    if (!core().settings.aiExamOk) { PV.confirm('Enviar o laudo para a IA?', 'O texto do exame é enviado ao serviço de IA só para extrair os números, e você confere tudo antes de salvar. Autoriza?', 'Autorizo', () => { St.mut('core', c => { c.settings.aiExamOk = true; }); A.examReadFile(v); }); return; }
    let f; try { f = (await PV.photos.list()).find(x => x.id === fid); } catch (e) { f = null; }
    if (!f) { PV.toast('Este anexo não está neste aparelho. Use "Ler laudo" e escolha o arquivo de novo', 'bad'); return; }
    PV.sheet('Lendo o laudo', '<div id="exAI"><div class="empty">Abrindo o arquivo…</div></div>');
    const box = PV.$('#exAI'), step = t => { if (box) box.innerHTML = `<div class="empty">${esc(t)}</div>`; };
    try {
      const file = new File([f.blob], f.n || 'laudo', { type: f.type || (/(\.pdf)$/i.test(f.n || '') ? 'application/pdf' : 'image/jpeg') });
      const r = await PV.examRead([file], step);
      const e = PV.exams().find(x => x.id === eid);
      PV.closeSheet();
      A.examSheet(eid, Object.assign(r, { d: e && e.d && !(e.res || []).length && r.d === today() ? e.d : r.d, files: [] }));
      PV.toast(`${r.res.length} resultados lidos. Confira e salve.`);
    } catch (e) { if (box) box.innerHTML = `<div class="empty">${esc((e && e.message) || 'Falha na leitura')}.</div>`; }
  };

  /* ---------- Metas do dia: "falta X — coma isso" ---------- */
  const GAP = { p: ['Proteína', 'g', 'var(--prot)'], c: ['Carboidratos', 'g', 'var(--carb)'], f: ['Gorduras', 'g', 'var(--fat)'], fib: ['Fibras', 'g', 'var(--acc)'], kcal: ['Calorias', 'kcal', 'var(--carb)'] };
  A.gapSheet = key => {
    const d = PV.vday();
    if (key === 'water') { const g = PV.waterGoal(d).ml, w = PV.water(d), left = g - w; PV.sheet('Água', left > 0 ? `<p class="sm">Faltam <b>${fmt(left / 1000, 2)} L</b> para a meta de ${fmt(g / 1000, 2)} L.</p><p class="sm mt2">Divida em ${Math.max(1, Math.ceil(left / 300))} copos de 300 ml ao longo do dia${PV.waterCfg().on ? ' (o lembrete com som vai te avisar)' : ''}.</p><div class="grid3 mt">${[200, 300, 500].map(v => `<button class="btn ${v === 300 ? 'pri' : ''}" data-a="gapWater" data-v="${v}">+${v} ml</button>`).join('')}</div>` : `<p class="sm">${PV.labDot('ok')} Meta de água batida (${fmt(w / 1000, 2)} L). Não precisa forçar mais.</p>`); return; }
    const t = PV.targets(), c = PV.consumed(d), F = PV.F();
    const [nm, un, col] = GAP[key], fk = key === 'fib' ? 'fib' : key;
    const tg = { p: t.p, c: t.c, f: t.f, fib: t.fib, kcal: t.kcal };
    const day = St.day(d), now = PV.now();
    const left = PV.plan(d).meals.filter(m => !(day.done || {})[m.id] && (d < today() ? false : m.t >= now));
    const planRem = left.reduce((a, m) => S.add(a, m.tot), S.zero());
    const has = c[fk] || 0, need = Math.round(tg[fk] - has);
    const rem = { kcal: t.kcal - c.kcal - planRem.kcal, p: t.p - c.p - planRem.p, c: t.c - c.c - planRem.c, f: t.f - c.f - planRem.f, fib: t.fib - c.fib - (planRem.fib || 0) };
    const tolK = S.dayTol(tg[fk], key);
    const lbl = { p: 'Proteína', c: 'Carbo', f: 'Gordura', fib: 'Fibras', kcal: 'kcal' };
    const dayOk = (tot, k) => { const got = c[k] + (planRem[k] || 0) + (tot ? tot[k] || 0 : 0); return Math.abs(got - tg[k]) <= S.dayTolTotal(tg[k], k); };
    const row = tot => ['p', 'c', 'f', 'kcal'].concat(key === 'fib' ? ['fib'] : []).map(k => { const got = c[k] + (planRem[k] || 0) + (tot ? tot[k] || 0 : 0), d0 = got - tg[k], okk = dayOk(tot, k); return `<span class="chk ${okk ? 'ok' : d0 > 0 ? 'over' : 'under'}">${lbl[k]} ${fmt(got)}/${fmt(tg[k])} ${okk ? '✓' : (d0 > 0 ? '+' : '') + fmt(d0)}</span>`; }).join('');
    if (need <= tolK) {
      const over = -need;
      PV.sheet(nm, `<p class="sm">${PV.labDot('ok')} Meta de ${nm.toLowerCase()} ${over > tolK ? `ultrapassada em <b>${fmt(over)} ${un}</b>.` : 'batida!'} (${fmt(has)} de ${fmt(tg[fk])} ${un})</p><div class="chks mt2">${row(null)}</div>${over > tolK && ['kcal', 'c', 'f'].includes(key) ? '<p class="xs mut mt2">Sem problema em um dia isolado. Nas próximas refeições, prefira proteína magra e verduras.</p>' : ''}`);
      return;
    }
    const planCovers = left.length && rem[fk] <= S.dayTol(tg[fk], key);
    const opts = planCovers ? [] : S.closeDay(rem, F, { focus: key, exclude: core().exclude, pantry: core().pantry, n: 3 });
    opts.forEach(o => { o.dayOk = ['p', 'c', 'f', 'kcal'].every(k => dayOk(o.tot, k)); });
    opts.sort((a, b) => (b.dayOk ? 1 : 0) - (a.dayOk ? 1 : 0));
    PV._gap = { d, key, opts };
    PV.sheet(nm + ': falta ' + fmt(need) + ' ' + un, `<div class="row gap"><div class="f1"><p class="sm">Você comeu <b>${fmt(has)} ${un}</b> de ${fmt(tg[fk])} ${un}.</p>${PV.bar(has / tg[fk], col, 8)}</div><div class="r"><div class="num" style="font-size:22px;font-weight:700;color:${col}">${fmt(need)}</div><div class="xs mut">${un} faltando</div></div></div>
${left.length ? `<div class="techbox mt">${ic('food', 16)}<div class="xs">Ainda faltam no seu plano: <b>${left.map(m => esc(m.n)).join(', ')}</b> (P ${fmt(planRem.p)} · C ${fmt(planRem.c)} · G ${fmt(planRem.f)} · ${fmt(planRem.kcal)} kcal). ${planCovers ? '<b>Seguindo o plano você fecha a meta</b> — não precisa comer nada a mais.' : 'Mesmo seguindo o plano ainda vai faltar um pouco; as opções abaixo completam o dia <b>sem estourar os outros macros</b>.'}</div></div>` : ''}
${planCovers ? `<p class="xs mut mt2">Como fica o dia seguindo o plano:</p><div class="chks mt2">${row(null)}</div>` : opts.length ? `<p class="xs mut b mt">OPÇÕES QUE FECHAM O DIA (todos os macros calculados juntos)</p>${opts.map((o, i) => `<div class="card" style="margin:10px 0 0${i === 0 ? ';border-color:var(--acc)' : ''}"><div class="row sb"><b class="sm">Opção ${i + 1}${o.dayOk ? ' · fecha tudo' : ' · chega perto'}</b><button class="btn sm pri" data-a="gapEat" data-v="${i}">${ic('check', 14)} Comi</button></div>${o.items.map(x => `<p class="sm mt2"><b>${esc(F[x.f].n)}</b> — ${esc(x.qty.txt)}${x.qty.hm ? ' <span class="xs mut">(' + esc(x.qty.hm) + ')</span>' : ''}<br><span class="xs mut">P ${fmt(x.m.p)} · C ${fmt(x.m.c)} · G ${fmt(x.m.f)} · ${fmt(x.m.kcal)} kcal</span></p>`).join('')}<p class="xs mut mt2">Como fica o dia${left.length ? ' (com o plano)' : ''}:</p><div class="chks mt2">${row(o.tot)}</div></div>`).join('')}${rem.kcal > 900 ? '<p class="xs mut mt2">É bastante comida: divida em 2 refeições.</p>' : ''}` : '<p class="sm mut mt">Não achei uma combinação com os alimentos disponíveis. Cadastre alimentos próprios no diário.</p>'}
<p class="note mt2">As quantidades são calculadas juntas (TACO) para chegar perto de proteína, carboidrato, gordura e calorias ao mesmo tempo. ✓ = dentro da margem do dia (até 5 g ou 5% em cada macro; 4% nas calorias).</p>`, { tall: true });
  };
  A.gapEat = i => {
    const g = PV._gap, o = g && g.opts[+i]; if (!o) return;
    St.mutDay(g.d, day => { day.log = day.log || []; o.items.forEach(x => day.log.push({ id: PV.uid(), meal: g.d === today() ? PV.nearestMeal() : 'avulso', f: x.f, g: x.g, t: g.d === today() ? PV.now() : '12:00' })); });
    PV.closeSheet(); PV.toast('Registrado no diário'); PV.render();
  };
  A.gapEatCombo = () => {
    const g = PV._gap; if (!g || !g.combo) return;
    St.mutDay(g.d, day => { day.log = day.log || []; g.combo.items.forEach(o => day.log.push({ id: PV.uid(), meal: g.d === today() ? PV.nearestMeal() : 'avulso', f: o.f, g: o.g, t: g.d === today() ? PV.now() : '12:00' })); });
    PV.closeSheet(); PV.toast('Registrado no diário'); PV.render();
  };
  A.gapWater = v => { St.mutDay(PV.vday(), d => { d.water = (d.water || []).concat({ ml: +v, t: PV.now() }); }); PV.closeSheet(); PV.toast('+' + v + ' ml'); PV.render(); };

  /* Cartão do início */
  PV.healthCard = () => {
    const h = PV.health(); if (!h.items.length) return '';
    const worst = h.items.filter(i => i.ev.s !== 'ok').slice(0, 3);
    return `<div class="card tap" data-a="go" data-v="saude"><div class="ch">${ic('flask')}<h3>Central Saúde</h3><span class="row gap2 xs">${PV.labDot('ok', 10)}${h.count.ok} ${PV.labDot('att', 10)}${h.count.att} ${PV.labDot('bad', 10)}${h.count.bad}</span></div>${worst.length ? worst.map(i => `<p class="sm mt2">${PV.labDot(i.ev.s, 10)} <b>${esc(i.lab.n)}</b> · ${esc(i.ev.l)}</p>`).join('') : `<p class="sm mt2">${PV.labDot('ok', 10)} Todos os exames registrados no verde.</p>`}</div>`;
  };

  /* ---------- Lembretes de água: som + notificação a cada X minutos até bater a meta ---------- */
  const LS = 'pvfit-water-last';
  const hm = t => { const [h, m] = String(t || '00:00').split(':').map(Number); return h * 60 + (m || 0); };
  PV.waterCfg = () => { const s = core().settings; return { on: s.waterNotify !== false, every: +s.waterEvery || 60, from: s.waterFrom || '08:00', to: s.waterTo || '22:00' }; };
  PV.notifState = () => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
  PV.beepWater = () => { if (core().settings.sound !== false) PV.beepSeq([[0, 660], [0.18, 880], [0.36, 990], [0.62, 1320], [1.1, 660], [1.28, 880], [1.46, 990], [1.72, 1320]]); };
  PV.waterNotify = async (left, test) => {
    const body = left > 0 ? `Faltam ${fmt(left / 1000, 2).replace('.', ',')} L para a meta de hoje. Que tal 300 ml agora?` : 'Teste de lembrete de água.';
    PV.beepWater(); PV.haptic([120, 80, 120]);
    if (PV.notifState() === 'granted') {
      try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg && reg.showNotification) await reg.showNotification('Hora de beber água 💧', { body, tag: 'pv-agua', renotify: true, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: './?go=agua' } }); else new Notification('Hora de beber água 💧', { body, tag: 'pv-agua' }); } catch (e) { /* segue com o aviso no app */ }
    }
    if (!document.hidden) PV.sheet('Hora de beber água 💧', `<p class="sm">${esc(body)}</p><div class="grid3 mt">${[200, 300, 500].map(v => `<button class="btn ${v === 300 ? 'pri' : ''}" data-a="waterQuick" data-v="${v}">${v} ml</button>`).join('')}</div><button class="btn ghost w mt" data-a="waterSnooze">Lembrar em 15 min</button>`);
    if (!test) try { localStorage.setItem(LS, String(Date.now())); } catch (e) { /* segue */ }
  };
  A.waterQuick = v => { PV.closeSheet(); St.mutDay(today(), d => { d.water = (d.water || []).concat({ ml: +v, t: PV.now() }); }); PV.toast('+' + v + ' ml'); PV.render(); };
  A.waterSnooze = () => { try { localStorage.setItem(LS, String(Date.now() - (PV.waterCfg().every - 15) * 60000)); } catch (e) { /* segue */ } PV.closeSheet(); PV.toast('Lembro em 15 minutos'); };
  PV.waterTick = () => {
    const c = PV.waterCfg(); if (!c.on || !core().onboarded) return;
    const now = new Date(), mins = now.getHours() * 60 + now.getMinutes();
    if (mins < hm(c.from) || mins >= hm(c.to)) return;
    const goal = PV.waterGoal(today()).ml, drank = PV.water(today());
    if (drank >= goal) return; // meta batida: para de lembrar
    const list = St.day(today()).water || [];
    const lastLog = list.length ? new Date(today() + 'T' + list[list.length - 1].t + ':00').getTime() : 0;
    let lastN = 0; try { lastN = +localStorage.getItem(LS) || 0; } catch (e) { /* segue */ }
    const startToday = new Date(today() + 'T' + c.from + ':00').getTime();
    const last = Math.max(lastLog, lastN, startToday);
    if (Date.now() - last >= c.every * 60000) PV.waterNotify(goal - drank);
  };
  setInterval(PV.waterTick, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(PV.waterTick, 1500); });
  A.waterNotifyOn = async () => {
    PV.unlockAudio();
    let perm = PV.notifState();
    if (perm === 'default') { try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; } }
    St.mut('core', c => { c.settings.waterNotify = true; });
    try { localStorage.setItem(LS, String(Date.now())); } catch (e) { /* segue */ }
    PV.toast(perm === 'granted' ? 'Lembretes ativados com som e notificação' : 'Lembretes ativados com som (notificações do sistema não permitidas)');
    PV.render();
  };
  A.waterNotifyOff = () => { St.mut('core', c => { c.settings.waterNotify = false; }); PV.render(); };
  A.waterTest = () => { PV.unlockAudio(); PV.waterNotify(Math.max(0, PV.waterGoal(today()).ml - PV.water(today())), true); };
  /* Calendário do iPhone: alarmes de hora em hora que tocam mesmo com o app fechado. */
  A.waterIcs = () => {
    const c = PV.waterCfg(), pad = n => String(n).padStart(2, '0'), d0 = today().replace(/-/g, '');
    const ev = []; let t = hm(c.from);
    while (t < hm(c.to)) {
      const st = pad(Math.floor(t / 60)) + pad(t % 60) + '00', en = pad(Math.floor((t + 5) / 60)) + pad((t + 5) % 60) + '00';
      ev.push(['BEGIN:VEVENT', 'UID:pvfit-agua-' + st + '@pvfit', 'DTSTAMP:' + d0 + 'T000000', 'DTSTART:' + d0 + 'T' + st, 'DTEND:' + d0 + 'T' + en, 'RRULE:FREQ=DAILY', 'SUMMARY:💧 Beber água (PV FIT AI)', 'DESCRIPTION:Registre no app. Ao bater a meta do dia pode ignorar os próximos.', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Beber água', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n'));
      t += c.every;
    }
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PV FIT AI//Agua//PT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:PV FIT AI - Água'].concat(ev, ['END:VCALENDAR']).join('\r\n');
    PV.download('pvfit-lembretes-agua.ics', ics, 'text/calendar');
  };
  PV.waterRemindCard = () => {
    const c = PV.waterCfg(), ns = PV.notifState();
    const stTxt = ns === 'granted' ? 'Notificações do sistema: permitidas' : ns === 'denied' ? 'Notificações do sistema: bloqueadas (libere nos Ajustes do iPhone → Notificações → PV FIT AI)' : ns === 'unsupported' ? 'Este navegador não mostra notificações do sistema: o lembrete toca o som e aparece no app' : 'Notificações do sistema: ainda não permitidas';
    return `<div class="card"><div class="ch">${ic('bell')}<h3>Lembrete de água com som</h3><button class="sw ${c.on ? 'on' : ''}" data-a="${c.on ? 'waterNotifyOff' : 'waterNotifyOn'}" aria-label="Lembrete de água"></button></div>
<p class="sm mt2">${c.on ? `Ativo: a cada <b>${c.every >= 60 ? c.every / 60 + ' h' : c.every + ' min'}</b> sem registrar água, entre ${esc(c.from)} e ${esc(c.to)}, toca um som e aparece o aviso. <b>Para sozinho quando você bate a meta do dia.</b>` : 'Desligado. Ative para receber um aviso com som de hora em hora até atingir sua meta.'}</p>
<div class="fgrid mt">${PV.fs('waterEvery', 'Intervalo', c.every, [[30, '30 min'], [45, '45 min'], [60, '1 hora'], [90, '1h30'], [120, '2 horas']]).replace('data-c="fin"', 'data-c="setSet"')}${PV.fi('waterFrom', 'A partir de', c.from, 'time').replace('data-c="fin"', 'data-c="setSet"')}${PV.fi('waterTo', 'Até', c.to, 'time').replace('data-c="fin"', 'data-c="setSet"')}</div>
<p class="xs mut mt2">${esc(stTxt)}</p>${c.on && ns === 'default' ? `<button class="btn pri sm mt2" data-a="waterNotifyOn">${ic('bell', 15)} Permitir notificações no celular</button>` : ''}
<div class="row gap2 mt2 wrap"><button class="btn sm" data-a="waterTest">${ic('bell', 15)} Testar som</button><button class="btn sm" data-a="waterIcs">${ic('cal', 15)} Alarmes no calendário do iPhone</button></div>
<p class="note mt2">No iPhone, o app consegue tocar e notificar enquanto está aberto ou em segundo plano recente (instale na Tela de Início para liberar as notificações). Com o app totalmente fechado, o iOS só permite avisos de um servidor de notificações; para garantir, use também "Alarmes no calendário do iPhone": ele cria lembretes diários de hora em hora no app Calendário (com som), que você abre e adiciona.</p></div>`;
  };

  /* ---------- Dias da semana interativos: como foi o dia + registrar o que esqueceu ---------- */
  A.weekNav = v => { ui.weekOff = Math.max(0, (ui.weekOff || 0) + +v); PV.render(); };
  A.dayOpen = ds => {
    const t = PV.targets(), isPast = ds < today(), isToday = ds === today(), fut = ds > today();
    const lbl = PV.WD[S.weekday(ds)] + ', ' + PV.dLong(ds).replace(/^[^,]*,\s*/, '');
    if (fut) {
      const tr = PV.isTrainDay(ds);
      PV.sheet(lbl, `<p class="sm">${tr ? 'Dia de treino planejado.' : 'Descanso planejado.'}</p><p class="xs mut mt2">A dieta deste dia segue o seu plano normal. Registros só podem ser feitos para hoje ou dias anteriores.</p>`);
      return;
    }
    const c = PV.consumed(ds), day = St.day(ds), water = PV.water(ds), wg = PV.waterGoal(ds).ml;
    const ss = PV.sessionsOn(ds), cd = St.cardio().filter(x => x.d === ds);
    const rec = day.rec, h = rec && rec.bed ? S.sleepHours(rec.bed, rec.wake) : null;
    const pi = PV.perf(ds), log = day.log || [];
    const chip = k => { const dd = c[k] - t[k], ok = Math.abs(dd) <= S.dayTolTotal(t[k], k); return `<span class="chk ${log.length ? (ok ? 'ok' : dd > 0 ? 'over' : 'under') : ''}">${k === 'kcal' ? 'kcal' : k === 'p' ? 'P' : k === 'c' ? 'C' : 'G'} ${fmt(c[k])}/${fmt(t[k])}${log.length ? (ok ? ' ✓' : ' ' + (dd > 0 ? '+' : '') + fmt(dd)) : ''}</span>`; };
    const sec = (icn, title, body, btn) => `<div class="card" style="margin:10px 0 0"><div class="ch">${ic(icn)}<h4>${title}</h4></div>${body}${btn ? `<div class="acts">${btn}</div>` : ''}</div>`;
    PV.sheet(lbl + (isToday ? ' (hoje)' : ''), `<div class="row gap">${PV.ring((pi.score || 0) / 100, 64, 7, pi.score >= 70 ? 'var(--acc)' : pi.score >= 45 ? 'var(--warn)' : 'var(--bad)', `<b class="sm">${pi.score}</b>`)}<div class="f1"><p class="sm"><b>Índice do dia: ${pi.score}/100</b></p><p class="xs mut">${PV.dayHasLog(ds) ? 'Calculado com o que foi registrado neste dia.' : 'Nada registrado neste dia ainda: lance abaixo o que você fez e o índice, as metas e as análises da semana são recalculados.'}</p></div></div>
${sec('food', 'Alimentação', log.length ? `<p class="xs mut">${log.length} item(ns) registrados · ${Object.keys(day.done || {}).length} refeição(ões) marcadas</p><div class="chks mt2">${chip('kcal')}${chip('p')}${chip('c')}${chip('f')}</div>` : '<p class="sm mut">Nenhuma refeição registrada.</p>', `<button class="btn sm ${log.length ? '' : 'pri'}" data-a="dayGo" data-v="${ds}|diario">${ic('edit', 15)} ${log.length ? 'Ver / editar dieta' : 'Registrar dieta'}</button><button class="btn sm" data-a="dayGo" data-v="${ds}|plano">${ic('list', 15)} Plano do dia</button>`)}
${sec('dumbbell', 'Treino', ss.length ? ss.map(x => `<button class="li" style="width:100%;text-align:left" data-a="dayGo" data-v="${ds}|sessao:${esc(x.id)}"><div class="f1"><div class="t sm">${esc(x.name)}</div><div class="s">${S.sessionSets(x)} séries · ${fmt(S.sessionVolume(x))} kg de volume${x.late ? ' · lançado depois' : ''}</div></div>${ic('right', 15, 'mut')}</button>`).join('') : `<p class="sm mut">${PV.isTrainDay(ds) ? 'Era dia de treino e nada foi registrado.' : 'Descanso planejado.'}</p>`, isPast ? `<button class="btn sm ${ss.length ? '' : 'pri'}" data-a="dayGo" data-v="${ds}|treino">${ic('plus', 15)} Lançar treino deste dia</button>` : `<button class="btn sm" data-a="dayGo" data-v="${ds}|treinohoje">${ic('play', 15)} Ir para o treino</button>`)}
${sec('activity', 'Cardio', cd.length ? cd.map(x => `<p class="sm mt2">${esc((D.CARDIO[x.type] || { n: x.type }).n)} · ${x.min} min · ${fmt(x.kcal)} kcal</p>`).join('') : '<p class="sm mut">Sem cardio.</p>', `<button class="btn sm" data-a="dayGo" data-v="${ds}|cardio">${ic('plus', 15)} Registrar cardio</button>`)}
${sec('drop', 'Água', `<p class="sm">${fmt(water / 1000, 2)} L de ${fmt(wg / 1000, 1)} L${water >= wg ? ' ✓' : ''}</p>${PV.bar(water / wg, 'var(--water)', 6)}`, `<button class="btn sm" data-a="dayGo" data-v="${ds}|agua">${ic('plus', 15)} Água deste dia</button>`)}
${sec('moon', 'Sono e recuperação', h ? `<p class="sm">${fmt(h, 1)} h de sono${rec.q ? ' · qualidade ' + rec.q + '/5' : ''}</p>` : '<p class="sm mut">Sem registro.</p>', `<button class="btn sm" data-a="dayGo" data-v="${ds}|sono">${ic('plus', 15)} ${h ? 'Editar' : 'Registrar'} sono</button>`)}
${sec('pill', 'Suplementos', (core().supps || []).length ? `<p class="sm">${(core().supps || []).filter(x => (day.supp || {})[x.id]).map(x => esc(x.n)).join(', ') || 'Nenhum marcado.'}</p>` : '<p class="sm mut">Nenhum cadastrado.</p>', (core().supps || []).length ? `<button class="btn sm" data-a="dayGo" data-v="${ds}|supl">${ic('check', 15)} Marcar suplementos</button>` : '')}
<p class="note mt">Tudo o que você lançar aqui entra na data ${esc(PV.dShort(ds))}: metas, índice do dia, análise semanal e mensal ficam corretos mesmo registrando depois.</p>`, { tall: true });
  };
  A.dayGo = v => {
    const i = v.indexOf('|'), ds = v.slice(0, i), what = v.slice(i + 1);
    PV.closeSheet();
    ui.vday = ds < today() ? ds : null;
    if (what === 'diario' || what === 'plano') { ui.page = null; ui.stack = []; ui.tab = 'nutri'; ui.sub.nutri = what; PV.render(); window.scrollTo(0, 0); return; }
    if (what === 'agua' || what === 'sono' || what === 'supl') { PV.go(what); return; }
    if (what.startsWith('sessao:')) { PV.go(what); return; }
    if (what === 'treino') { A.pastWorkout(ds); return; }
    if (what === 'treinohoje') { ui.page = null; ui.tab = 'treino'; PV.render(); return; }
    if (what === 'cardio') { A.cardioSheet(); setTimeout(() => { PV.form.cd = ds; const el = document.querySelector('[data-k="cd"]'); if (el) el.value = ds; }, 30); }
  };
}
