-- Run once as the project administrator after creating documents and chunks.
-- Set a strong password separately for this login, then put its connection
-- string in SUPABASE_DATABASE_URL in the server's .env.local.
begin;

create role rag_document_writer login;
grant usage on schema public, extensions to rag_document_writer;
grant insert (id, filename), select (id) on public.documents to rag_document_writer;
grant insert (document_id, chunk_number, content, embedding) on public.chunks to rag_document_writer;

create policy writer_insert_documents on public.documents
  for insert to rag_document_writer with check (true);
create policy writer_check_document_ids on public.documents
  for select to rag_document_writer using (true);
create policy writer_insert_chunks on public.chunks
  for insert to rag_document_writer with check (true);

commit;
