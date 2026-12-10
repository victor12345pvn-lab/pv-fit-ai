/* PV FIT AI — persistência: banco privado do usuário (nuvem) + cache local + fotos no aparelho. */
(function () {
  const PV = window.PV;
  const LS = 'pvfit-ai-v1';
  const St = PV.store = { db: null, uid: null, mode: 'local', status: 'carregando', docs: {}, dirty: new Set(), writing: {}, again: {}, timers: {}, onChange: null, gotRemote: false };

  St.defaults = id => {
    if (id === 'core') return {
      v: 1, onboarded: false,
      profile: {
        name: '', sex: 'm', age: 31, height: 170, weight: 72, bf: '', waist: '', neck: '', hip: '', shoulders: '',
        goalMode: 'auto', goal: 'definicao', targetWeight: '', deadline: '', exp: 3, level: 'intermediario',
        trainDays: [1, 2, 3, 4, 5], trainTime: '18:00', sessionMin: 75, equip: 'full', restr: [], restrNote: '',
        act: 'moderado', routine: 'sentado', sweat: 'media', heat: 'normal', waterManual: '', medicalWater: false,
        foodRestr: '', budget: 'medio', sleepAvg: 7, kcalAdj: 0, aesthetic: ''
      },
      settings: { theme: 'dark', meals: null, variant: 0, waterRemind: 2, sound: true, aiOn: true },
      program: null, programHist: [], supps: [], customFoods: [], favorites: [], pantry: [], exclude: [], shopChecked: {},
      active: null, lastCheckin: null, appliedAdj: []
    };
    if (id === 'body') return { weights: [], meas: [], checkins: [] };
    if (id === 'chat') return { msgs: [] };
    if (id.startsWith('d-')) return { days: {} };
    if (id.startsWith('w-')) return { sessions: [] };
    if (id === 'cardio') return { list: [] };
    return {};
  };
  /* Junta documento da nuvem (remoto) com o local, sem perder registros: listas são unidas por id/data. */
  St.merge = (id, remote, local) => {
    if (!local) return remote;
    const byKey = (a, b, k) => { const m = new Map(); (a || []).forEach(x => m.set(x[k], x)); (b || []).forEach(x => { if (!m.has(x[k])) m.set(x[k], x); }); return Array.from(m.values()); };
    if (id === 'core') { if (remote.onboarded) { if (local.active && !remote.active) remote.active = local.active; return remote; } return local.onboarded ? local : remote; }
    if (id.startsWith('w-')) { remote.sessions = byKey(remote.sessions, local.sessions, 'id').sort((a, b) => (a.start || 0) - (b.start || 0)); return remote; }
    if (id === 'cardio') { remote.list = byKey(remote.list, local.list, 'id'); return remote; }
    if (id === 'body') { remote.weights = byKey(remote.weights, local.weights, 'd'); remote.meas = byKey(remote.meas, local.meas, 'd'); remote.checkins = byKey(remote.checkins, local.checkins, 'd'); remote.exams = byKey(remote.exams, local.exams, 'id'); if (!remote.exams.length) delete remote.exams; return remote; }
    if (id.startsWith('d-')) {
      remote.days = remote.days || {};
      Object.keys(local.days || {}).forEach(day => {
        const r = remote.days[day], l = local.days[day];
        if (!r) { remote.days[day] = l; return; }
        r.log = byKey(r.log, l.log, 'id'); r.water = (r.water || []).length >= (l.water || []).length ? r.water : l.water;
        if (!r.rec && l.rec) r.rec = l.rec;
      });
      return remote;
    }
    if (id === 'chat') { remote.msgs = byKey(remote.msgs, local.msgs, 'at').sort((a, b) => a.at - b.at).slice(-60); return remote; }
    return remote;
  };
  St.doc = id => { if (!St.docs[id]) St.docs[id] = St.defaults(id); return St.docs[id]; };
  St.ids = prefix => Object.keys(St.docs).filter(k => k.startsWith(prefix)).sort();

  function saveLocal() { try { localStorage.setItem(St.lsKey(), JSON.stringify(St.docs)); } catch (e) { /* armazenamento local indisponível */ } }
  function loadLocal() { try { const s = localStorage.getItem(St.lsKey()); if (s) St.docs = JSON.parse(s) || {}; } catch (e) { St.docs = {}; } }

  /* Alterações ainda não confirmadas na nuvem ficam marcadas entre visitas, para nunca serem perdidas ao reconectar. */
  const PK = 'pvfit-pending';
  St.pending = (() => { try { return new Set(JSON.parse(localStorage.getItem(PK) || '[]')); } catch (e) { return new Set(); } })();
  const savePending = () => { try { localStorage.setItem(PK, JSON.stringify(Array.from(St.pending))); } catch (e) { /* ignore */ } };
  St.mut = (id, fn) => {
    fn(St.doc(id));
    St.dirty.add(id); St.pending.add(id); savePending();
    clearTimeout(St.timers.local); St.timers.local = setTimeout(saveLocal, 250);
    clearTimeout(St.timers[id]); St.timers[id] = setTimeout(() => flush(id), 700);
  };
  St.flushAll = () => { Array.from(St.dirty).forEach(id => { clearTimeout(St.timers[id]); flush(id); }); saveLocal(); };

  async function flush(id) {
    if (St.backend === 'supabase') return flushSb(id);
    if (!St.db || !St.uid) { St.dirty.delete(id); return; }
    if (St.writing[id]) { St.again[id] = true; return; }
    St.writing[id] = true;
    const data = PV.clone(St.docs[id]);
    let tries = 0;
    while (tries < 2) {
      try {
        await St.db.collection('data/users/' + St.uid).doc(id).set(data);
        if (!St.again[id]) { St.dirty.delete(id); St.pending.delete(id); savePending(); }
        break;
      } catch (e) {
        tries++;
        if (e && e.code === 'quota_exceeded') { PV.toast('Espaço do banco cheio: exporte um backup e apague dados antigos.', 'bad'); break; }
        if (e && (e.code === 'invalid_argument' || e.code === 'revoked' || e.code === 'not_granted')) { St.mode = 'local'; St.status = 'somente-local'; break; }
        await new Promise(r => setTimeout(r, 800 + Math.random() * 800));
      }
    }
    St.writing[id] = false;
    if (St.again[id]) { St.again[id] = false; flush(id); }
  }

  /* Backends: 'claude' (artefato no Claude), 'supabase' (site próprio com conta) ou 'local' (site próprio, só no aparelho). */
  const CFG = window.PV_CONFIG || {};
  St.inClaude = !!(window.claude && window.claude.use) && !CFG.forceStandalone;
  St.hasSupabase = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  St.backend = St.inClaude ? 'claude' : (St.hasSupabase && !localOnlyChosen() ? 'supabase' : 'local');
  function localOnlyChosen() { try { return localStorage.getItem('pvfit-localonly') === '1'; } catch (e) { return false; } }
  if (St.backend === 'supabase') St.status = 'conectando';
  St.lsKey = () => LS + (St.backend === 'supabase' && St.uid ? ':' + St.uid : '');

  async function flushSb(id) {
    if (!St.sb || !St.uid) return;
    if (St.writing[id]) { St.again[id] = true; return; }
    St.writing[id] = true;
    const { error } = await St.sb.from('pv_docs').upsert({ user_id: St.uid, id, data: PV.clone(St.docs[id]), updated_at: new Date().toISOString() });
    if (!error && !St.again[id]) { St.dirty.delete(id); St.pending.delete(id); savePending(); }
    if (error) { St.status = 'offline'; setTimeout(() => flushSb(id), 5000); }
    else if (St.status === 'offline') St.status = 'nuvem';
    St.writing[id] = false;
    if (St.again[id]) { St.again[id] = false; flushSb(id); }
  }
  if (St.backend !== 'supabase') loadLocal(); // abre já com os dados do aparelho, sem piscar a tela inicial
  St.init = async () => {
    loadLocal();
    if (!St.docs.core) St.doc('core');
    if (St.backend === 'local' && !CFG.forceStandalone && !St.hasSupabase) {
      // o runtime do Claude pode chegar depois dos scripts: espera até 4 s antes de assumir "só no aparelho"
      for (let i = 0; i < 40 && !(window.claude && window.claude.use); i++) await new Promise(r => setTimeout(r, 100));
      if (window.claude && window.claude.use) { St.inClaude = true; St.backend = 'claude'; }
    }
    if (St.backend === 'local') { St.status = 'aparelho'; return; }
    if (St.backend === 'supabase') return initSupabase();
    St.status = 'local';
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const uid = user ? await user.id() : null;
      if (!db || !uid) { St.status = 'somente-local'; St.onChange && St.onChange('status'); return; }
      St.db = db; St.uid = uid; St.mode = 'cloud'; St.status = 'sincronizando';
      St.pending.forEach(id => { if (St.docs[id]) St.dirty.add(id); });
      St.onChange && St.onChange('status');
      const timer = setTimeout(() => { if (!St.gotRemote) { St.status = 'offline'; St.onChange && St.onChange('status'); } }, 10000);
      db.collection('data/users/' + uid).onSnapshot(snap => {
        let changed = false;
        const firstFull = !snap.metadata.fromCache && !St.gotRemote;
        snap.docs.forEach(d => {
          if (!d.exists || St.writing[d.id]) return;
          const data = d.data();
          if (St.dirty.has(d.id)) {
            if (!firstFull) return;
            // primeira sincronização com alterações locais pendentes: junta sem perder nada da nuvem
            St.docs[d.id] = St.merge(d.id, PV.clone(data), St.docs[d.id]); changed = true; return;
          }
          if (JSON.stringify(St.docs[d.id]) !== JSON.stringify(data)) { St.docs[d.id] = PV.clone(data); changed = true; }
        });
        if (firstFull) {
          St.gotRemote = true; clearTimeout(timer); St.status = 'nuvem';
          const remote = new Set(snap.docs.map(d => d.id));
          Object.keys(St.docs).forEach(id => { if (!remote.has(id) && St.docs[id] && St.pending.has(id) && (id !== 'core' || St.docs.core.onboarded)) { St.dirty.add(id); flush(id); } });
          Array.from(St.dirty).forEach(id => { if (remote.has(id)) flush(id); });
          changed = true;
        }
        if (changed) { saveLocal(); St.onChange && St.onChange('data'); }
      }, err => { clearTimeout(timer); St.status = err && err.code === 'revoked' ? 'somente-local' : 'offline'; St.onChange && St.onChange('status'); });
    } catch (e) { St.status = 'somente-local'; St.onChange && St.onChange('status'); }
  };

  /* ---------- Supabase (site próprio com login e sincronização) ---------- */
  function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  async function initSupabase() {
    St.status = 'conectando';
    try {
      if (!window.supabase) await loadScript('js/vendor/supabase-2.120.0.js');
      St.sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true } });
      const { data } = await St.sb.auth.getSession();
      if (data && data.session) await afterLogin(data.session.user);
      else { St.status = 'login'; St.onChange && St.onChange('status'); }
    } catch (e) { St.status = 'offline'; St.backend = 'local'; St.onChange && St.onChange('status'); }
  }
  async function afterLogin(user) {
    St.uid = user.id; St.email = user.email; St.mode = 'cloud'; St.status = 'sincronizando';
    St.docs = {}; loadLocal();
    St.pending.forEach(id => { if (St.docs[id]) St.dirty.add(id); });
    await St.pull(true);
  }
  St.pull = async first => {
    if (!St.sb || !St.uid) return;
    const { data, error } = await St.sb.from('pv_docs').select('id,data');
    if (error) { St.status = 'offline'; St.onChange && St.onChange('status'); return; }
    const remote = new Set();
    (data || []).forEach(r => { remote.add(r.id); if (St.writing[r.id]) return; if (St.dirty.has(r.id)) { if (first) { St.docs[r.id] = St.merge(r.id, r.data, St.docs[r.id]); flush(r.id); } return; } St.docs[r.id] = r.data; });
    if (first) Object.keys(St.docs).forEach(id => { if (!remote.has(id) && St.pending.has(id) && (id !== 'core' || (St.docs.core && St.docs.core.onboarded))) { St.dirty.add(id); flush(id); } });
    St.status = 'nuvem'; saveLocal(); St.onChange && St.onChange('data');
  };
  St.signIn = async (email, pass, create) => {
    const r = create ? await St.sb.auth.signUp({ email, password: pass }) : await St.sb.auth.signInWithPassword({ email, password: pass });
    if (r.error) throw r.error;
    if (!r.data.session) return 'confirm';
    await afterLogin(r.data.session.user);
    try { if (window.PV && PV.initRemoteAI && !(PV.sample && PV.sample.provider === 'gemini')) { PV.sample = null; PV.initRemoteAI(); } } catch (e) { /* segue */ }
    return 'ok';
  };
  St.signOut = async () => { St.flushAll(); try { await St.sb.auth.signOut(); } catch (e) { /* segue */ } if (window.PV && PV.sample && PV.sample.provider !== 'gemini') PV.sample = null; St.uid = null; St.docs = {}; St.status = 'login'; St.onChange && St.onChange('status'); };
  St.useLocalOnly = () => { try { localStorage.setItem('pvfit-localonly', '1'); } catch (e) { /* ignore */ } St.backend = 'local'; St.status = 'aparelho'; St.docs = {}; loadLocal(); if (!St.docs.core) St.doc('core'); St.onChange && St.onChange('data'); };
  St.useAccount = () => { try { localStorage.removeItem('pvfit-localonly'); } catch (e) { /* ignore */ } location.reload(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && St.backend === 'supabase' && St.uid) St.pull(false); });

  /* ---------- Atalhos de domínio ---------- */
  St.core = () => St.doc('core');
  /* Ciclos: o app mostra só o período do ciclo atual (ou de um ciclo antigo em visualização). Nada é apagado. */
  St.range = () => (PV.cycleRange ? PV.cycleRange() : { from: null, to: null });
  St.inView = d => { const r = St.range(); return !!d && (!r.from || d >= r.from) && (!r.to || d <= r.to); };
  St.bodyList = k => (St.doc('body')[k] || []).filter(x => St.inView(x.d));
  St.day = date => { if (!St.inView(date)) return {}; const m = St.docs['d-' + date.slice(0, 7)]; return (m && m.days && m.days[date]) || {}; };
  St.mutDay = (date, fn) => St.mut('d-' + date.slice(0, 7), m => { m.days = m.days || {}; m.days[date] = m.days[date] || {}; fn(m.days[date]); });
  St.allDays = () => { const out = {}; St.ids('d-').forEach(id => Object.entries(St.docs[id].days || {}).forEach(([k, v]) => { if (St.inView(k)) out[k] = v; })); return out; };
  St.allSessions = () => St.ids('w-').flatMap(id => St.docs[id].sessions || []).sort((a, b) => (a.end || a.start) - (b.end || b.start));
  St.sessions = () => St.allSessions().filter(s => St.inView(s.date));
  St.addSession = s => St.mut('w-' + s.date.slice(0, 7), w => { w.sessions = w.sessions || []; w.sessions.push(s); });
  St.delSession = s => St.mut('w-' + s.date.slice(0, 7), w => { w.sessions = (w.sessions || []).filter(x => x.id !== s.id); });
  St.cardio = () => (St.doc('cardio').list || []).filter(c => St.inView(c.d));

  St.exportAll = () => ({ app: 'PV FIT AI', exported: new Date().toISOString(), docs: PV.clone(St.docs) });
  St.importAll = data => {
    if (!data || !data.docs || !data.docs.core) throw new Error('Arquivo inválido');
    Object.keys(data.docs).forEach(id => { if (/^(core|body|chat|cardio|d-\d{4}-\d{2}|w-\d{4}-\d{2})$/.test(id)) St.mut(id, d => { Object.keys(d).forEach(k => delete d[k]); Object.assign(d, data.docs[id]); }); });
  };
  /* Exclui a conta de login (site com Supabase): apaga os dados e o usuário, e libera o e-mail para novo cadastro */
  St.deleteAccount = async () => {
    if (!St.sb || !St.uid) throw new Error('Sem conta conectada');
    const uid = St.uid;
    await St.wipe();
    const { error } = await St.sb.rpc('delete_my_account');
    try { localStorage.removeItem(LS + ':' + uid); localStorage.removeItem('pvfit-gemini-key'); } catch (e) { /* segue */ }
    try { await St.sb.auth.signOut(); } catch (e) { /* segue */ }
    St.uid = null; St.docs = {}; St.status = 'login'; St.onChange && St.onChange('status');
    if (error) throw new Error('Seus dados foram apagados, mas o login não pôde ser removido (' + error.message + ')');
  };
  St.wipe = async () => {
    const ids = Object.keys(St.docs);
    if (St.db && St.uid) { for (const id of ids) { try { await St.db.collection('data/users/' + St.uid).doc(id).delete(); } catch (e) { /* segue */ } } }
    if (St.sb && St.uid) { try { await St.sb.from('pv_docs').delete().eq('user_id', St.uid); } catch (e) { /* segue */ } }
    St.docs = {}; St.dirty.clear(); saveLocal();
    try { await PV.photos.clear(); } catch (e) { /* segue */ }
  };

  /* ---------- Fotos: ficam somente neste aparelho (IndexedDB) ---------- */
  const IDB = 'pvfit-photos';
  function idb() {
    return new Promise((res, rej) => {
      try {
        const r = indexedDB.open(IDB, 1);
        r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' });
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
  }
  const tx = (mode, fn) => idb().then(db => new Promise((res, rej) => { const t = db.transaction('p', mode); const s = t.objectStore('p'); const out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); }));
  PV.photos = {
    list: () => idb().then(db => new Promise((res, rej) => { const r = db.transaction('p').objectStore('p').getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => rej(r.error); })),
    add: p => tx('readwrite', s => s.put(p)),
    del: id => tx('readwrite', s => s.delete(id)),
    clear: () => tx('readwrite', s => s.clear())
  };
})();
