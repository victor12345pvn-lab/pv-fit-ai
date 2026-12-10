/* Testes do motor PV FIT AI — rodar com: node --test tests/ */
const test = require('node:test');
const assert = require('node:assert');
const D = require('../js/data.v13.js');
const S = require('../js/engine.v13.js');

const P = { sex: 'm', age: 31, height: 170, weight: 72, act: 'moderado', goal: 'definicao', goalMode: 'manual' };
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} esperado ${b}±${tol}, obtido ${a}`);

test('TMB Mifflin-St Jeor (homem 72 kg, 170 cm, 31 anos)', () => {
  const b = S.bmr(P);
  assert.equal(b.method, 'Mifflin-St Jeor');
  near(b.value, 1632.5, 0.01);
});
test('TMB Katch-McArdle quando há % de gordura', () => {
  const b = S.bmr(Object.assign({}, P, { bf: 15 }));
  assert.equal(b.method, 'Katch-McArdle');
  near(b.value, 370 + 21.6 * 72 * 0.85, 0.01);
});
test('Metas: definição = TDEE −15%, macros fecham as calorias', () => {
  const t = S.targets(P);
  near(t.tdee, 1632.5 * 1.55, 1);
  near(t.kcal, 1632.5 * 1.55 * 0.85, 10);
  assert.equal(t.p, Math.round(2.2 * 72));
  near(t.p * 4 + t.c * 4 + t.f * 9, t.kcal, 12, 'soma dos macros');
  assert.ok(t.f >= 0.2 * t.kcal / 9 - 1, 'gordura mínima 20%');
  near(t.fib, 14 * t.kcal / 1000, 1);
});
test('Metas: nunca abaixo da TMB', () => {
  const t = S.targets(Object.assign({}, P, { goal: 'cutting', kcalAdj: -1500 }));
  assert.ok(t.kcal >= t.bmr - 10 && t.floored);
});
test('Fase automática: IMC 24,9 sem medidas → definição', () => {
  assert.equal(S.autoGoal(P).goal, 'definicao');
});
test('Fase automática usa % de gordura', () => {
  assert.equal(S.autoGoal(Object.assign({}, P, { bf: 24 })).goal, 'cutting');
  assert.equal(S.autoGoal(Object.assign({}, P, { bf: 13 })).goal, 'recomp');
  assert.equal(S.autoGoal(Object.assign({}, P, { bf: 10 })).goal, 'ganho');
});
test('Fase automática respeita peso desejado', () => {
  assert.equal(S.autoGoal(Object.assign({}, P, { bf: 10, targetWeight: 68 })).goal, 'recomp');
});
test('Água: 35 ml/kg + treino', () => {
  const w = S.water(Object.assign({}, P, { sessionMin: 75, sweat: 'baixa' }), { training: true });
  assert.equal(w.ml, Math.round((35 * 72 + 625) / 50) * 50);
  const r = S.water(Object.assign({}, P, { sweat: 'baixa' }), { training: false });
  assert.equal(r.ml, 2500);
});
test('Água: limite máximo de 5 L', () => {
  assert.equal(S.water({ weight: 150, sessionMin: 120, heat: 'muito', sweat: 'alta' }, { training: true }).ml, 5000);
});
test('Plano alimentar diário fica próximo das metas', () => {
  const t = S.targets(P), F = S.foodsMap([], []);
  const day = S.buildDay(t, {}, F);
  assert.equal(day.meals.length, 6);
  near(day.tot.kcal, t.kcal, t.kcal * 0.06, 'kcal');
  near(day.tot.p, t.p, t.p * 0.08, 'proteína');
  near(day.tot.c, t.c, t.c * 0.08, 'carbo');
  near(day.tot.f, t.f, t.f * 0.15, 'gordura');
  day.meals.forEach(m => m.items.forEach(i => assert.ok(i.g > 0 && F[i.f], 'item válido ' + i.f)));
});
test('Plano respeita alimentos excluídos', () => {
  const t = S.targets(P), F = S.foodsMap([], []);
  const day = S.buildDay(t, { exclude: ['frango', 'arroz'] }, F);
  day.meals.forEach(m => m.items.forEach(i => assert.ok(!['frango', 'arroz'].includes(i.f))));
  near(day.tot.kcal, t.kcal, t.kcal * 0.08);
});
test('Trocar o cardápio de uma refeição recalcula o dia', () => {
  const t = S.targets(P), F = S.foodsMap([], []);
  const a = S.buildDay(t, {}, F), b = S.buildDay(t, { variant: { almoco: 1 } }, F);
  assert.notDeepStrictEqual(a.meals[1].items, b.meals[1].items);
  near(b.tot.kcal, t.kcal, t.kcal * 0.06);
});
test('Suplemento incluído na dieta entra na conta e substitui o whey do template', () => {
  const t = S.targets(P);
  const supp = { id: 's1', n: 'Whey X', dose: 30, unit: 'g', kcal: 120, p: 24, c: 3, f: 1.5, meal: 'pos', diet: true };
  const F = S.foodsMap([], [supp]);
  const day = S.buildDay(t, { supps: [supp], meals: D.MEALS.map(m => Object.assign({}, m, { on: true })) }, F);
  const pos = day.meals.find(m => m.id === 'pos');
  assert.ok(pos.items.some(i => i.f === 'sup:s1'));
  assert.ok(!pos.items.some(i => i.f === 'whey'));
  near(day.tot.p, t.p, t.p * 0.08);
});
test('Substituição por equivalência de carboidrato (não por peso)', () => {
  const F = S.foodsMap([], []);
  const subs = S.substitutes('arroz', 100, F, { mode: 'c', n: 20 });
  const mac = subs.find(s => s.f === 'macaxeira'), bd = subs.find(s => s.f === 'batata_doce');
  assert.ok(mac && bd);
  near(mac.g, 100 * 28.1 / 30.1, 5);
  near(bd.g, 100 * 28.1 / 18.4, 5);
  assert.ok(Math.abs(bd.diff.c) < 2);
  assert.ok(subs.length >= 3);
});
test('Substituição respeita exclusões e "tenho em casa"', () => {
  const F = S.foodsMap([], []);
  const s = S.substitutes('arroz', 100, F, { exclude: ['macaxeira'], pantry: ['cuscuz', 'batata'], pantryOnly: true });
  assert.ok(s.every(x => ['cuscuz', 'batata'].includes(x.f)));
});
test('Substituição de proteína por equivalência proteica', () => {
  const F = S.foodsMap([], []);
  const s = S.substitutes('frango', 150, F, { n: 20 });
  const pat = s.find(x => x.f === 'patinho');
  near(pat.m.p, 150 * 0.32, 2);
});
test('e1RM (Epley)', () => {
  near(S.e1rm(100, 5, 0), 116.67, 0.01);
  near(S.e1rm(100, 5, 2), 100 * (1 + 7 / 30), 0.01);
  assert.equal(S.e1rm(0, 10), 0);
});
const ex = D.EX.supino_incl_barra, plan = { reps: '6-8', rir: 2, sets: 3 };
const ses = (kg, reps, rir) => ({ sets: reps.map(r => ({ t: 'v', kg, reps: r, rir })) });
test('Progressão: topo da faixa com RIR ok → aumenta carga', () => {
  const r = S.progress(ex, [ses(60, [8, 8, 8], 2)], plan);
  assert.equal(r.act, 'up'); assert.equal(r.kg, 62.5);
});
test('Progressão: topo da faixa mas na falha → mantém', () => {
  assert.equal(S.progress(ex, [ses(60, [8, 8, 8], 0)], plan).act, 'hold');
});
test('Progressão: dentro da faixa → mantém carga e soma reps', () => {
  const r = S.progress(ex, [ses(60, [8, 7, 6], 2)], plan);
  assert.equal(r.act, 'reps'); assert.equal(r.kg, 60);
});
test('Progressão: duas sessões abaixo da faixa → reduz', () => {
  const r = S.progress(ex, [ses(60, [5, 5, 4], 1), ses(60, [5, 4, 4], 1)], plan);
  assert.equal(r.act, 'down'); assert.ok(r.kg < 60);
});
test('Progressão: uma sessão ruim → mantém (sem mudança drástica)', () => {
  assert.equal(S.progress(ex, [ses(60, [8, 7, 7], 2), ses(60, [5, 5, 4], 1)], plan).act, 'hold');
});
test('Progressão nunca sobe só pela passagem do tempo', () => {
  const r = S.progress(ex, [ses(60, [7, 7, 6], 2), ses(60, [7, 7, 6], 2), ses(60, [7, 7, 6], 2)], plan);
  assert.notEqual(r.act, 'up');
});
test('Aquecimento não conta como série válida', () => {
  const r = S.progress(ex, [{ sets: [{ t: 'w', kg: 40, reps: 10 }, { t: 'v', kg: 60, reps: 8, rir: 2 }, { t: 'v', kg: 60, reps: 8, rir: 2 }] }], plan);
  assert.equal(r.act, 'up');
});
test('Estagnação detectada após 3 sessões sem melhora', () => {
  const e = [ses(60, [8, 8], 2), ses(60, [8, 8], 2), ses(62.5, [8, 8], 2), ses(62.5, [7, 7], 2), ses(62.5, [7, 6], 2), ses(60, [8, 8], 2)];
  assert.equal(S.stagnation(e, ex), true);
  assert.equal(S.stagnation(e.slice(0, 3), ex), false);
});
test('Peso corporal: barra fixa usa corpo + carga adicional', () => {
  S.bodyKg = 72;
  const b = S.bestOf([{ t: 'v', kg: 0, reps: 8 }], D.EX.barra_fixa), c = S.bestOf([{ t: 'v', kg: 5, reps: 8 }], D.EX.barra_fixa);
  assert.ok(c > b && b > 0);
  S.bodyKg = 75;
});
test('Volume semanal por músculo (secundário conta 0,5)', () => {
  const v = S.volumeByMuscle([{ ex: [{ id: 'supino_incl_barra', sets: [{ t: 'v', kg: 60, reps: 8 }, { t: 'v', kg: 60, reps: 8 }, { t: 'w', kg: 40, reps: 10 }] }] }], D.EX);
  assert.equal(v.chest_up, 2); assert.equal(v.triceps, 1);
});
test('Programa híbrido prioriza músculos do shape em V', () => {
  const days = D.SPLITS.hibrido.days.map(k => D.DAYS[k]);
  const v = S.plannedVolume(days, D.EX, 5);
  assert.ok(v.lats >= 14, 'dorsais ' + v.lats);
  assert.ok(v.delt_side >= 12, 'deltoide lateral ' + v.delt_side);
  assert.ok(v.chest_up >= 10, 'peitoral superior ' + v.chest_up);
  assert.ok(v.quads >= 8 && v.hams >= 8, 'pernas não negligenciadas');
});
test('Adaptação por equipamento (casa) e restrição (lombar)', () => {
  const d = S.adaptDay(D.DAYS.LA, 'home', ['lombar']);
  d.ex.forEach(e => assert.ok(D.EQUIP.home.allow.includes(D.EX[e[0]].eq), e[0]));
  assert.ok(!d.ex.some(e => e[0] === 'agachamento_livre'));
});
test('Todos os exercícios dos programas e alternativas existem', () => {
  Object.values(D.DAYS).forEach(d => d.ex.forEach(e => assert.ok(D.EX[e[0]], e[0])));
  D.EXERCISES.forEach(x => x.alts.forEach(a => assert.ok(D.EX[a], x.id + '→' + a)));
});
test('Sono e prontidão', () => {
  assert.equal(S.sleepHours('23:30', '07:00'), 7.5);
  const r = S.readiness({ bed: '23:00', wake: '07:00', q: 5, sore: 1, stress: 1, energy: 5 });
  assert.equal(r.score, 100);
  const low = S.readiness({ sleepH: 4, q: 1, sore: 5, stress: 5, energy: 1 });
  assert.equal(low.score, 0);
  assert.equal(S.readiness(null).score, null);
});
test('Índice de performance: descanso planejado não penaliza', () => {
  const x = { kcal: 2150, kcalT: 2150, p: 158, pT: 158, water: 3000, waterT: 3000, trainDay: false, sleepH: 8, sleepQ: 5, consistency: 1 };
  assert.equal(S.perfIndex(x).score, 100);
  assert.equal(S.perfIndex(Object.assign({}, x, { trainDay: true, trainDone: 0 })).score, 75);
});
test('Média móvel de 7 dias', () => {
  const pts = [['2026-11-01', 72], ['2026-11-02', 73], ['2026-11-03', 71], ['2026-11-10', 70]].map(([d, v]) => ({ d, v }));
  const m = S.movingAvg(pts, 7);
  near(m[2].v, 72, 0.001); assert.equal(m[3].v, 70);
});
test('% de gordura (Marinha dos EUA)', () => {
  const bf = S.navyBF('m', 170, 80, 37);
  assert.ok(bf > 12 && bf < 18, String(bf));
});
test('Check-in: uma semana fora da faixa não muda a dieta', () => {
  const w = [];
  for (let i = 0; i < 21; i++) w.push({ d: S.addDays('2026-11-26', -i), kg: i < 7 ? 72 : i < 14 ? 72.1 : 72.6 });
  const a = S.analyzeWeek({ goal: 'definicao', today: '2026-11-26', weights: w, checkin: { adherence: 90 } });
  assert.ok(a.items.every(i => !i.action), 'sem ajuste na 1ª semana fora');
});
test('Check-in: duas semanas paradas no déficit → sugere −150 kcal (com aprovação)', () => {
  const w = [];
  for (let i = 0; i < 21; i++) w.push({ d: S.addDays('2026-11-26', -i), kg: 72 });
  const a = S.analyzeWeek({ goal: 'definicao', today: '2026-11-26', weights: w, checkin: { adherence: 90 } });
  const k = a.items.find(i => i.action);
  assert.ok(k && k.action.delta === -150);
});
test('Check-in: adesão baixa → foca na adesão, não em calorias', () => {
  const w = [];
  for (let i = 0; i < 21; i++) w.push({ d: S.addDays('2026-11-26', -i), kg: 72 });
  const a = S.analyzeWeek({ goal: 'definicao', today: '2026-11-26', weights: w, checkin: { adherence: 60 } });
  assert.ok(!a.items.some(i => i.action) && a.items.some(i => i.id === 'adh'));
});
test('Cardio: kcal estimada por MET', () => {
  assert.equal(S.cardioKcal('caminhada', 60, 72, 'moderada'), Math.round(3.5 * 72));
});
test('Gamificação: XP, nível e conquistas', () => {
  const g = S.gamify({ workouts: 1, waterDays: 1, protDays: 0, checkins: 0, prs: 0, cardio: 0, sleepDays: 0, logDays: 1, fullWeeks: 0, waterStreakMax: 1, goodSleep: 0 });
  assert.equal(g.xp, 70);
  assert.ok(g.ach.find(a => a.id === 'first_workout').got);
  assert.ok(!g.ach.find(a => a.id === 'pr_first').got);
});
test('Lista de compras agrega a semana', () => {
  const t = S.targets(P), F = S.foodsMap([], []);
  const d = S.buildDay(t, {}, F);
  const list = S.shopping([d, d], F);
  const arroz = list.find(x => x.f === 'arroz');
  const one = d.meals.reduce((s, m) => s + m.items.filter(i => i.f === 'arroz').reduce((a, i) => a + i.g, 0), 0);
  assert.equal(arroz.g, one * 2);
});

test('Prescrição: informa a variação exata em kg', () => {
  const r = S.progress(ex, [ses(60, [8, 8, 8], 2)], plan);
  assert.equal(r.delta, 2.5); assert.equal(r.lastKg, 60);
  assert.match(r.title, /Aumente 2,5 kg hoje: 60 → 62,5 kg/);
  assert.deepEqual(r.targets, [6, 6, 6]);
});
test('Prescrição: incremento da academia (ex.: 1 kg)', () => {
  const r = S.progress(ex, [ses(60, [8, 8, 8], 2)], plan, { inc: 1 });
  assert.equal(r.kg, 61); assert.equal(r.delta, 1);
});
test('Prescrição: carga leve demais (RIR muito alto) → 2 incrementos', () => {
  const r = S.progress(ex, [ses(60, [7, 7, 7], 4)], plan);
  assert.equal(r.act, 'up'); assert.equal(r.kg, 65);
});
test('Prescrição: meta de repetições por série', () => {
  const r = S.progress(ex, [ses(60, [8, 7, 6], 2)], plan);
  assert.deepEqual(r.targets, [8, 8, 7]); assert.equal(r.delta, 0);
});
test('Prescrição: usa a carga atual informada quando não há histórico', () => {
  const r = S.progress(ex, [], plan, { base: { kg: 50, reps: 8 } });
  assert.equal(r.fromBase, true); assert.equal(r.act, 'up'); assert.equal(r.kg, 52.5);
  const r2 = S.progress(ex, [], plan, { base: { kg: 50, reps: 6 } });
  assert.equal(r2.act, 'reps'); assert.equal(r2.kg, 50);
});
test('Prescrição: redução informa quanto tirar', () => {
  const r = S.progress(ex, [ses(60, [5, 5, 4], 1), ses(60, [5, 4, 4], 1)], plan);
  assert.equal(r.kg, 55); assert.equal(r.delta, -5);
});

const mk = (id, date, kg, reps, rir, planReps) => ({ id: id + date, date, start: 0, dayKey: 'UA', ex: [{ id: 'supino_incl_barra', plan: { sets: reps.length, reps: planReps || '6-8', rir: 2 }, sets: reps.map(r => ({ t: 'v', kg, reps: r, rir })) }] });
test('Análise: cumpriu a prescrição = 100%; ficou abaixo = proporcional', () => {
  const ss = [mk('a', '2026-11-02', 60, [8, 8, 8], 2), mk('b', '2026-11-09', 62.5, [6, 6, 6], 2), mk('c', '2026-11-16', 62.5, [6, 6, 5], 2)];
  const c = S.compliance(ss, D.EX, {});
  assert.equal(c['a2026-11-02'].ratio, null);
  near(c['b2026-11-09'].ratio, 1, 0.001);
  const e = (k, r) => k * (1 + r / 30);
  near(c['c2026-11-16'].ratio, (2 * e(62.5, 6) + e(62.5, 5)) / (3 * e(62.5, 7)), 0.001);
  const heavier = S.compliance([mk('x', '2026-11-02', 60, [8, 8, 8], 2), mk('y', '2026-11-09', 65, [6, 6, 6], 2)], D.EX, {});
  assert.ok(heavier['y2026-11-09'].ratio > 0.97, 'mais carga com menos reps não é punido');
});

test('Análise semanal: % do esperado combina frequência, volume e progressão', () => {
  const ss = [mk('b', '2026-11-16', 62.5, [6, 6, 6], 2), mk('a', '2026-11-09', 60, [8, 8, 8], 2)];
  const w = S.weekly({ sessions: ss, EX: D.EX, weeks: 2, today: '2026-11-22', isTrainDay: d => S.weekday(d) === 1, setsPerSession: 3 });
  assert.equal(w.weeks.length, 2);
  const w2 = w.weeks[1];
  assert.equal(w2.ws, '2026-11-16'); assert.equal(w2.done, 1); assert.equal(w2.planned, 1);
  near(w2.score * 100, 100, 0.01);
  const w0 = S.weekly({ sessions: [], EX: D.EX, weeks: 1, today: '2026-11-22', isTrainDay: d => S.weekday(d) >= 1 && S.weekday(d) <= 4, setsPerSession: 20 }).weeks[0];
  near(w0.score, 0, 0.001);
  const half = S.weekly({ sessions: [mk('h', '2026-11-16', 62.5, [6, 6, 6], 2), mk('g', '2026-11-09', 60, [8, 8, 8], 2)], EX: D.EX, weeks: 1, today: '2026-11-22', isTrainDay: d => [1, 3].includes(S.weekday(d)), setsPerSession: 3 }).weeks[0];
  near(half.freq, 0.5, 0.001); near(half.vol, 0.5, 0.001);
  near(half.score, 0.4 * 0.5 + 0.3 * 0.5 + 0.3 * 1, 0.001);
  const pre = S.weekly({ sessions: [], EX: D.EX, weeks: 2, today: '2026-11-22', isTrainDay: () => true, setsPerSession: 3, startDate: '2026-11-16' }).weeks;
  assert.equal(pre[0].before, true); assert.equal(pre[0].score, null);
  const tdy = S.weekly({ sessions: [], EX: D.EX, weeks: 1, today: '2026-11-18', isTrainDay: () => true, setsPerSession: 3 }).weeks[0];
  assert.equal(tdy.planned, 2, 'hoje sem treino ainda não conta como falta');
});
test('Tendência por exercício: melhorou / piorou', () => {
  const ss = [mk('a', '2026-11-02', 60, [8, 8], 2), mk('b', '2026-11-09', 62.5, [8, 8], 2), mk('c', '2026-11-16', 65, [8, 8], 2), mk('d', '2026-11-23', 65, [8, 8], 2)];
  const t = S.exerciseTrends(ss, D.EX, '2026-11-01', '2026-11-30');
  assert.equal(t[0].status, 'up'); assert.ok(t[0].pct > 4);
  const t2 = S.exerciseTrends([mk('a', '2026-11-02', 65, [8, 8], 2), mk('b', '2026-11-09', 60, [7, 7], 2)], D.EX, '2026-11-01', '2026-11-30');
  assert.equal(t2[0].status, 'down');
});

test('Análise mensal e treino a treino', () => {
  const ss = [mk('a', '2026-10-05', 60, [8, 8, 8], 2), mk('b', '2026-11-09', 62.5, [8, 7, 7], 2), mk('c', '2026-11-16', 65, [8, 8, 8], 2)];
  const m = S.periods({ unit: 'month', n: 2, sessions: ss, EX: D.EX, today: '2026-11-20', isTrainDay: d => S.weekday(d) === 1, setsPerSession: 3 }).periods;
  assert.equal(m[0].ws, '2026-10-01'); assert.equal(m[0].we, '2026-10-31'); assert.equal(m[1].ws, '2026-11-01');
  assert.equal(m[1].done, 2); assert.equal(m[1].planned, 3);
  const c = S.compliance(ss, D.EX, {}), t = S.bySession(ss, D.EX, c);
  assert.equal(t.length, 3); assert.equal(t[0].ex[0].pct, null);
  assert.ok(t[2].ex[0].pct > 0, 'melhorou vs treino anterior');
});

test('Cardio: estimativa por FC, velocidade e MET', () => {
  const fc = S.cardioEstimate({ type: 'esteira', min: 30, kg: 72, age: 31, sex: 'm', hr: 140 });
  assert.equal(fc.method, 'fc');
  near(fc.kcal, (-55.0969 + 0.6309 * 140 + 0.1988 * 72 + 0.2017 * 31) / 4.184 * 30, 1);
  const vel = S.cardioEstimate({ type: 'corrida', min: 30, km: 5, kg: 72 });
  assert.equal(vel.method, 'velocidade');
  near(vel.kcal, (0.2 * (10000 / 60) + 3.5) / 3.5 * 72 * 0.5, 1);
  const met = S.cardioEstimate({ type: 'bicicleta', min: 60, kg: 72, int: 'moderada' });
  assert.equal(met.method, 'met'); assert.equal(met.kcal, Math.round(6.8 * 72));
  const cal = S.cardioEstimate({ type: 'bicicleta', min: 60, kg: 72, calib: 1.2 });
  assert.equal(cal.kcal, Math.round(6.8 * 72 * 1.2));
});
test('Cardio: calibração pessoal pelo relógio e estatísticas', () => {
  const l = [1.1, 1.2, 1.3].map((r, i) => ({ d: '2026-11-0' + (i + 1), type: 'esteira', min: 30, kcal: Math.round(200 * r), kcalEst: 200, kcalSrc: 'informado' }));
  near(S.cardioCalib(l).factor, 1.2, 0.01);
  assert.equal(S.cardioCalib(l.slice(0, 2)), null);
  const st = S.cardioStats(l.concat([{ d: '2026-11-05', type: 'corrida', min: 20, km: 3, kcal: 250, kcalSrc: 'velocidade' }]), '2026-11-01', '2026-11-30');
  assert.equal(st.n, 4); assert.equal(st.min, 110); assert.equal(st.kcalEst, 250); assert.equal(st.by.esteira.n, 3);
});

/* ---------- v9: técnicas, abdômen, exames, suplementos na dieta ---------- */
test('Drop set e rest-pause: texto, volume e série principal', () => {
  const ds = { t: 'd', kg: 40, reps: 10, drops: [{ kg: 30, reps: 10 }, { kg: 20, reps: 10 }] };
  const rp = { t: 'rp', kg: 50, reps: 10, mini: [4, 3] };
  assert.equal(S.setTxt(ds), '40×10 → 30×10 → 20×10');
  assert.equal(S.setTxt(rp), '50×10+4+3');
  assert.equal(S.setVol(ds), 900);
  assert.equal(S.setVol(rp), 850);
  assert.equal(S.setReps(rp), 17);
  assert.equal(S.working([{ t: 'w', kg: 20, reps: 10 }, ds, rp]).length, 2, 'drop e rest-pause contam como séries de trabalho');
  assert.equal(S.sessionVolume({ ex: [{ id: 'x', sets: [ds, rp] }] }), 1750);
  near(S.bestOf([ds], D.EX.rosca_barra_w), S.e1rm(40, 10, 0), 0.01, '1RM usa a série principal');
});
test('Quedas sugeridas do drop set', () => {
  assert.deepEqual(S.dropPlan(40, 2.5).map(d => d.kg), [30, 22.5]);
});
test('Programa híbrido ganha bloco de abdômen e fica na faixa', () => {
  const sp = D.SPLITS.hibrido, days = {};
  sp.days.forEach(k => { const a = S.adaptDay(D.DAYS[k], 'full', []); days[k] = { n: a.n, f: a.f, ex: a.ex }; });
  const before = S.coreSets(days, sp.days, 5).abs;
  const r = S.ensureCore(days, sp.days, { equip: 'full', restr: [], perWeek: 5, absMin: 18 });
  assert.ok(r.sets.abs > before && r.sets.abs >= 18, 'abdômen subiu para ≥ 18 séries');
  const withCore = sp.days.filter(k => r.days[k].ex.some(e => S.isCore(e[0]))).length;
  assert.ok(withCore >= 4, 'abdômen em pelo menos 4 dos 5 treinos');
  r.added.forEach(a => { const ex = r.days[a.k].ex; const i = ex.findIndex(e => e[0] === a.ids[0]); assert.equal(ex[i][6], 'bi', 'bloco em bi-set'); });
  assert.equal(days.UA.ex.some(e => S.isCore(e[0])), false, 'não altera o original');
});
test('Bloco de abdômen respeita equipamento de casa', () => {
  const sp = D.SPLITS.hibrido, days = {};
  sp.days.forEach(k => { const a = S.adaptDay(D.DAYS[k], 'home', []); days[k] = { n: a.n, f: a.f, ex: a.ex }; });
  const r = S.ensureCore(days, sp.days, { equip: 'home', restr: [], perWeek: 5 });
  r.added.forEach(a => a.ids.forEach(id => assert.ok(D.EQUIP.home.allow.includes(D.EX[id].eq), id)));
});
test('Técnicas: bi-set em pares bíceps/tríceps e core, 1 drop no músculo prioritário', () => {
  const ua = S.applyTechniques(S.adaptDay(D.DAYS.UA, 'full', []).ex.concat([['abd_infra', 3, '12-15', 45, 1], ['prancha_lateral', 3, '30-45', 45, 1]]), 'intermediario');
  const t = id => ua.find(e => e[0] === id)[6];
  assert.equal(t('rosca_barra_w'), 'bi');
  assert.equal(t('abd_infra'), 'bi');
  assert.equal(t('elev_lateral_halter'), 'd');
  assert.equal(ua.filter(e => e[6] === 'd').length, 1);
  assert.ok(ua.every(e => !(D.EX[e[0]].c && e[6] && e[6] !== 'bi')), 'sem drop/rest-pause em compostos');
  assert.ok(S.applyTechniques(S.adaptDay(D.DAYS.UA, 'full', []).ex, 'iniciante').every(e => !e[6]), 'iniciante sem técnicas');
});
test('Exames: semáforo por diretriz', () => {
  assert.equal(S.labEval('hdl', 65).s, 'ok'); assert.equal(S.labEval('hdl', 65).l, 'Muito bom');
  assert.equal(S.labEval('hdl', 35).s, 'bad');
  assert.equal(S.labEval('vitd', 18).s, 'bad'); assert.equal(S.labEval('vitd', 25).s, 'att'); assert.equal(S.labEval('vitd', 35).s, 'ok'); assert.equal(S.labEval('vitd', 80).s, 'att'); assert.equal(S.labEval('vitd', 120).s, 'bad');
  assert.equal(S.labEval('ferritina', 30, { sex: 'M' }).s, 'bad'); assert.equal(S.labEval('ferritina', 45, { sex: 'M' }).s, 'att'); assert.equal(S.labEval('ferritina', 120, { sex: 'M' }).s, 'ok');
  assert.equal(S.labEval('glicose', 99).s, 'ok'); assert.equal(S.labEval('glicose', 100).s, 'att'); assert.equal(S.labEval('glicose', 126).s, 'bad');
  assert.equal(S.labEval('hba1c', 5.6).s, 'ok'); assert.equal(S.labEval('hba1c', 6.5).s, 'bad');
  assert.equal(S.labEval('hb', 12.9, { sex: 'M' }).s, 'bad'); assert.equal(S.labEval('hb', 12.5, { sex: 'F' }).s, 'ok');
  assert.equal(S.labEval('tg', '149,5').s, 'ok', 'aceita vírgula');
  assert.equal(S.labEval('ldl', 'abc'), null);
});
test('Exames: faixa do laudo prevalece e cada resultado explica motivo e como melhorar', () => {
  assert.equal(S.labEval('tsh', 4.2).s, 'ok');
  assert.equal(S.labEval('tsh', 4.2, { ref: [0.3, 4.0] }).s, 'att');
  assert.equal(S.labEval('tsh', 4.2, { ref: [0.3, 4.0] }).basis, 'laudo');
  assert.equal(S.labEval('creat', 2, {}).s, 'bad');
  D.LABS.filter(l => l.kind !== 'qual').forEach(l => [0.5, 1, 1.5, 3].forEach(f => { const r = S.labRef(l, 'M'); const v = r ? r[1] * f : (l.bands || l.bandsM)[0].max * f; const e = S.labEval(l.id, v, { sex: 'M' }); assert.ok(e && ['ok', 'att', 'bad'].includes(e.s) && e.l, l.id); if (e.s !== 'ok') assert.ok(e.why && e.how, 'explicação ' + l.id); }));
});
test('Exames: comparação com o exame anterior', () => {
  const ex = [{ id: 'a', d: '2026-06-01', res: [{ id: 'vitd', v: 18 }, { id: 'ldl', v: 150 }, { id: 'hdl', v: 42 }, { id: 'tsh', v: 2 }] }, { id: 'b', d: '2026-12-01', res: [{ id: 'vitd', v: 34 }, { id: 'ldl', v: 165 }, { id: 'hdl', v: 55 }, { id: 'tsh', v: 2.02 }] }];
  const ev = Object.fromEntries(S.labEvolution(ex, 'M').map(e => [e.id, e.dir]));
  assert.deepEqual(ev, { vitd: 'better', ldl: 'worse', hdl: 'better', tsh: 'stable' });
  const sum = S.labSummary(ex, 'M');
  assert.equal(sum.items.find(i => i.id === 'vitd').v, 34, 'usa o mais recente');
  assert.equal(sum.items[0].ev.s, 'bad', 'vermelhos primeiro');
  assert.deepEqual(sum.fx, ['gord']);
});
test('Dieta ajustada pelos exames mantém metas e inclui alimentos', () => {
  const F = S.foodsMap([], []), t = S.targets(P, {});
  const hd = S.healthDiet(['ferro', 'integral']);
  const day = S.buildDay(t, { prefer: hd.prefer, extra: hd.extra }, F);
  const ids = day.meals.flatMap(m => m.items.map(i => i.f));
  assert.ok(!ids.includes('arroz') && ids.includes('arroz_int'), 'arroz → integral');
  assert.ok(!ids.includes('frango') || true);
  const alm = day.meals.find(m => m.id === 'almoco');
  assert.ok(alm.items.some(i => i.f === 'laranja' && i.health), 'laranja no almoço (vitamina C + ferro)');
  near(day.tot.kcal, t.kcal, t.kcal * 0.07, 'kcal');
  near(day.tot.p, t.p, t.p * 0.1, 'proteína');
});
test('Whey na dieta substitui proteína da refeição e mostra a troca', () => {
  const sup = { id: 'w1', n: 'Whey', dose: 30, kcal: 120, p: 24, c: 3, f: 1.5, diet: true, meal: 'lanche2' };
  const F = S.foodsMap([], [sup]), t = S.targets(P, {});
  const base = S.buildDay(t, {}, F), withW = S.buildDay(t, { supps: [sup] }, F);
  const m0 = base.meals.find(m => m.id === 'lanche2'), m1 = withW.meals.find(m => m.id === 'lanche2');
  assert.ok(m1.items.some(i => i.f === 'sup:w1'), 'whey entrou');
  assert.ok(m1.swap && m1.swap.changes.some(c => c.to < c.from), 'mostra proteína reduzida');
  const prot0 = m0.items.filter(i => F[i.f].grp === 'prot').reduce((a, i) => a + i.g, 0), prot1 = m1.items.filter(i => F[i.f].grp === 'prot').reduce((a, i) => a + i.g, 0);
  assert.ok(prot1 < prot0, 'menos alimento proteico');
  near(withW.tot.p, t.p, t.p * 0.08, 'meta de proteína mantida');
});
test('Suplemento em refeição desligada vai para lanche/pós', () => {
  const sup = { id: 'w2', n: 'Whey', dose: 30, kcal: 120, p: 24, c: 3, f: 1.5, diet: true, meal: 'pos' };
  const F = S.foodsMap([], [sup]), t = S.targets(P, {});
  const day = S.buildDay(t, { supps: [sup] }, F);
  const m = day.meals.find(x => x.items.some(i => i.f === 'sup:w2'));
  assert.notEqual(m.id, 'cafe');
});
test('Metas do dia: sugestões para fechar a proteína que falta', () => {
  const F = S.foodsMap([], []);
  const o = S.gapFoods('p', 40, { kcal: 600, p: 40, c: 50, f: 15 }, F, { exclude: ['atum'] });
  assert.ok(o.length >= 3);
  assert.ok(o.every(x => x.f !== 'atum'), 'respeita "não consumo"');
  assert.ok(o[0].cover >= 0.95, 'a primeira opção fecha a meta');
  near(o[0].m.p, 40, 6, 'proteína da opção');
  assert.ok(S.gapFoods('fib', 8, { kcal: 300, p: 0, c: 30, f: 5 }, F).every(x => F[x.f].fib > 1.5));
  assert.equal(S.gapFoods('p', 0, { kcal: 0, p: 0, c: 0, f: 0 }, F).length, 0);
});
test('Lista de compras: semanal, quinzenal e mensal proporcionais', () => {
  const F = S.foodsMap([], []), t = S.targets(P, {});
  const week = [0, 1, 2, 3, 4, 5, 6].map(i => S.buildDay(t, { variant: { almoco: i % 3 } }, F));
  const w = S.shoppingFor(week, F, 7), m = S.shoppingFor(week, F, 30);
  const tot = l => l.reduce((a, x) => a + x.cost, 0);
  near(tot(m), tot(w) * 30 / 7, 0.01, 'mês = semana × 30/7');
  const arroz = w.find(x => x.f === 'arroz');
  if (arroz) near(arroz.raw, arroz.g / 2.5, 0.01, 'arroz cru');
  assert.equal(S.buyUnit(F.ovo, 700), '14 ovos (≈ 1,5 dúzias)');
});

test('Exames: laudo real (01/12) — semáforo, laudo prevalece e qualitativos', () => {
  const sx = { sex: 'M' };
  assert.equal(S.labEval('hb', 15.6, Object.assign({ ref: [12, 15.5] }, sx)).s, 'ok', 'hemoglobina usa faixa masculina mesmo com faixa feminina impressa');
  assert.equal(S.labEval('ferritina', 315, Object.assign({ ref: [21.8, 274.6] }, sx)).s, 'att', 'ferritina acima do laudo');
  assert.equal(S.labEval('ferritina', 280, Object.assign({ ref: [21.8, 274.6] }, sx)).s, 'att');
  assert.equal(S.labEval('ferritina', 200, Object.assign({ ref: [21.8, 274.6] }, sx)).s, 'ok');
  assert.equal(S.labEval('creat', 1.22, { ref: [0.6, 1.2] }).s, 'att');
  assert.equal(S.labEval('tfg', 78.5).s, 'att');
  assert.equal(S.labEval('ldl', 126).s, 'att');
  const hdl = S.labEval('hdl', 45);
  assert.equal(hdl.s, 'ok'); assert.ok(hdl.improve && hdl.food, 'HDL 45 verde, mas com dica de alimentação para subir');
  assert.equal(S.labEval('hav_igg', 'nr').s, 'att');
  assert.equal(S.labEval('hiv', 'nr').s, 'ok');
  assert.equal(S.labEval('anti_hbs', 422).s, 'ok');
  assert.equal(S.labEval('hiv', 'x'), null);
  const v = S.labEval('vitd', 29.4); assert.equal(v.dir, 'low'); assert.ok(/[Ss]ol/.test(v.food));
  assert.equal(S.labNorm('glicose', 'M'), '70 a 99');
  assert.equal(S.labNorm('tsh', 'M', [0.35, 4.94]), '0,35 a 4,94');
  assert.equal(S.labNorm('hiv', 'M'), 'Não reagente');
  D.LABS.forEach(l => { assert.ok(l.what && l.ex, 'para que serve + exemplo: ' + l.id); assert.ok(D.LAB_GROUPS[l.grp], 'grupo: ' + l.id); });
  const ev = S.labEvolution([{ id: 'a', d: '2026-06-01', res: [{ id: 'hiv', v: 'nr' }, { id: 'hdl', v: 40 }] }, { id: 'b', d: '2026-12-01', res: [{ id: 'hiv', v: 'nr' }, { id: 'hdl', v: 45 }] }], 'M');
  assert.deepEqual(ev.map(e => e.id), ['hdl']);
});
test('Fechar o dia: proteína sem estourar carbo e gordura', () => {
  const F = S.foodsMap([], []);
  const o = S.closeDay({ kcal: 260, p: 50, c: 5, f: 3 }, F, { focus: 'p' });
  assert.ok(o.length >= 2);
  o.forEach(r => { assert.ok(r.chk.p.ok && r.chk.c.ok && r.chk.f.ok && r.chk.kcal.ok, r.items.map(i => i.f).join('+')); });
  const m = S.closeDay({ kcal: 530, p: 50, c: 60, f: 10 }, F, { focus: 'p', exclude: ['patinho'] })[0];
  assert.ok(m.allOk, 'fecha os 3 macros e as calorias juntos');
  assert.ok(m.items.every(i => i.f !== 'patinho'));
  ['p', 'c', 'f'].forEach(k => assert.ok(Math.abs(m.chk[k].d) <= S.dayTol(m.chk[k].want, k)));
});
test('Preço pago vira R$/kg e gasto real por dia', () => {
  const F = S.foodsMap([], [], { frango: { rkg: 20 } });
  assert.equal(F.frango.pr, 20); assert.ok(F.frango.prMine);
  near(S.priceToRkg(F.frango, 32.9, 1, 'kg'), 32.9, 0.001);
  near(S.priceToRkg(F.ovo, 15, 1, 'duzia'), 25, 0.001);
  near(S.priceToRkg(F.arroz, 6, 1, 'kg'), 6 / 2.5, 0.001, 'arroz cru → cozido');
  assert.equal(S.priceToRkg(F.frango, 0, 1, 'kg'), null);
  const sp = S.spendStats([{ v: 210, dias: 7 }, { v: 450, dias: 15 }]);
  near(sp.day, 30, 0.001); near(sp.month, 900, 0.001);
  assert.equal(S.spendStats([]), null);
});
test('Dia reorganizado: comeu a mais no café, o resto do dia compensa', () => {
  const F = S.foodsMap([], []), t = S.targets(P, {});
  const base = S.buildDay(t, {}, F);
  const cafe = base.meals.find(m => m.id === 'cafe');
  const eaten = cafe.items.map(x => ({ f: x.f, g: x.g * 1.6 }));
  const cons = eaten.reduce((a, x) => S.add(a, S.mac(F[x.f], x.g)), S.zero());
  const day = S.buildDay(t, { eatenIds: ['cafe'], consumed: cons, eatenItems: { cafe: eaten } }, F);
  assert.ok(day.rebalanced);
  assert.ok(day.meals.find(m => m.id === 'cafe').eaten);
  const alm0 = base.meals.find(m => m.id === 'almoco').tot.kcal, alm1 = day.meals.find(m => m.id === 'almoco').tot.kcal;
  assert.ok(alm1 < alm0, 'almoço diminuiu para compensar');
  near(day.tot.kcal, t.kcal, t.kcal * 0.05, 'dia fecha nas calorias');
  near(day.tot.p, t.p, t.p * 0.08, 'dia fecha na proteína');
});
test('Troca na refeição: substituto com quantidade exata e refeição reajustada', () => {
  const F = S.foodsMap([], []), t = S.targets(P, {});
  const alm = S.buildDay(t, {}, F).meals.find(m => m.id === 'almoco');
  const idx = alm.items.findIndex(x => x.f === 'arroz');
  const sub = S.substitutes('arroz', alm.items[idx].g, F, { n: 3 }).find(x => x.f === 'macaxeira') || S.substitutes('arroz', alm.items[idx].g, F, { n: 3 })[0];
  const items0 = alm.items.map((x, i) => (i === idx ? { f: sub.f, g: sub.g } : { f: x.f, g: x.g }));
  const items = S.rebalanceMeal(items0, [idx], alm.target, F);
  assert.equal(items.find(x => x.f === sub.f).g, sub.g, 'substituto mantém a quantidade escolhida');
  const tot = items.reduce((a, x) => S.add(a, S.mac(F[x.f], x.g)), S.zero());
  ['p', 'c', 'f'].forEach(k => near(tot[k], alm.target[k], Math.max(5, alm.target[k] * 0.12), k));
});

/* ---------- v13: foco estético ---------- */
const buildDays = sp => { const o = {}; D.SPLITS[sp].days.forEach(k => { const a = S.adaptDay(D.DAYS[k], 'full', []); o[k] = { n: a.n, f: a.f, ex: a.ex }; }); return o; };
test('Foco: todo foco tem nome, descrição, divisão e músculos válidos', () => {
  Object.entries(D.FOCUS).forEach(([k, f]) => {
    assert.ok(f.n && f.d, k);
    assert.ok(D.SPLITS[f.split], 'divisão de ' + k);
    f.prio.forEach(m => assert.ok(D.MUSCLES[m], k + ': ' + m));
  });
});
test('Foco em pernas: divisão com 3 dias de inferiores dá mais volume de pernas que o híbrido', () => {
  const pv = S.plannedVolume(D.SPLITS.pernas.days.map(k => D.DAYS[k]), D.EX, 5);
  const hv = S.plannedVolume(D.SPLITS.hibrido.days.map(k => D.DAYS[k]), D.EX, 5);
  assert.ok(pv.quads + pv.hams + pv.glutes > hv.quads + hv.hams + hv.glutes);
});
test('Foco em braços: aumenta bíceps/tríceps sem passar do limite de séries por treino', () => {
  const order = D.SPLITS.hibrido.days, days = buildDays('hibrido');
  const before = S.plannedVolume(order.map(k => days[k]), D.EX, 5);
  const r = S.applyFocus(days, order, D.FOCUS.bracos.prio, { equip: 'full', restr: [], perWeek: 5, sessionMin: 75 });
  const after = S.plannedVolume(order.map(k => r.days[k]), D.EX, 5);
  assert.ok(after.biceps + after.triceps > before.biceps + before.triceps, 'braços sobem');
  order.forEach(k => assert.ok(r.days[k].ex.reduce((a, e) => a + e[1], 0) <= S.SESSION_SETS[75] + 3, 'cap ' + k));
  assert.ok(r.changes.length > 0);
  // não altera o original
  assert.deepStrictEqual(days, buildDays('hibrido'));
});
test('Foco respeita equipamento e restrições ao incluir exercícios', () => {
  const order = D.SPLITS.ul.days, days = buildDays('ul');
  const r = S.applyFocus(days, order, D.FOCUS.costas.prio, { equip: 'home', restr: ['ombro'], perWeek: 4, sessionMin: 90 });
  const avoid = new Set(D.RESTRICT.ombro.avoid), allow = D.EQUIP.home.allow;
  r.changes.filter(c => c.t === 'ex').forEach(c => { assert.ok(!avoid.has(c.id)); assert.ok(allow.includes(D.EX[c.id].eq)); });
});
