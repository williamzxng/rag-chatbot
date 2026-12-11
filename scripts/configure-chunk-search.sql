-- Run in the project's SQL Editor after configuring the document writer.
begin;
create schema if not exists rag_private;

create or replace function rag_private.best_chunk(
  question_embedding extensions.vector,
  selected_document uuid default null
)
returns table (filename text, chunk_number integer, content text, similarity double precision)
language sql stable security definer
set search_path = ''
as $$
  select d.filename, c.chunk_number, c.content,
         1 - (c.embedding operator(extensions.<=>) question_embedding) as similarity
  from public.chunks as c
  join public.documents as d on d.id = c.document_id
  where (selected_document is null or c.document_id = selected_document)
    and extensions.vector_norm(c.embedding) > 0
  order by c.embedding operator(extensions.<=>) question_embedding,
           c.document_id, c.chunk_number
  limit 1;
$$;

revoke all on function rag_private.best_chunk(extensions.vector, uuid) from public, anon, authenticated;
grant usage on schema rag_private to rag_document_writer;
grant execute on function rag_private.best_chunk(extensions.vector, uuid) to rag_document_writer;
commit;
