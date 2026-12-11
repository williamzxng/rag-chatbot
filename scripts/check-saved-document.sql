-- Change the filename to check your own upload in the Supabase SQL Editor.
select d.id as document_id, d.filename, c.chunk_number, c.content,
       extensions.vector_dims(c.embedding) as dimensions
from public.documents d
join public.chunks c on c.document_id = d.id
where d.filename = 'studio-notes.txt'
order by d.created_at desc, c.chunk_number;
