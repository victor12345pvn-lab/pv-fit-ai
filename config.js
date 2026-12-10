/* Configuração do PV FIT AI (site próprio).
   Sem Supabase: o app funciona 100%, com os dados salvos no próprio aparelho de cada pessoa.
   Com Supabase (gratuito): login por e-mail e sincronização entre aparelhos.
   Cole aqui a "Project URL" e a "Publishable key" sb_publishable_... (Supabase → Project Settings → API Keys;
   projetos antigos: a "anon public key"). Essa chave é pública por natureza: a proteção dos dados vem das regras RLS do arquivo supabase/schema.sql.
   aiEndpoint: função do AI Coach na Vercel (api/coach.js). Só funciona com a ANTHROPIC_API_KEY configurada na Vercel. */
window.PV_CONFIG = {
  supabaseUrl: 'https://nsezfnewtkwaybgzeygx.supabase.co',
  supabaseAnonKey: 'sb_publishable_wFOGrEXISQByk5adfOLoZQ_fkKPZrPj',
  aiEndpoint: '/api/coach'
};
