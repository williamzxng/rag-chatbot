-- Apply after configuring document metadata. Old uploads use the original 500/0 split.
begin;
alter table public.documents
  add column if not exists chunk_size integer not null default 500 check (chunk_size between 32 and 2000),
  add column if not exists chunk_overlap integer not null default 0 check (chunk_overlap between 0 and chunk_size / 2);
grant select (chunk_size, chunk_overlap) on public.documents to rag_document_writer;

-- Called inside the same transaction that inserts the replacement chunk vectors.
create or replace function rag_private.prepare_chunks(target uuid, new_size integer, new_overlap integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare current_doc public.documents%rowtype;
begin
  select * into strict current_doc from public.documents where id = target for update;
  if (current_doc.chunk_size, current_doc.chunk_overlap) = (new_size, new_overlap) then return false; end if;
  update public.documents set chunk_size = new_size, chunk_overlap = new_overlap where id = target;
  delete from public.chunks where document_id = target;
  return true;
end;
$$;

create or replace function rag_private.match_chunks(question extensions.vector, selected_ids uuid[], match_count integer)
returns table (filename text, chunk_number integer, content text, similarity double precision, chunk_size integer, chunk_overlap integer)
language sql stable security definer set search_path = '' as $$
  select d.filename, c.chunk_number, c.content, 1 - (c.embedding operator(extensions.<=>) question),
         d.chunk_size, d.chunk_overlap
  from public.chunks c join public.documents d on d.id = c.document_id
  where (selected_ids is null or c.document_id = any(selected_ids)) and extensions.vector_norm(c.embedding) > 0
  order by c.embedding operator(extensions.<=>) question, c.document_id, c.chunk_number
  limit least(greatest(match_count, 1), 8);
$$;

revoke all on function rag_private.prepare_chunks(uuid, integer, integer),
  rag_private.match_chunks(extensions.vector, uuid[], integer) from public, anon, authenticated, service_role;
grant execute on function rag_private.prepare_chunks(uuid, integer, integer),
  rag_private.match_chunks(extensions.vector, uuid[], integer) to rag_document_writer;
commit;
