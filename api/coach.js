/* PV FIT AI — função do AI Coach (Vercel Serverless Function).
   A chave da API fica só no servidor (variável de ambiente ANTHROPIC_API_KEY) e nunca vai para o celular.
   Só responde a usuários logados no app (token do Supabase conferido a cada chamada).
   Variáveis na Vercel: ANTHROPIC_API_KEY (obrigatória para a IA), SUPABASE_URL, SUPABASE_ANON_KEY,
   ANTHROPIC_MODEL (opcional, padrão claude-haiku-5-5), AI_DAILY_LIMIT (opcional, perguntas por pessoa por dia, padrão 40),
   AI_ALLOWED_EMAILS (opcional): e-mails separados por vírgula que podem usar a IA paga pelo dono. Se definido, só eles usam;
   os demais usam a IA grátis com a própria chave do Google, ou o motor local. */
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
const LIMIT = +process.env.AI_DAILY_LIMIT || 40;
const usage = new Map(); // limite simples por instância (melhor esforço)
const ALLOWED = (process.env.AI_ALLOWED_EMAILS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);

/* Confere o login no Supabase e devolve { id, email } ou null */
async function whoIs(auth) {
  const sbUrl = process.env.SUPABASE_URL, sbKey = process.env.SUPABASE_ANON_KEY;
  if (!sbUrl || !sbKey || !/^Bearer\s+\S+/.test(auth || '')) return null;
  const u = await fetch(sbUrl.replace(/\/$/, '') + '/auth/v1/user', { headers: { Authorization: auth, apikey: sbKey } });
  if (!u.ok) return null;
  const j = await u.json();
  return { id: j.id, email: String(j.email || '').toLowerCase() };
}
const allowed = who => !!who && (!ALLOWED.length || ALLOWED.includes(who.email));

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const hasKey = !!process.env.ANTHROPIC_API_KEY;
  if (req.method === 'GET') {
    // Com lista de e-mails, só diz "IA ativa" para quem está nela (o app manda o login junto)
    let ok = hasKey;
    if (hasKey && ALLOWED.length) { try { ok = allowed(await whoIs(req.headers.authorization)); } catch (e) { ok = false; } }
    return res.status(200).json({ ok: true, ai: ok, images: ok });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });
  if (!hasKey) return res.status(503).json({ code: 'not_granted', error: 'IA não configurada neste site' });

  // 1) Confere o login no Supabase
  const auth = req.headers.authorization || '';
  const sbUrl = process.env.SUPABASE_URL, sbKey = process.env.SUPABASE_ANON_KEY;
  if (!sbUrl || !sbKey) return res.status(503).json({ code: 'not_granted', error: 'Supabase não configurado no servidor' });
  if (!/^Bearer\s+\S+/.test(auth)) return res.status(401).json({ code: 'not_granted', error: 'Faça login para usar o AI Coach' });
  let uid;
  try {
    const who = await whoIs(auth);
    if (!who) return res.status(401).json({ code: 'not_granted', error: 'Sessão expirada: entre de novo' });
    if (!allowed(who)) return res.status(403).json({ code: 'not_granted', error: 'A IA deste site é só para o dono. Ative a IA grátis com sua chave do Google' });
    uid = who.id;
  } catch (e) { return res.status(502).json({ error: 'Falha ao verificar o login' }); }

  // 2) Limite diário por pessoa
  const day = new Date().toISOString().slice(0, 10), k = uid + ':' + day, n = (usage.get(k) || 0) + 1;
  usage.set(k, n);
  if (n > LIMIT) return res.status(429).json({ code: 'rate_limited', error: `Limite de ${LIMIT} perguntas por dia atingido` });

  // 3) Valida o pedido
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const msgs = Array.isArray(body.messages) ? body.messages : [];
  if (!msgs.length || msgs.length > 20) return res.status(400).json({ error: 'Pedido inválido' });
  const clean = msgs.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: typeof m.content === 'string' ? m.content.slice(0, 60000) : m.content }));
  if (clean[clean.length - 1].role !== 'user') return res.status(400).json({ error: 'A última mensagem deve ser do usuário' });
  if (JSON.stringify(clean).length > 3500000) return res.status(413).json({ error: 'Pedido muito grande' });

  // 4) Chama a API da Anthropic
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: Math.min(8000, Math.max(1200, +body.maxTokens || 1200)), messages: clean })
    });
    const j = await r.json();
    if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ code: r.status === 429 ? 'rate_limited' : 'unavailable', error: (j.error && j.error.message) || 'Falha na IA' });
    return res.status(200).json({ text: (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('') });
  } catch (e) { return res.status(502).json({ code: 'unavailable', error: 'IA indisponível no momento' }); }
};
