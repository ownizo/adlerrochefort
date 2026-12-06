-- Pedidos de cotação recebidos pelo servidor MCP público (adlerrochefort.com/mcp)
-- e respetivos estados. Aplicada em produção a 2026-12-06 (Supabase MCP).
alter table public.quote_requests
  add column if not exists origem text not null default 'site',
  add column if not exists codigo text,
  add column if not exists produto text,
  add column if not exists pais text,
  add column if not exists estado_pedido text,
  add column if not exists estado_atualizado_em timestamptz,
  add column if not exists info_em_falta text,
  add column if not exists notas_internas text,
  add column if not exists agente text;

alter table public.quote_requests
  add constraint quote_requests_origem_chk check (origem in ('site','mcp')),
  add constraint quote_requests_estado_pedido_chk check (estado_pedido is null or estado_pedido in
    ('recebido','pendente_cliente','em_analise','pendente_seguradora','proposta_enviada','pendente_documentos','emitida','encerrado')),
  add constraint quote_requests_mcp_fields_chk check (origem <> 'mcp' or (codigo is not null and produto is not null and estado_pedido is not null));

create unique index if not exists quote_requests_codigo_uidx on public.quote_requests (codigo) where codigo is not null;
create index if not exists quote_requests_origem_created_idx on public.quote_requests (origem, created_at desc);
create index if not exists quote_requests_mcp_email_idx on public.quote_requests ((lower(dados_comuns->>'email'))) where origem = 'mcp';

create table if not exists public.quote_request_status_history (
  id uuid primary key default gen_random_uuid(),
  quote_request_id uuid not null references public.quote_requests(id) on delete cascade,
  estado text not null check (estado in ('recebido','pendente_cliente','em_analise','pendente_seguradora','proposta_enviada','pendente_documentos','emitida','encerrado')),
  info_em_falta text,
  actor text not null default 'system',
  email_enviado boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists quote_request_status_history_qr_idx on public.quote_request_status_history (quote_request_id, created_at);
alter table public.quote_request_status_history enable row level security;
