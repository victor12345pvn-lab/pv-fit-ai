-- PV FIT AI — banco de dados (Supabase / PostgreSQL)
-- Execute no Supabase: SQL Editor → New query → cole tudo → Run.
-- Cada usuário tem seus documentos (perfil, dias, treinos, medidas, chat).
-- Row Level Security garante que cada pessoa só lê e grava os próprios dados.

create table if not exists public.pv_docs (
  user_id    uuid        not null references auth.users (id) on delete cascade,
  id         text        not null check (id ~ '^(core|body|chat|cardio|d-[0-9]{4}-[0-9]{2}|w-[0-9]{4}-[0-9]{2})$'),
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.pv_docs enable row level security;

-- Acesso pela API só para quem está logado (as regras abaixo limitam cada um aos próprios dados).
-- Funciona mesmo com "Grant API access to new tables automatically" desligado.
revoke all on public.pv_docs from anon;
grant select, insert, update, delete on public.pv_docs to authenticated;

drop policy if exists "pv_docs_select_own" on public.pv_docs;
drop policy if exists "pv_docs_insert_own" on public.pv_docs;
drop policy if exists "pv_docs_update_own" on public.pv_docs;
drop policy if exists "pv_docs_delete_own" on public.pv_docs;

create policy "pv_docs_select_own" on public.pv_docs for select using (auth.uid() = user_id);
create policy "pv_docs_insert_own" on public.pv_docs for insert with check (auth.uid() = user_id);
create policy "pv_docs_update_own" on public.pv_docs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "pv_docs_delete_own" on public.pv_docs for delete using (auth.uid() = user_id);

-- Limite de tamanho por documento (proteção contra abuso): 1 MB
alter table public.pv_docs drop constraint if exists pv_docs_size;
alter table public.pv_docs add constraint pv_docs_size check (pg_column_size(data) < 1048576);

-- Excluir a própria conta (botão "Excluir minha conta" no app).
-- Apaga o usuário do login; os documentos dele somem junto (on delete cascade). Libera o e-mail para novo cadastro.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'não autenticado';
  end if;
  delete from public.pv_docs where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
