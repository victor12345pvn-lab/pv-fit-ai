# PV FIT AI

**Sua evolução. Sua estratégia. Sua melhor versão.**

Central pessoal de treino, nutrição, hidratação, sono, cardio e evolução corporal. É um site instalável (PWA) que funciona no iPhone, no Android e no computador, e cada pessoa tem a própria conta.

---

## Como funciona

| Peça | Serviço (grátis) | Para quê |
|---|---|---|
| Código | **GitHub** (`pv-fit-ai`) | Guarda o app |
| Site | **Vercel** | Deixa o app no ar com endereço fixo (`https://pv-fit-ai.vercel.app`) e roda a função do AI Coach |
| Contas e dados | **Supabase** | Login por e-mail e senha; os dados de cada pessoa ficam privados (Row Level Security) e sincronizam entre aparelhos |
| IA (opcional) | **Anthropic API** | AI Coach com IA generativa e análise de refeição por foto. Cobrado por uso |

Sem Supabase configurado, o app funciona do mesmo jeito, mas os dados ficam só no aparelho de cada pessoa. Sem a chave da Anthropic, o AI Coach responde pelo motor de regras do app.

---

## Publicar (passo a passo)

### 1. Supabase (banco e login)
1. Em supabase.com → **New project** (região *South America – São Paulo*).
2. **SQL Editor → New query**: cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. **Authentication → Sign In / Providers → Email**: deixe ativo. Para as pessoas entrarem sem precisar confirmar o e-mail, desligue *Confirm email*.
4. **Project Settings → API Keys**: copie a **Project URL** e a **Publishable key** (`sb_publishable_…`; em projetos antigos, a *anon public key* da aba *Legacy*) e cole em `config.js`:
   ```js
   window.PV_CONFIG = { supabaseUrl: 'https://xxxx.supabase.co', supabaseAnonKey: 'sb_publishable_...', aiEndpoint: '/api/coach' };
   ```
   Essa chave é pública por natureza: quem protege os dados são as regras do `schema.sql`. **Nunca** use a *Secret key* (`sb_secret_…`) nem a *service_role* no app.

### 2. Vercel (site no ar)
1. Em vercel.com, entre **com o GitHub** → **Add New → Project** → escolha o repositório `pv-fit-ai` → **Deploy**. Não precisa configurar build: o site é estático e a pasta `api/` vira a função do AI Coach automaticamente.
2. Depois de publicado, em **Settings → Domains** dá para trocar o nome do endereço.
3. No Supabase, em **Authentication → URL Configuration → Site URL**, coloque o endereço da Vercel.

### 3. IA sem custo para o dono do app (recomendado)
Cada pessoa pode ativar a IA com uma **chave gratuita do Google Gemini em nome dela**: Central → Integrações → **Ativar IA grátis** (ou no AI Coach). A chave fica só no aparelho da pessoa, as chamadas vão direto ao Google e não usam créditos de ninguém. Aviso: no plano gratuito, o Google pode usar o conteúdo enviado para melhorar os produtos dele (o app avisa antes).

### 3b. AI Coach pago pelo dono do app (opcional)
1. Crie uma chave em console.anthropic.com (**API Keys**) e defina um limite de gasto mensal em **Billing → Limits**.
2. Na Vercel: **Settings → Environment Variables**, adicione:
   - `ANTHROPIC_API_KEY` = sua chave (**fica só no servidor, nunca no app**)
   - `SUPABASE_URL` = a mesma Project URL
   - `SUPABASE_ANON_KEY` = a mesma publishable key do `config.js`
   - opcional: `AI_DAILY_LIMIT` (perguntas por pessoa por dia, padrão 40) e `ANTHROPIC_MODEL` (padrão `claude-haiku-5-5`)
   - opcional: `AI_ALLOWED_EMAILS` = seu e-mail (ou vários, separados por vírgula). Assim **só você** usa a IA paga; os outros usam a IA grátis com a chave do Google deles
3. **Deployments → ⋯ → Redeploy**.

A função só responde a quem está logado no app e respeita o limite diário por pessoa. Todo o uso de todos os usuários é cobrado na sua conta da Anthropic.

