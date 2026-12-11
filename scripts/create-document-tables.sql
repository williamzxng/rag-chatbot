-- Setup for a fresh database with pgvector enabled in the extensions schema.
begin;

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  filename text not null check (btrim(filename) <> ''),
  created_at timestamptz not null default now()
);

create table public.chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  chunk_number integer not null check (chunk_number >= 1),
  content text not null check (btrim(content) <> ''),
  embedding extensions.vector(1536),
  unique (document_id, chunk_number)
);

alter table public.documents enable row level security;
alter table public.chunks enable row level security;
revoke all on table public.documents, public.chunks from public, anon, authenticated;

commit;
