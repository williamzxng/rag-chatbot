-- Run after the document writer and chunk search setup.
begin;
grant select (filename) on public.documents to rag_document_writer;

-- Only the server login can call this single-document operation.
-- The foreign key on chunks.document_id removes its passages in the same transaction.
create or replace function rag_private.delete_document(target_id uuid)
returns void
language sql volatile security definer
set search_path = ''
as $$
  delete from public.documents where id = target_id;
$$;
revoke all on function rag_private.delete_document(uuid) from public, anon, authenticated, service_role;
grant execute on function rag_private.delete_document(uuid) to rag_document_writer;
commit;