---

## Instalar no celular
- **iPhone:** abra o endereço no **Safari** → **Compartilhar** → **Adicionar à Tela de Início**.
- **Android:** Chrome → menu ⋮ → **Instalar app**.

O app abre em tela cheia, com ícone próprio, e funciona offline. Para compartilhar, basta mandar o endereço: cada pessoa cria a própria conta.

## Trazer dados de outra versão
Na versão antiga: **Central → Dados → Exportar tudo**. Na nova, depois de entrar na conta: **Central → Dados → Restaurar** e escolha o arquivo. Os dados vão para a sua conta e sincronizam.

## Atualizar o app
Cada alteração enviada ao GitHub publica uma versão nova na Vercel automaticamente. Os arquivos de código têm a versão no nome (`js/*.v13.js`) para o celular nunca ficar com código antigo do cache. Ao mudar o código, troque o sufixo nos arquivos, no `index.html` e no `sw.js`.

---

## Estrutura
```
index.html  config.js  manifest.webmanifest  sw.js  vercel.json
api/coach.js            função do AI Coach (Vercel)
css/app.v13.css
js/data.v13.js           exercícios, divisões, focos, alimentos TACO, cardápios
js/engine.v13.js         motor de cálculo (testável)
js/ui.v13.js  js/store.v13.js  js/app.v13.js  js/health.v13.js  js/app2.v13.js
js/extra.v13.js          código de barras/rótulo, PDF, Apple Saúde (Atalhos), alarmes
js/vendor/              Supabase, pdf.js, zxing e jsPDF (incluídos, sem depender de CDN)
supabase/schema.sql     tabela + regras de acesso (RLS)
tests/engine.test.js    74 testes (node --test tests/engine.test.js)
icons/
```

## Metodologia (resumo)
- **Metas:** TMB por Mifflin-St Jeor (Katch-McArdle com % de gordura). A fase (cutting, definição, recomposição, ganho) é decidida pela composição corporal.
- **Alimentos:** Tabela TACO 4ª ed.; substituições por equivalência do macronutriente principal.
- **Cargas:** dupla progressão. A carga sobe só quando todas as séries chegam ao topo da faixa com o RIR certo, nunca só porque o tempo passou.
- **Análise:** % do esperado = 40% frequência + 30% volume + 30% cumprimento da prescrição.
- **Foco:** a pessoa escolhe até 3 focos (ou escreve). O foco define a divisão recomendada, o volume extra dos músculos-alvo (realocado de músculos fora do foco até a manutenção) e a dose de abdômen: 14–18 séries/semana com foco em abdômen ou Shape em V, manutenção nos outros. Técnicas (drop set, rest-pause, bi-set, falha) ficam marcadas no programa e têm registro próprio (quedas e mini-séries).
- **Central Saúde:** exames com semáforo (verde, amarelo, vermelho) por diretriz (SBPC/ML-SBEM vitamina D, ASH ferritina, ADA/SBD glicose, OMS hemoglobina, SBC lipídios) ou pela faixa do laudo; compara com o exame anterior e ajusta a dieta (ex.: mais ferro e vitamina C, carboidratos integrais). Não diagnostica nem prescreve.
- **Ciclos:** "Novo ciclo" guarda o período atual e recomeça a tela do zero sem apagar nada.
- **Cardio:** kcal do relógio quando informadas; senão estimativa por FC (Keytel), velocidade (ACSM) ou METs, com calibração pessoal.

## Limites honestos
- Notificações com o app totalmente fechado: use os alarmes do Calendário (.ics) de água, treino e refeições. Push de servidor exigiria um serviço de notificações.
- Apple Saúde / Apple Watch: por um atalho do app Atalhos (passo a passo dentro do app). Leitura direta do HealthKit só com app nativo.
- Leitura de laudo, rótulo e foto de refeição usam a IA: no site próprio, só com a `ANTHROPIC_API_KEY` na Vercel.
- Fotos de evolução e anexos ficam só no aparelho (privacidade).

> Estimativas para apoio. Não substitui avaliação médica, nutricional ou de educador físico.
