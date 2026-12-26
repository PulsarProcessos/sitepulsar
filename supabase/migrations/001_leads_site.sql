-- =========================================================
-- Leads do site da Pulsar → sistema Pulsar principal
-- Rodar no projeto Supabase do sistema Pulsar principal.
-- =========================================================

create table if not exists public.leads_site (
  id            uuid primary key default gen_random_uuid(),
  criado_em     timestamptz not null default now(),
  nome          text not null check (char_length(nome) between 2 and 120),
  empresa       text not null check (char_length(empresa) between 2 and 160), -- nome da empresa / razão social
  telefone      text not null check (char_length(telefone) between 8 and 30),
  email         text not null check (char_length(email) between 5 and 160),
  mensagem      text not null check (char_length(mensagem) between 3 and 2000),
  origem        text not null default 'site-pulsar',
  pagina        text,
  ip_hash       text,                       -- hash do IP, só para limitar abuso
  status        text not null default 'novo'
                check (status in ('novo', 'em_contato', 'proposta_enviada', 'fechado', 'descartado')),
  responsavel   uuid references auth.users (id),
  observacoes   text,
  atualizado_em timestamptz not null default now()
);

create index if not exists leads_site_criado_em_idx on public.leads_site (criado_em desc);
create index if not exists leads_site_status_idx    on public.leads_site (status);
create index if not exists leads_site_ip_idx        on public.leads_site (ip_hash, criado_em);

-- RLS ligada. NINGUÉM anônimo lê ou escreve direto na tabela:
-- o site grava só pela Edge Function "receber-lead", que usa a service role.
alter table public.leads_site enable row level security;

-- Usuários logados do sistema Pulsar podem ver e atualizar os leads.
-- Ajuste para a regra de papéis do seu sistema (ex.: só admin).
create policy "leads_site_select_autenticado"
  on public.leads_site for select
  to authenticated
  using (true);

create policy "leads_site_update_autenticado"
  on public.leads_site for update
  to authenticated
  using (true)
  with check (true);

-- Mantém atualizado_em em dia.
create or replace function public.leads_site_touch()
returns trigger language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists leads_site_touch on public.leads_site;
create trigger leads_site_touch
  before update on public.leads_site
  for each row execute function public.leads_site_touch();
