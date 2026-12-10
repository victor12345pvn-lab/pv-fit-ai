/* PV FIT AI — Integrações que funcionam: código de barras e rótulo (com "quanto comer"),
   exportar PDF, Apple Saúde pelo app Atalhos e alarmes de treino/refeições no calendário. */
{
  const D = PVD, S = PVE, PV = window.PV, St = PV.store;
  const { esc, fmt, ic } = PV;
  const { P, A, C, ui } = PV;
  const today = PV.today, core = PV.core;

  /* ================= CÓDIGO DE BARRAS ================= */
  PV.loadZXing = async () => { if (!window.ZXing) await PV.loadScript('js/vendor/zxing.min.js'); if (!window.ZXing) throw new Error('leitor indisponível'); return window.ZXing; };
  const imgFromFile = file => new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => ok({ im, u }); im.onerror = () => { URL.revokeObjectURL(u); no(new Error('imagem inválida')); }; im.src = u; });
  /* Lê o código de uma FOTO (funciona no iPhone, onde a câmera ao vivo não é liberada dentro do app) */
  PV.decodeBarcode = async file => {
    const { im, u } = await imgFromFile(file);
    try {
      if ('BarcodeDetector' in window) {
        try { const bd = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] }); const r = await bd.detect(im); if (r && r[0]) return r[0].rawValue; } catch (e) { /* cai para o zxing */ }
      }
      const Z = await PV.loadZXing();
      const hints = new Map(); hints.set(Z.DecodeHintType.TRY_HARDER, true);
      hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E, Z.BarcodeFormat.CODE_128]);
      const rd = new Z.MultiFormatReader(); rd.setHints(hints);
      // tenta em alguns tamanhos e rotações (foto de celular costuma ser grande ou de lado)
      for (const max of [1400, 900, 2000]) {
        for (const rot of [0, 90]) {
          const sc = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * sc), h = Math.round(im.naturalHeight * sc);
          const cv = document.createElement('canvas'); cv.width = rot ? h : w; cv.height = rot ? w : h;
          const cx = cv.getContext('2d'); if (rot) { cx.translate(h, 0); cx.rotate(Math.PI / 2); } cx.drawImage(im, 0, 0, w, h);
          try { const lum = new Z.HTMLCanvasElementLuminanceSource(cv), bmp = new Z.BinaryBitmap(new Z.HybridBinarizer(lum)); const r = rd.decode(bmp); if (r) return r.getText(); } catch (e) { /* tenta o próximo */ }
        }
      }
      return null;
    } finally { URL.revokeObjectURL(u); }
  };
  PV.validEAN = code => {
    const s = String(code || '').replace(/\D/g, ''); if (![8, 12, 13, 14].includes(s.length)) return s.length >= 6;
    const d = s.split('').map(Number), chk = d.pop(); const sum = d.reverse().reduce((a, n, i) => a + n * (i % 2 === 0 ? 3 : 1), 0);
    return (10 - (sum % 10)) % 10 === chk;
  };
  PV.productByCode = code => (core().customFoods || []).find(f => f.bc && String(f.bc) === String(code));
  /* Base aberta Open Food Facts (quando a internet do app permite). Retorna valores por 100 g ou null. */
  PV.offLookup = async code => {
    try {
      const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 7000);
      const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,nutriments,serving_size,serving_quantity`, { signal: ctl.signal });
      clearTimeout(tm); if (!r.ok) return null;
      const j = await r.json(); const p = j && j.product; if (!p || !p.nutriments) return null;
      const n = p.nutriments, kcal = n['energy-kcal_100g'] != null ? +n['energy-kcal_100g'] : n.energy_100g != null ? +n.energy_100g / 4.184 : NaN;
      if (isNaN(kcal)) return null;
      return { nome: [p.product_name, p.brands].filter(Boolean).join(' · ').slice(0, 60) || 'Produto ' + code, kcal, p: +n.proteins_100g || 0, c: +n.carbohydrates_100g || 0, f: +n.fat_100g || 0, fib: +n.fiber_100g || 0, porcao: +p.serving_quantity || null, src: 'Open Food Facts (confira com o rótulo)' };
    } catch (e) { return null; }
  };

  /* ================= RÓTULO (tabela nutricional) por foto, com IA ================= */
  PV.readLabel = async file => {
    if (!PV.sample) throw { message: 'A leitura do rótulo usa IA e não está ativa aqui. Digite os valores da tabela' };
    const lim = PV.sample.limits ? await PV.sample.limits() : { images: true };
    if (!lim || !lim.images) throw { message: 'Imagens não são aceitas nesta sessão' };
    const img = await PV.resizeImage(file, 1600);
    const r = await PV.sample(`Leia a TABELA NUTRICIONAL deste rótulo de alimento brasileiro. Copie os números exatamente como estão (não estime). Responda SOMENTE com JSON:
{"nome":"nome do produto se aparecer ou null","porcao_g":30,"medida":"ex.: 1 unidade, 2 colheres (30 g) ou null","por100":{"kcal":0,"p":0,"c":0,"f":0,"fib":0} ou null,"porporcao":{"kcal":0,"p":0,"c":0,"f":0,"fib":0} ou null,"legivel":true}
Use ponto decimal. "p" = proteínas, "c" = carboidratos totais, "f" = gorduras totais, "fib" = fibra alimentar. Se uma coluna não existir, use null nela. Se não for uma tabela nutricional legível, "legivel": false.`, { images: [img], modelTier: 'default', maxTokens: 1000 });
    const m = String(r && r.text || '').match(/\{[\s\S]*\}/); let j = null; try { j = m ? JSON.parse(m[0]) : null; } catch (e) { j = null; }
    if (!j || j.legivel === false) throw { message: 'Não consegui ler a tabela. Tire a foto de frente, com boa luz, só da tabela' };
    const port = +j.porcao_g > 0 ? +j.porcao_g : null;
    let per = j.por100 && !isNaN(+j.por100.kcal) && j.por100.kcal !== null ? j.por100 : null;
    if (!per && j.porporcao && port) { const k = 100 / port; per = {}; ['kcal', 'p', 'c', 'f', 'fib'].forEach(x => { per[x] = (+j.porporcao[x] || 0) * k; }); }
    if (!per) throw { message: 'Faltou a porção ou os valores na foto. Digite os valores da tabela' };
    const r1 = v => Math.round((+v || 0) * 10) / 10;
    return { nome: j.nome ? String(j.nome).slice(0, 60) : '', kcal: Math.round(+per.kcal || 0), p: r1(per.p), c: r1(per.c), f: r1(per.f), fib: r1(per.fib), porcao: port, medida: j.medida ? String(j.medida).slice(0, 40) : '', src: 'Rótulo (lido por foto — confira)' };
  };

  /* ================= TELA "PRODUTO": código / rótulo → salvar → quanto comer ================= */
  A.scanSheet = ctx => {
    ui.scanCtx = typeof ctx === 'object' && ctx ? ctx : (ui.subCtx && ctx === 'sub' ? { mode: 'sub', mid: ui.subCtx.mid, idx: ui.subCtx.idx } : { mode: 'diary' });
    PV.form = { _scan: 1, bc: '' };
    PV.sheet('Produto pelo código ou rótulo', `<p class="sm mut">Fotografe o <b>código de barras</b>: se o produto já estiver salvo (ou na base aberta de alimentos), o app já mostra quanto comer. Se for novo, fotografe a <b>tabela nutricional</b> e o app cadastra sozinho.</p>
<div class="grid2 mt"><label class="btn pri" style="cursor:pointer">${ic('grid', 18)} Código de barras<input type="file" accept="image/*" capture="environment" data-c="scanBarcode" style="display:none"></label><label class="btn" style="cursor:pointer">${ic('camera', 18)} Tabela nutricional<input type="file" accept="image/*" capture="environment" data-c="scanLabel" style="display:none"></label></div>
<div class="row gap2 mt"><input class="in f1" style="margin:0" inputmode="numeric" placeholder="ou digite o código (EAN)" data-c="scanCode" aria-label="Código de barras"><button class="btn" data-a="scanCodeGo">Buscar</button></div>
<div id="scanBox" class="mt"></div>
${(core().customFoods || []).filter(f => f.bc).length ? `<p class="xs mut b mt">PRODUTOS SALVOS</p>${core().customFoods.filter(f => f.bc).slice(-8).reverse().map(f => `<button class="li" style="width:100%;text-align:left" data-a="productOpen" data-v="${esc(f.id)}"><div class="f1"><div class="t sm">${esc(f.n)}</div><div class="s">${esc(f.bc)} · 100 g: ${fmt(f.kcal)} kcal</div></div>${ic('right', 16)}</button>`).join('')}` : ''}`, { tall: true });
  };
  const box = h => { const b = PV.$('#scanBox'); if (b) b.innerHTML = h; };
  const wait = t => box(`<div class="empty">${esc(t)}</div>`);
  C.scanCode = v => { PV.form.bc = String(v).replace(/\D/g, ''); };
  A.scanCodeGo = () => PV.findCode(PV.form.bc);
  C.scanBarcode = async (v, el) => {
    const f = el.files && el.files[0]; el.value = ''; if (!f) return;
    wait('Lendo o código de barras…');
    try {
      const code = await PV.decodeBarcode(f);
      if (!code) { box(`<div class="banner">${ic('info')}<div class="sm">Não consegui ler o código nesta foto. Aproxime, deixe as barras retas e nítidas, ou digite os números de baixo do código.</div></div>`); return; }
      const inp = PV.$('[data-c="scanCode"]'); if (inp) inp.value = code; PV.form.bc = code;
      PV.findCode(code);
    } catch (e) { box(`<div class="empty">${esc(e.message || 'Falha ao ler')}</div>`); }
  };
  PV.findCode = async code => {
    code = String(code || '').replace(/\D/g, '');
    if (code.length < 6) { PV.toast('Código inválido', 'bad'); return; }
    if (!PV.validEAN(code)) PV.toast('O dígito verificador não confere: confira o número', 'bad');
    const have = PV.productByCode(code);
    if (have) { box(PV.productCard(have.id)); return; }
    wait(`Código ${code}: procurando o produto…`);
    const off = await PV.offLookup(code);
    if (off) { PV.form.bc = code; PV.labelForm(Object.assign(off, { bc: code })); return; }
    box(`<div class="banner">${ic('info')}<div class="sm"><b>Código ${esc(code)}</b> ainda não está salvo${St.inClaude ? '' : ' nem na base aberta'}. Fotografe a <b>tabela nutricional</b> desse produto: o app lê, cadastra com esse código e, da próxima vez, é só fotografar o código.</div></div>
<div class="grid2 mt"><label class="btn pri" style="cursor:pointer">${ic('camera', 18)} Foto da tabela<input type="file" accept="image/*" capture="environment" data-c="scanLabel" style="display:none"></label><button class="btn" data-a="labelManual">Digitar valores</button></div>`);
  };
  C.scanLabel = async (v, el) => {
    const f = el.files && el.files[0]; el.value = ''; if (!f) return;
    if (!core().settings.aiExamOk && !core().settings.aiLabelOk) { St.mut('core', c => { c.settings.aiLabelOk = true; }); }
    wait('Lendo a tabela nutricional…');
    try { const r = await PV.readLabel(f); PV.labelForm(Object.assign(r, { bc: PV.form.bc || '' })); }
    catch (e) { box(`<div class="empty">${esc(e.message || 'Falha na leitura')}.</div><button class="btn w mt" data-a="labelManual">Digitar valores da tabela</button>`); }
  };
  A.labelManual = () => PV.labelForm({ nome: '', kcal: '', p: '', c: '', f: '', fib: '', porcao: '', bc: PV.form.bc || '', src: 'Rótulo informado' });
  /* Confere e salva o produto (valores por 100 g) */
  PV.labelForm = r => {
    PV.form = Object.assign({ _scan: 1 }, { ln: r.nome || '', lk: r.kcal, lp: r.p, lc: r.c, lf: r.f, lfib: r.fib, lport: r.porcao || '', lmed: r.medida || '', bc: r.bc || '', lsrc: r.src || 'Rótulo informado', lpr: '' });
    const f = PV.form;
    box(`<div class="card" style="border-color:var(--acc)"><h3>Confira e salve</h3><p class="xs mut">${esc(f.lsrc)}${f.bc ? ' · código ' + esc(f.bc) : ''}. Valores <b>por 100 g</b> (ou 100 ml).</p>
<div class="fgrid mt"><div class="full">${PV.fi('ln', 'Nome do produto', f.ln, 'text', 'placeholder="ex.: Pão de forma integral"')}</div>${PV.fi('lk', 'kcal / 100 g', f.lk, 'number', 'inputmode="decimal"')}${PV.fi('lp', 'Proteína / 100 g', f.lp, 'number', 'inputmode="decimal"')}${PV.fi('lc', 'Carboidrato / 100 g', f.lc, 'number', 'inputmode="decimal"')}${PV.fi('lf', 'Gordura / 100 g', f.lf, 'number', 'inputmode="decimal"')}${PV.fi('lfib', 'Fibra / 100 g', f.lfib, 'number', 'inputmode="decimal"')}${PV.fi('lport', 'Porção do rótulo (g)', f.lport, 'number', 'inputmode="decimal"')}${PV.fi('lpr', 'Preço R$/kg (opcional)', f.lpr, 'number', 'inputmode="decimal"')}${PV.fi('lmed', 'Medida caseira', f.lmed, 'text', 'placeholder="ex.: 2 fatias"')}</div>
<button class="btn pri w mt" data-a="labelSave">${ic('check', 16)} Salvar produto e ver quanto comer</button></div>`);
  };
  A.labelSave = () => {
    const f = PV.form, n = k => +String(f[k] == null ? '' : f[k]).replace(',', '.');
    const v = { kcal: n('lk'), p: n('lp') || 0, c: n('lc') || 0, f: n('lf') || 0, fib: n('lfib') || 0 };
    if (!String(f.ln || '').trim()) { PV.toast('Dê um nome ao produto', 'bad'); return; }
    if (isNaN(v.kcal) || v.kcal < 0 || v.kcal > 950 || [v.p, v.c, v.f, v.fib].some(x => isNaN(x) || x < 0)) { PV.toast('Confira os valores por 100 g', 'bad'); return; }
    if (v.p + v.c + v.f > 100.5) { PV.toast('Proteína + carbo + gordura passam de 100 g: os valores parecem ser da porção, não de 100 g', 'bad'); return; }
    const port = n('lport') > 0 ? n('lport') : null, id = 'c_' + PV.uid();
    St.mut('core', c => {
      c.customFoods = c.customFoods || [];
      const old = f.bc ? c.customFoods.findIndex(x => x.bc === f.bc) : -1;
      const rec = { id: old >= 0 ? c.customFoods[old].id : id, n: String(f.ln).trim().slice(0, 60), grp: 'custom', kcal: v.kcal, p: v.p, c: v.c, f: v.f, fib: v.fib, hm: port ? [f.lmed ? String(f.lmed).slice(0, 30) : 'porção', port] : null, pr: n('lpr') > 0 ? n('lpr') : 0, src: f.lsrc || 'Rótulo informado', ez: 1, step: 5, bc: f.bc || undefined, port: port || undefined };
      if (old >= 0) c.customFoods[old] = rec; else c.customFoods.push(rec);
    });
    const p = f.bc ? PV.productByCode(f.bc) : (core().customFoods || []).slice(-1)[0];
    PV.toast('Produto salvo'); box(PV.productCard(p.id));
  };
  A.productOpen = id => box(PV.productCard(id));

  /* Quanto do produto cabe no que falta hoje (sem passar calorias, carbo e gordura; proteína pode sobrar um pouco) */
  PV.howMuch = (fid, date) => {
    const F = PV.F(), f = F[fid]; if (!f) return null;
    date = date || PV.vday();
    const t = PV.targets(), c = PV.consumed(date), day = St.day(date), now = PV.now();
    const left = PV.plan(date).meals.filter(m => !(day.done || {})[m.id] && !(date < today()) && m.t >= now);
    const plan = left.reduce((a, m) => S.add(a, m.tot), S.zero());
    const free = { kcal: t.kcal - c.kcal - plan.kcal, p: t.p - c.p - plan.p, c: t.c - c.c - plan.c, f: t.f - c.f - plan.f };
    const room = { kcal: t.kcal - c.kcal, c: t.c - c.c, f: t.f - c.f };
    const per = k => (f[k] || 0) / 100;
    const lim = (r, k, tol) => (per(k) > 0 ? Math.max(0, (r[k] + tol) / per(k)) : Infinity);
    const gFree = Math.min(lim(free, 'kcal', 30), lim(free, 'c', 5), lim(free, 'f', 3));
    const gDay = Math.min(lim(room, 'kcal', 30), lim(room, 'c', 5), lim(room, 'f', 3));
    const why = g => { const a = [['kcal', lim(room, 'kcal', 30)], ['c', lim(room, 'c', 5)], ['f', lim(room, 'f', 3)]].sort((x, y) => x[1] - y[1])[0][0]; return a === 'kcal' ? 'calorias' : a === 'c' ? 'carboidratos' : 'gorduras'; };
    const step = f.port && f.port >= 10 ? f.port / 2 : 5, rnd = g => (isFinite(g) ? Math.floor(g / step) * step : 0);
    return { free: rnd(Math.min(gFree, 600)), day: rnd(Math.min(gDay, 1000)), by: why(), port: f.port || (f.hm ? f.hm[1] : null), left: left.length };
  };
  /* Gramas equivalentes ao item do plano (pelo macro principal do item que sai) */
  PV.equivGrams = (oldF, oldG, nf) => {
    let k = oldF.grp === 'prot' || (oldF.p * 4 > oldF.kcal * 0.45) ? 'p' : oldF.grp === 'gord' || (oldF.f * 9 > oldF.kcal * 0.55) ? 'f' : (oldF.c * 4 > oldF.kcal * 0.5) ? 'c' : 'kcal';
    // o produto precisa ser fonte do mesmo nutriente; senão a troca é por calorias (e o resto da refeição compensa)
    const share = x => (nf.kcal > 0 ? ({ p: 4, c: 4, f: 9 }[x] || 0) * (nf[x] || 0) / nf.kcal : 0);
    const weak = k !== 'kcal' && share(k) < 0.25; if (weak) k = 'kcal';
    const target = (oldF[k] || 0) * oldG / 100, per = (nf[k] || 0) / 100;
    let g = per > 0 ? target / per : (oldF.kcal * oldG / 100) / Math.max(0.01, nf.kcal / 100);
    if (!isFinite(g) || g <= 0) g = oldG;
    g = Math.min(g, Math.max(oldG * 2.5, 60));
    return { g: Math.max(5, Math.round(g / 5) * 5), k, weak };
  };
  PV.productCard = id => {
    const F = PV.F(), f = F[id]; if (!f) return '<div class="empty">Produto não encontrado.</div>';
    const hm = PV.howMuch(id), por = f.port ? S.mac(f, f.port) : null, ctx = ui.scanCtx || { mode: 'diary' };
    const portTxt = g => (f.port ? ` (≈ ${fmt(g / f.port, 1)} porção${g / f.port >= 2 ? 'ões' : ''} de ${fmt(f.port)} g)` : f.hm ? ` (≈ ${fmt(g / f.hm[1], 1)} ${esc(f.hm[0])})` : '');
    let sub = '';
    if (ctx.mode === 'sub') {
      const m = PV.plan(PV.vday()).meals.find(x => x.id === ctx.mid), it = m && m.items[ctx.idx];
      if (it) { const eq = PV.equivGrams(F[it.f], it.g, f); sub = `<div class="tile mt" style="border-color:var(--acc)"><p class="xs mut">No lugar de ${esc(F[it.f].n)} (${Math.round(it.g)} g)</p><p class="sm mt2">Equivale a <b>${eq.g} g</b>${portTxt(eq.g)}, pela ${eq.k === 'p' ? 'proteína' : eq.k === 'c' ? 'quantidade de carboidrato' : eq.k === 'f' ? 'gordura' : 'caloria'}.</p>${eq.weak ? `<p class="xs mt2" style="color:var(--warn)">Atenção: ${esc(f.n)} não é fonte do mesmo nutriente que ${esc(F[it.f].n)}. A troca é feita por calorias e o app ajusta o resto da refeição para não faltar ${esc(F[it.f].grp === 'prot' ? 'proteína' : 'nutriente')}.</p>` : ''}<button class="btn pri w mt2" data-a="productSub" data-v="${esc(id)}|${eq.g}">${ic('swap', 16)} Trocar com ${eq.g} g e ajustar a refeição</button></div>`; }
    }
    return `<div class="card glow"><div class="row sb"><b>${esc(f.n)}</b><button class="ib s" data-a="productEdit" data-v="${esc(id)}" aria-label="Editar">${ic('edit', 14)}</button></div><p class="xs mut">${f.bc ? 'Código ' + esc(f.bc) + ' · ' : ''}${esc(f.src || '')}</p>
<p class="xs mt2">100 g: ${fmt(f.kcal)} kcal · P ${fmt(f.p, 1)} · C ${fmt(f.c, 1)} · G ${fmt(f.f, 1)}${por ? `<br>1 porção (${fmt(f.port)} g): ${fmt(por.kcal)} kcal · P ${fmt(por.p, 1)} · C ${fmt(por.c, 1)} · G ${fmt(por.f, 1)}` : ''}</p>
${sub}
<p class="xs mut b mt">QUANTO COMER HOJE</p>
${hm.free > 0 ? `<p class="sm mt2">Sem mexer no resto do cardápio: até <b>${hm.free} g</b>${portTxt(hm.free)}.</p>` : `<p class="sm mt2">O que falta do seu cardápio de hoje já ocupa o espaço: para encaixar este produto, troque-o por um item do plano (abaixo) ou use a quantidade "no lugar de outra coisa".</p>`}
${hm.day > hm.free ? `<p class="xs mut mt2">Contando com o que ainda vai comer do plano, o máximo do dia é ${hm.day} g (limite: ${esc(hm.by)}). Acima de ${hm.free} g, o app recalcula as próximas refeições.</p>` : ''}
<div class="row gap2 mt2 wrap">${[hm.free > 0 ? hm.free : null, f.port || null].filter((x, i, a) => x && a.indexOf(x) === i).map(g => `<button class="btn sm ${g === hm.free ? 'pri' : ''}" data-a="productLog" data-v="${esc(id)}|${g}">${ic('plus', 14)} Registrar ${fmt(g)} g</button>`).join('')}<button class="btn sm" data-a="qtySheet" data-v="${esc(id)}">Outra quantidade</button></div>
${ctx.mode !== 'sub' ? `<button class="btn ghost w mt2" data-a="productPlan" data-v="${esc(id)}">${ic('swap', 15)} Usar no lugar de um alimento do cardápio</button>` : ''}</div>`;
  };
  A.productLog = v => {
    const [id, g] = v.split('|');
    St.mutDay(PV.vday(), day => { day.log = day.log || []; day.log.push({ id: PV.uid(), meal: PV.nearestMeal(), f: id, g: +g, t: PV.now() }); });
    PV.closeSheet(); PV.toast(`Registrado: ${g} g. O resto do dia foi recalculado.`); PV.render();
  };
  A.productEdit = id => { const f = PV.F()[id]; if (!f) return; PV.labelForm({ nome: f.n, kcal: f.kcal, p: f.p, c: f.c, f: f.f, fib: f.fib, porcao: f.port || (f.hm ? f.hm[1] : ''), medida: f.hm ? f.hm[0] : '', bc: f.bc || '', src: f.src }); };
  A.productSub = v => {
    const [id, g] = v.split('|'), ctx = ui.scanCtx; if (!ctx || ctx.mode !== 'sub') return;
    ui.subCtx = { mid: ctx.mid, idx: ctx.idx }; PV.closeSheet(); setTimeout(() => A.pickSub(id + '|' + g), 60);
  };
  /* Escolher qual item do cardápio de hoje o produto substitui */
  A.productPlan = id => {
    const pl = PV.plan(PV.vday()), F = PV.F(), day = St.day(PV.vday());
    const meals = pl.meals.filter(m => !(day.done || {})[m.id]);
    box(`<div class="card"><h3>Trocar qual alimento?</h3><p class="xs mut">O app calcula a quantidade equivalente de ${esc(F[id].n)} e reajusta a refeição.</p>${meals.map(m => `<p class="xs mut b mt">${esc(m.n.toUpperCase())} · ${esc(m.t)}</p>${m.items.map((it, i) => it.sup ? '' : `<button class="li" style="width:100%;text-align:left" data-a="productPlanPick" data-v="${esc(id)}|${esc(m.id)}|${i}"><div class="f1"><div class="t sm">${esc(F[it.f].n)}</div><div class="s">${Math.round(it.g)} g → ${PV.equivGrams(F[it.f], it.g, F[id]).g} g do produto</div></div>${ic('swap', 16)}</button>`).join('')}`).join('') || '<p class="sm mut mt2">Todas as refeições de hoje já foram feitas.</p>'}</div>`);
  };
  A.productPlanPick = v => {
    const [id, mid, idx] = v.split('|'), F = PV.F(), m = PV.plan(PV.vday()).meals.find(x => x.id === mid); if (!m) return;
    const it = m.items[+idx], eq = PV.equivGrams(F[it.f], it.g, F[id]);
    ui.subCtx = { mid, idx: +idx }; PV.closeSheet(); setTimeout(() => A.pickSub(id + '|' + eq.g), 60);
  };

  /* ================= EXPORTAR PDF (jsPDF, gerado no próprio aparelho) ================= */
  PV.loadJsPDF = async () => { if (!(window.jspdf && window.jspdf.jsPDF)) await PV.loadScript('js/vendor/jspdf.umd.min.js'); if (!(window.jspdf && window.jspdf.jsPDF)) throw new Error('gerador de PDF indisponível'); return window.jspdf.jsPDF; };
  const pdfSafe = s => String(s == null ? '' : s).replace(/[→⇒]/g, '->').replace(/[≈]/g, '~').replace(/[✓✔]/g, 'ok').replace(/[▲]/g, '+').replace(/[▼]/g, '-').replace(/[−]/g, '-').replace(/[\u{1F000}-\u{1FFFF}☀-➿️]/gu, '').replace(/\*\*/g, '');
  /* blocks: [{h:'Título'} | {p:'texto'} | {li:'item'} | {kv:[['rótulo','valor'],...]} | {dot:'ok|att|bad', t:'texto', s:'sub'}] */
  PV.makePDF = async (title, sub, blocks) => {
    const JsPDF = await PV.loadJsPDF(), doc = new JsPDF({ unit: 'mm', format: 'a4' });
    const W = 210, M = 16, CW = W - 2 * M; let y = 0;
    const COLS = { ok: [46, 179, 125], att: [232, 168, 56], bad: [226, 87, 87] };
    const head = () => { doc.setFillColor(17, 20, 24); doc.rect(0, 0, W, 26, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(pdfSafe(title), M, 12); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(170, 220, 200); doc.text(pdfSafe(sub), M, 19); doc.setTextColor(30); y = 36; };
    const need = h => { if (y + h > 282) { doc.addPage(); head(); } };
    head();
    blocks.forEach(b => {
      if (b.h) { need(14); y += 2; doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); doc.setTextColor(20, 120, 90); doc.text(pdfSafe(b.h), M, y); y += 2; doc.setDrawColor(210); doc.line(M, y, W - M, y); y += 6; doc.setTextColor(30); return; }
      if (b.kv) { doc.setFontSize(10); b.kv.forEach(([k, v]) => { const ls = doc.splitTextToSize(pdfSafe(v), CW * 0.55); need(ls.length * 4.6 + 1.5); doc.setFont('helvetica', 'normal'); doc.setTextColor(90); doc.text(pdfSafe(k), M, y); doc.setTextColor(25); doc.setFont('helvetica', 'bold'); doc.text(ls, W - M, y, { align: 'right' }); y += ls.length * 4.6 + 1.5; }); y += 1; return; }
      if (b.dot) { doc.setFontSize(10); const ls = doc.splitTextToSize(pdfSafe(b.t), CW - 8), ss = b.s ? doc.splitTextToSize(pdfSafe(b.s), CW - 8) : []; need((ls.length + ss.length) * 4.5 + 2.5); const c = COLS[b.dot] || [150, 150, 150]; doc.setFillColor(c[0], c[1], c[2]); doc.circle(M + 2, y - 1.3, 1.7, 'F'); doc.setFont('helvetica', 'bold'); doc.setTextColor(25); doc.text(ls, M + 7, y); y += ls.length * 4.5; if (ss.length) { doc.setFont('helvetica', 'normal'); doc.setTextColor(95); doc.setFontSize(9); doc.text(ss, M + 7, y); y += ss.length * 4.2; } y += 2.5; return; }
      const txt = pdfSafe(b.p || b.li || ''), ind = b.li ? 5 : 0;
      doc.setFont('helvetica', b.b ? 'bold' : 'normal'); doc.setFontSize(b.small ? 8.5 : 10); doc.setTextColor(b.small ? 110 : 35);
      const ls = doc.splitTextToSize(txt, CW - ind); need(ls.length * 4.6 + 2);
      if (b.li) doc.text('•', M + 1, y);
      doc.text(ls, M + ind, y); y += ls.length * (b.small ? 4 : 4.6) + 2;
    });
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(140); doc.text(`PV FIT AI · gerado em ${PV.dShort(today())} · página ${i} de ${n}`, W / 2, 291, { align: 'center' }); }
    return doc.output('blob');
  };
  PV.savePDF = async (name, title, sub, blocks) => {
    PV.toast('Gerando o PDF…');
    try { const blob = await PV.makePDF(title, sub, blocks); await PV.download(name, blob, 'application/pdf'); }
    catch (e) { PV.toast('Não foi possível gerar o PDF: ' + (e.message || e), 'bad'); }
  };
  /* Relatório (diário/semanal/mensal) como PDF: usa o mesmo texto do "Copiar relatório" */
  A.exportPDF = () => {
    const txt = PV._repText || '';
    if (!txt) { PV.toast('Abra um relatório primeiro', 'bad'); return; }
    const lines = txt.split('\n'), title = lines[0] || 'Relatório', blocks = [];
    lines.slice(1).forEach(l => { const t = l.trim(); if (!t) return; if (/^[A-ZÁÉÍÓÚÂÊÔÃÕÇ][^a-z]*:?$/.test(t) || /^#+\s/.test(t) || /:$/.test(t)) blocks.push({ h: t.replace(/^#+\s*/, '').replace(/:$/, '') }); else if (/^[-•·]\s/.test(t)) blocks.push({ li: t.replace(/^[-•·]\s*/, '') }); else blocks.push({ p: t }); });
    PV.savePDF('pvfit-relatorio-' + today() + '.pdf', title, (prof().name || '') + ' · ' + PV.dLong(today()), blocks);
  };
  const prof = () => core().profile || {};
  /* Central Saúde em PDF (modelo do relatório: grupos, bolinhas, para que serve, o que fazer) */
  A.healthPDF = () => {
    const g = PV.healthDigest(), h = g.h; if (!h.items.length) { PV.toast('Registre um exame primeiro', 'bad'); return; }
    const val = i => (i.lab.kind === 'qual' ? (i.lab.opts[i.v] || {}).l || i.v : String(i.v).replace('.', ',') + (i.lab.unit ? ' ' + i.lab.unit : ''));
    const bl = [{ h: 'Resumo' }, { kv: [['Bom', String(h.count.ok)], ['Atenção', String(h.count.att)], ['Fora do normal', String(h.count.bad)]] }, { p: 'Bom = dentro do normal, é só manter. Atenção = no limite ou um pouco fora com explicação provável. Fora do normal = não quer dizer que é grave, mas precisa de avaliação médica.', small: true }];
    g.groups.forEach(grp => { bl.push({ h: grp }); g.byG(grp).forEach(i => bl.push({ dot: i.ev.s, t: `${i.lab.n}: ${val(i)}  (normal: ${S.labNorm(i.id, g.sx, i.ref)})`, s: i.lab.what + (i.ev.s !== 'ok' || i.ev.improve ? ' — O que fazer: ' + (i.ev.food || i.ev.how) : '') })); });
    if (g.doctor.length) { bl.push({ h: 'Levar ao médico' }); g.doctor.forEach(i => bl.push({ li: `${i.lab.n} ${val(i)} — ${i.ev.l}` })); }
    if (g.habit.length) { bl.push({ h: 'Melhorar com hábitos' }); g.habit.forEach(i => bl.push({ li: `${i.lab.n}: ${(i.ev.food || i.ev.how)}` })); }
    bl.push({ p: D.LAB_MED, small: true });
    PV.savePDF('pvfit-central-saude-' + today() + '.pdf', 'Central Saúde — meus exames', (prof().name || '') + ' · relatório gerado pelo PV FIT AI', bl);
  };
  /* Treino atual em PDF (para levar impresso ou mandar a alguém) */
  A.programPDF = () => {
    const pr = PV.program(), bl = [{ p: `Divisão: ${(D.SPLITS[pr.split] || {}).n || 'Personalizada'} · Foco: ${PV.focusName()}` }];
    pr.order.forEach(k => { const d = pr.days[k]; bl.push({ h: `${d.n} — ${d.f}` }); d.ex.forEach(e => { const x = D.EX[e[0]]; if (x) bl.push({ li: `${x.n}: ${e[1]} x ${e[2]} · descanso ${e[3]} s · RIR ${e[4]}${e[6] && D.TECH[e[6]] ? ' · ' + D.TECH[e[6]].n : ''}` }); }); });
    PV.savePDF('pvfit-treino-' + today() + '.pdf', 'Meu treino', (prof().name || '') + ' · PV FIT AI', bl);
  };
  /* Cardápio do dia em PDF */
  A.planPDF = () => {
    const pl = PV.plan(PV.vday()), F = PV.F(), t = PV.targets(), bl = [{ kv: [['Calorias', fmt(t.kcal) + ' kcal'], ['Proteína', t.p + ' g'], ['Carboidratos', t.c + ' g'], ['Gorduras', t.f + ' g']] }];
    pl.meals.forEach(m => { bl.push({ h: `${m.n} · ${m.t}` }); m.items.forEach(it => { const q = S.qty(F[it.f], it.g); bl.push({ li: `${F[it.f].n}: ${Math.round(it.g)} ${F[it.f].unit || 'g'}${q.hm ? ' (' + q.hm + ')' : ''}` }); }); bl.push({ p: `${fmt(m.tot.kcal)} kcal · P ${fmt(m.tot.p)} · C ${fmt(m.tot.c)} · G ${fmt(m.tot.f)}`, small: true }); });
    PV.savePDF('pvfit-cardapio-' + PV.vday() + '.pdf', 'Cardápio do dia', PV.dLong(PV.vday()), bl);
  };

  /* ================= APPLE SAÚDE pelo app Atalhos (sem app nativo) ================= */
  /* O atalho junta os dados do Saúde num texto do tipo "peso=72,4;sono=7,2;passos=8500;kcal=520;fc=58" e copia.
     No app: "Colar do Apple Saúde". Funciona em qualquer iPhone, sem servidor e sem expor dados. */
  PV.parseHealthText = (txt, date) => {
    const out = { d: date || today() }, s = String(txt || '').toLowerCase().replace(/\s+/g, ' ');
    // número brasileiro: "8.500" = 8500, "72,4" = 72.4, "1.234,5" = 1234.5, "72.4" = 72.4
    const toN = t => { t = String(t).replace(/[.,]$/, ''); if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) return +t.replace(/\./g, '').replace(',', '.'); return +t.replace(',', '.'); };
    const num = re => { const m = s.match(re); return m ? toN(m[1]) : null; };
    const dm = s.match(/data\s*[=:]\s*(\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})/); if (dm) out.d = dm[1].includes('/') ? dm[1].split('/').reverse().join('-') : dm[1];
    const w = num(/peso\s*[=:]\s*([\d.,]+)/), sl = num(/sono\s*[=:]\s*([\d.,]+)/), st = num(/passos\s*[=:]\s*([\d.,]+)/), kc = num(/(?:kcal|energia(?: ativa)?|ativas?)\s*[=:]\s*([\d.,]+)/), hr = num(/(?:fc|fc_repouso|frequencia|frequência)\s*[=:]\s*([\d.,]+)/);
    if (w != null && w >= 30 && w <= 300) out.peso = Math.round(w * 10) / 10;
    if (sl != null) { const h = sl > 24 ? sl / 60 : sl; if (h > 0 && h <= 16) out.sono = Math.round(h * 10) / 10; }
    if (st != null && st >= 0 && st < 100000) out.passos = Math.round(st);
    if (kc != null && kc >= 0 && kc < 6000) out.kcal = Math.round(kc);
    if (hr != null && hr >= 30 && hr <= 120) out.fc = Math.round(hr);
    return out;
  };
  A.hkSheet = () => {
    PV.form = { hk: '' };
    PV.sheet('Apple Saúde e Apple Watch', `<p class="sm">O iPhone só deixa apps nativos lerem o Saúde direto. Para não depender disso, use um <b>atalho</b> (app Atalhos, já vem no iPhone) que copia seus dados do dia e você cola aqui. Leva 10 segundos por dia.</p>
<div class="mt">${PV.fi('hk', 'Cole aqui o texto do atalho', '', 'text', 'placeholder="peso=72,4;sono=7,2;passos=8500;kcal=520;fc=58"')}</div>
<div class="row gap2 mt"><button class="btn f1" data-a="hkPaste">${ic('copy', 15)} Colar</button><button class="btn pri f1" data-a="hkImport">${ic('check', 15)} Importar</button></div>
<div id="hkRes" class="mt"></div>
<h3 class="mt">Como criar o atalho (uma vez só)</h3><ol class="sm mt2" style="padding-left:18px;line-height:1.55"><li>Abra o app <b>Atalhos</b> → <b>+</b> → nome “PV FIT Saúde”.</li><li>Adicione <b>Buscar Amostras de Saúde</b>: Peso, mais recente, limite 1.</li><li>Adicione <b>Buscar Amostras de Saúde</b>: Análise do Sono (ou “Horas de sono”), de ontem para hoje. Depois <b>Calcular estatísticas → Soma</b> (em horas).</li><li>Repita para <b>Passos</b> (hoje, soma), <b>Energia Ativa</b> (hoje, soma) e <b>Frequência Cardíaca em Repouso</b> (mais recente).</li><li>Adicione <b>Texto</b>: <code>peso=[Peso];sono=[Sono];passos=[Passos];kcal=[Energia];fc=[FC]</code> (toque em cada variável para inseri-la).</li><li>Adicione <b>Copiar para Área de Transferência</b>. Opcional: <b>Abrir URL</b> com o link do app.</li><li>Em <b>Automação</b>, crie “Ao acordar” ou “todo dia às 8h” → executar o atalho.</li></ol>
<p class="note mt2">O que entra: peso vai para Evolução; sono para Sono e recuperação; passos, energia ativa e FC de repouso ficam no dia e entram no índice e no AI Coach. Nada sai do seu aparelho além da sua conta.</p>`, { tall: true });
  };
  A.hkPaste = async () => { try { const t = await navigator.clipboard.readText(); const i = PV.$('[data-k="hk"]'); if (i) i.value = t; PV.form.hk = t; A.hkImport(); } catch (e) { PV.toast('Toque e segure no campo e escolha "Colar"', 'bad'); } };
  A.hkImport = () => {
    const i = PV.$('[data-k="hk"]'); const txt = (i && i.value) || PV.form.hk || '';
    const r = PV.parseHealthText(txt, PV.vday()); const got = ['peso', 'sono', 'passos', 'kcal', 'fc'].filter(k => r[k] != null);
    const res = PV.$('#hkRes');
    if (!got.length) { if (res) res.innerHTML = '<div class="empty">Não encontrei dados. O texto deve ter “peso=…”, “sono=…”, “passos=…”, “kcal=…” ou “fc=…”.</div>'; return; }
    if (r.d > today()) r.d = today();
    if (r.peso != null) St.mut('body', b => { b.weights = (b.weights || []).filter(x => x.d !== r.d).concat({ d: r.d, kg: r.peso }).sort((a, c) => (a.d < c.d ? -1 : 1)); });
    St.mutDay(r.d, day => {
      if (r.sono != null) {
        // guarda também horário de dormir/acordar (acordar = o que já estava, ou 07:00) para gráficos e médias
        const rec = day.rec || {}, wake = rec.wake || '07:00', [wh, wm] = wake.split(':').map(Number), bm = ((wh * 60 + wm - Math.round(r.sono * 60)) % 1440 + 1440) % 1440;
        day.rec = Object.assign({}, rec, { sleepH: r.sono, wake, bed: String(Math.floor(bm / 60)).padStart(2, '0') + ':' + String(bm % 60).padStart(2, '0'), src: 'saude' });
      }
      day.hk = Object.assign({}, day.hk || {}, Object.fromEntries(['passos', 'kcal', 'fc'].filter(k => r[k] != null).map(k => [k, r[k]])), { at: Date.now() });
    });
    if (res) res.innerHTML = `<div class="banner">${ic('check')}<div class="sm">Importado em ${esc(PV.dShort(r.d))}: ${got.map(k => ({ peso: 'peso ' + fmt(r.peso, 1) + ' kg', sono: 'sono ' + fmt(r.sono, 1) + ' h', passos: fmt(r.passos) + ' passos', kcal: fmt(r.kcal) + ' kcal ativas', fc: 'FC repouso ' + r.fc })[k]).join(' · ')}.</div></div>`;
    PV.toast('Dados do Saúde importados');
  };
  PV.hkLine = date => { const h = St.day(date).hk; if (!h) return ''; return [h.passos != null ? fmt(h.passos) + ' passos' : '', h.kcal != null ? fmt(h.kcal) + ' kcal ativas' : '', h.fc != null ? 'FC repouso ' + h.fc : ''].filter(Boolean).join(' · '); };

  /* ================= ALARMES NO CALENDÁRIO (tocam com o app fechado) ================= */
  const pad = n => String(n).padStart(2, '0');
  const icsDay = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  A.planIcs = () => {
    const p = prof(), d0 = today().replace(/-/g, ''), ev = [], days = (p.trainDays || []).map(Number);
    const add = (uid, t, mins, sum, desc, rr) => { const [h, m] = String(t || '07:00').split(':').map(Number), e = h * 60 + m + mins; ev.push(['BEGIN:VEVENT', 'UID:' + uid + '@pvfit', 'DTSTAMP:' + d0 + 'T000000', 'DTSTART:' + d0 + 'T' + pad(h) + pad(m) + '00', 'DTEND:' + d0 + 'T' + pad(Math.floor(e / 60) % 24) + pad(e % 60) + '00', rr, 'SUMMARY:' + sum, 'DESCRIPTION:' + desc, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + sum, 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT'].join('\r\n')); };
    if (days.length && p.trainTime) add('pvfit-treino', p.trainTime, +p.sessionMin || 75, '🏋️ Treino (PV FIT AI)', 'Abra o app e inicie o treino do dia.', 'RRULE:FREQ=WEEKLY;BYDAY=' + days.map(x => icsDay[x]).join(','));
    PV.mealsCfg().filter(m => m.on).forEach(m => add('pvfit-ref-' + m.id, m.t, 15, '🍽️ ' + m.n + ' (PV FIT AI)', 'Veja no app o que comer e marque como feita.', 'RRULE:FREQ=DAILY'));
    if (!ev.length) { PV.toast('Defina dias/horário de treino ou refeições primeiro', 'bad'); return; }
    PV.download('pvfit-treino-e-refeicoes.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PV FIT AI//Rotina//PT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:PV FIT AI - Rotina'].concat(ev, ['END:VCALENDAR']).join('\r\n'), 'text/calendar');
  };

  /* ================= PÁGINA DE INTEGRAÇÕES (tudo com botão que funciona) ================= */
  P.integr = () => {
    const nsS = PV.notifState ? PV.notifState() : 'unsupported';
    const items = [
      ['Sincronização entre aparelhos', St.inClaude ? 'Ativa: seus dados ficam na sua conta Claude e aparecem no celular e no computador.' : St.hasSupabase ? 'Conta própria com Supabase: login por e-mail e dados privados por usuário.' : 'Configure o Supabase (gratuito) no arquivo config.js para ter login e sincronização. Sem ele, os dados ficam no aparelho.', St.mode === 'cloud', ''],
      ['AI Coach, leitura de laudo e rótulo', St.inClaude ? (PV.sample ? 'Ativo: usa a IA da sua conta Claude (pede seu consentimento na primeira vez).' : 'A IA do Claude não está disponível nesta sessão.') : PV.sample && PV.sample.provider === 'gemini' ? 'Ativo com a sua chave gratuita do Google Gemini (fica só neste aparelho).' : PV.sample ? 'Ativo pela função do servidor do site.' : 'Desligado. Ative grátis com uma chave do Google em seu nome: sem custo para você nem para ninguém. Sem IA, o Coach responde por regras e os exames são digitados.', !!PV.sample, `<div class="row gap2 wrap">${!St.inClaude ? `<button class="btn sm ${PV.sample ? '' : 'pri'}" data-a="geminiSheet">${ic('spark', 14)} ${PV.geminiKey() ? 'Chave do Google' : 'Ativar IA grátis'}</button>` : ''}<button class="btn sm" data-a="go" data-v="coach">Abrir o Coach</button></div>`],
      ['Código de barras e tabela nutricional', 'Fotografe o código de barras: produto já salvo aparece na hora com “quanto comer hoje”. Produto novo: fotografe a tabela nutricional, o app lê, cadastra com o código e calcula a quantidade que cabe na sua dieta (ou troca por um item do cardápio).', true, `<button class="btn sm pri" data-a="scanSheet">${ic('grid', 14)} Escanear produto</button>`],
      ['Ler exames em PDF ou foto', 'Na Central Saúde → “Ler laudo”: o app lê o texto de todas as páginas do PDF do laboratório (ou as fotos) e preenche os resultados para você conferir.', !!PV.sample, `<button class="btn sm" data-a="go" data-v="saude">${ic('flask', 14)} Central Saúde</button>`],
      ['Exportar PDF', 'Gera PDF no próprio aparelho: relatório do período, Central Saúde (exames), treino e cardápio do dia. Dados também em CSV e JSON.', true, `<div class="row gap2 wrap"><button class="btn sm" data-a="programPDF">${ic('dl', 14)} Treino</button><button class="btn sm" data-a="planPDF">${ic('dl', 14)} Cardápio</button><button class="btn sm" data-a="healthPDF">${ic('dl', 14)} Exames</button><button class="btn sm" data-a="go" data-v="relat">Relatórios</button></div>`],
      ['Lembretes e alarmes', `Água: som + aviso a cada intervalo até bater a meta (com o app aberto ou em segundo plano). Alarmes no Calendário do iPhone tocam mesmo com o app fechado: água, treino e refeições. ${nsS === 'granted' ? 'Notificações do sistema: permitidas.' : nsS === 'denied' ? 'Notificações do sistema bloqueadas nos Ajustes.' : ''} Push de servidor (sem calendário) exige o site próprio com servidor de notificações.`, true, `<div class="row gap2 wrap"><button class="btn sm" data-a="waterIcs">${ic('cal', 14)} Alarmes de água</button><button class="btn sm" data-a="planIcs">${ic('cal', 14)} Treino e refeições</button></div>`],
      ['Apple Saúde / Apple Watch', 'Por um atalho do app Atalhos: peso, sono, passos, energia ativa e FC de repouso entram no app com um toque (ou automático ao acordar). Leitura direta do HealthKit só seria possível com app nativo na App Store.', true, `<button class="btn sm" data-a="hkSheet">${ic('heart', 14)} Configurar e importar</button>`],
      ['Instalar no iPhone', 'Abra o endereço do app no Safari → Compartilhar → “Adicionar à Tela de Início”. Ele abre em tela cheia como um app' + (St.inClaude ? '.' : ', com ícone e funcionamento offline.'), true, ''],
      ['Fotos de evolução e anexos', 'Guardados apenas neste aparelho (privacidade). Não sincronizam entre aparelhos.', true, '']
    ];
    return PV.head('Integrações', 'Tudo o que o app conecta, e como usar') + items.map(x => `<div class="card"><div class="row sb"><b class="sm">${esc(x[0])}</b><span class="pill ${x[2] ? '' : 'n'}">${x[2] ? 'ativo' : 'configurar'}</span></div><p class="xs mut mt2">${esc(x[1])}</p>${x[3] ? `<div class="mt2">${x[3]}</div>` : ''}</div>`).join('');
  };

  /* ================= IA GRÁTIS NO SITE: chave do Google Gemini DA PRÓPRIA PESSOA =================
     Para quem não usa o Claude. A chave fica só neste aparelho (não vai para a conta nem para o servidor),
     as chamadas vão direto do celular ao Google e não consomem créditos do dono do app. */
  const GKEY = 'pvfit-gemini-key', GMODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-2.5-flash'];
  PV.geminiKey = () => { try { return localStorage.getItem(GKEY) || ''; } catch (e) { return ''; } };
  const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(b); });
  PV.geminiSampler = key => {
    const f = async (input, opts) => {
      opts = opts || {};
      const msgs = typeof input === 'string' ? [{ role: 'user', content: input }] : input.map(m => ({ role: m.role, content: m.content }));
      const contents = msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: typeof m.content === 'string' ? m.content : (m.content || []).filter(x => x.type === 'text').map(x => x.text).join('\n') }] }));
      const last = contents[contents.length - 1];
      for (const b of opts.images || []) last.parts.unshift({ inline_data: { mime_type: b.type || 'image/jpeg', data: await b64(b) } });
      for (const b of opts.docs || []) last.parts.unshift({ inline_data: { mime_type: 'application/pdf', data: await b64(b) } });
      // modelos 3.x "pensam" antes de responder: folga extra de tokens para a resposta não sair cortada
      const want = Math.min(8192, Math.max(1500, opts.maxTokens || 2000));
      const bodyFor = (model, think) => JSON.stringify({ contents, generationConfig: Object.assign({ maxOutputTokens: /^gemini-2\./.test(model) ? want : Math.min(16384, want + 4096), temperature: 0.4 }, think && /^gemini-2\./.test(model) ? { thinkingConfig: { thinkingBudget: 0 } } : {}) });
      let lastErr = null;
      const models = PV._gModel ? [PV._gModel].concat(GMODELS.filter(m => m !== PV._gModel)) : GMODELS;
      for (const model of models) {
        const body = bodyFor(model, true);
        let r, j;
        try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body }); j = await r.json().catch(() => ({})); }
        catch (e) { lastErr = { code: 'unavailable', message: 'Sem conexão com a IA do Google (' + ((e && e.message) || 'rede') + ')' }; continue; }
        if (r.ok) {
          PV._gModel = model;
          const text = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(x => x.text || '').join('');
          if (!text && j.promptFeedback && j.promptFeedback.blockReason) throw { code: 'unavailable', message: 'A IA recusou este conteúdo' };
          if (opts.onText) opts.onText({ text, delta: text });
          return { text, truncated: false };
        }
        const msg = (j.error && j.error.message) || '';
        if (r.status === 404 || /no longer available|not found|not supported|deprecated/i.test(msg)) { lastErr = { code: 'unavailable', message: 'Google: ' + msg }; continue; }
        if ((r.status === 400 && /api key|api_key/i.test(msg)) || r.status === 401 || r.status === 403) throw { code: 'not_granted', message: 'O Google recusou a chave: ' + (msg || 'inválida ou sem permissão') };
        if (r.status === 429) { lastErr = { code: 'rate_limited', message: 'Limite gratuito do Google atingido. Tente daqui a pouco' }; continue; }
        lastErr = { code: 'unavailable', message: 'Google: ' + (msg || 'erro ' + r.status) };
      }
      throw lastErr || { code: 'unavailable', message: 'Falha na IA do Google' };
    };
    f.limits = async () => ({ images: true });
    f.provider = 'gemini';
    return f;
  };
  PV.initGemini = () => { const k = PV.geminiKey(); if (k && !St.inClaude) { PV.sample = PV.geminiSampler(k); return true; } return false; };
  A.geminiSheet = () => {
    const has = !!PV.geminiKey();
    PV.form = { gk: '' };
    PV.sheet('IA grátis com o Google Gemini', `<p class="sm">Para usar o AI Coach, a leitura de laudo e a de rótulo <b>sem custo</b>, use uma chave gratuita do Google <b>em seu nome</b>. Leva 2 minutos e não precisa de cartão.</p>
<ol class="sm mt2" style="padding-left:18px;line-height:1.6"><li>Abra <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color:var(--acc);font-weight:600">aistudio.google.com/apikey</a> e entre com sua conta Google.</li><li>Toque em <b>Create API key</b> (ou "Criar chave de API") e copie a chave (começa com <code>AQ.</code> ou <code>AIza</code>).</li><li>Cole abaixo e toque em <b>Testar e salvar</b>.</li></ol>
<div class="mt">${PV.fi('gk', has ? 'Trocar a chave (a atual está salva)' : 'Sua chave do Google', '', 'text', 'placeholder="AQ... ou AIza..." autocomplete="off" autocapitalize="off" spellcheck="false"')}</div>
<button class="btn pri w mt2" data-a="geminiSave">${ic('check', 16)} Testar e salvar</button>${has ? `<button class="btn ghost w mt2" data-a="geminiDel">${ic('trash', 15)} Remover a chave deste aparelho</button>` : ''}
<div id="gkRes" class="mt2"></div>
<div class="banner mt" style="border-color:var(--warn)">${ic('shield')}<div class="xs"><b>Privacidade:</b> no plano gratuito, o Google pode usar o que é enviado para melhorar os produtos dele. O app só envia à IA o necessário para responder (seus registros resumidos, ou o laudo/rótulo que você escolher ler). Se preferir, não ative: tudo funciona sem IA, com o Coach por regras e os exames digitados. A chave fica <b>só neste aparelho</b>, não vai para a sua conta nem para o dono do app.</div></div>`, { tall: true });
  };
  A.geminiSave = async (v, btn) => {
    const i = PV.$('[data-k="gk"]'), k = ((i && i.value) || PV.form.gk || '').replace(/\s+/g, ''), res = PV.$('#gkRes');
    const show = (h, toast, bad) => { if (res) { res.innerHTML = h; res.scrollIntoView({ behavior: 'smooth', block: 'center' }); } if (toast) PV.toast(toast, bad ? 'bad' : ''); };
    if (k.length < 20) { show('<div class="empty">Cole a chave inteira do Google (começa com “AQ.” ou “AIza”).</div>', 'Cole a chave do Google', true); return; }
    if (i) i.blur();
    const b = btn && btn.closest ? btn.closest('button') : null; if (b) { b.disabled = true; b.textContent = 'Testando a chave…'; }
    show('<div class="empty">Testando a chave com o Google…</div>');
    try {
      const r = await PV.geminiSampler(k)('Responda apenas: ok', { maxTokens: 50 });
      if (!r || !r.text) throw { message: 'o Google não respondeu' };
      try { localStorage.setItem(GKEY, k); } catch (e) { /* sem armazenamento */ }
      PV.sample = PV.geminiSampler(k); St.mut('core', c => { c.settings.aiOn = true; });
      PV.closeSheet(); PV.toast('IA ativada neste aparelho ✓'); PV.render();
    } catch (e) {
      show(`<div class="banner" style="border-color:var(--bad)">${ic('info')}<div class="sm"><b>Não funcionou.</b> ${esc((e && e.message) || 'Erro desconhecido')}.<br><span class="xs mut">Confira se copiou a chave inteira, sem espaços. Se a chave acabou de ser criada, espere 1 minuto e tente de novo.</span></div></div>`, 'A chave não funcionou', true);
      if (b) { b.disabled = false; b.innerHTML = `${ic('check', 16)} Testar e salvar`; }
    }
  };
  A.geminiDel = () => { try { localStorage.removeItem(GKEY); } catch (e) { /* segue */ } if (PV.sample && PV.sample.provider === 'gemini') PV.sample = null; PV.closeSheet(); PV.toast('Chave removida deste aparelho'); PV.render(); };
  /* Card para o Coach e a Central Saúde quando não há IA (site próprio) */
  PV.aiOffer = () => (St.inClaude || PV.sample ? '' : `<div class="banner mb">${ic('spark')}<div class="f1 sm"><b>Quer a IA de graça?</b> Ative com uma chave gratuita do Google, em seu nome.</div><button class="btn sm pri" data-a="geminiSheet">Ativar</button></div>`);
  PV.initGemini();
}
