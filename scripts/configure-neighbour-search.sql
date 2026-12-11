-- Install after configure-retrieval-settings.sql. Existing files do not need re-embedding.
begin;
create or replace function rag_private.match_chunk_windows(
  question extensions.vector, selected_ids uuid[], match_count integer, cutoff double precision
)
returns table (document_id uuid, filename text, chunk_number integer, content text, similarity double precision,
               chunk_size integer, chunk_overlap integer, match_rank integer, included boolean)
language sql stable security definer set search_path = '' as $$
  with closest as materialized (
    select c.document_id, c.chunk_number, c.embedding operator(extensions.<=>) question as distance
    from public.chunks c
    where (selected_ids is null or c.document_id = any(selected_ids)) and extensions.vector_norm(c.embedding) > 0
    order by distance, c.document_id, c.chunk_number
    limit least(greatest(match_count, 1), 8)
  ), seeds as (
    select s.*, (row_number() over (order by distance, s.document_id, s.chunk_number))::integer as rank
    from closest s
  ), positions as (
    select s.document_id, s.chunk_number + offset_num as num,
           min(s.rank) filter (where offset_num = 0) as match_rank,
           bool_or(1 - s.distance >= cutoff) as included
    from seeds s cross join (values (-1), (0), (1)) offsets(offset_num)
    where offset_num = 0 or 1 - s.distance >= cutoff
    group by s.document_id, s.chunk_number + offset_num
  )
  select p.document_id, d.filename, c.chunk_number, c.content, 1 - (c.embedding operator(extensions.<=>) question),
         d.chunk_size, d.chunk_overlap, p.match_rank, p.included
  from positions p join public.chunks c on c.document_id = p.document_id and c.chunk_number = p.num
  join public.documents d on d.id = p.document_id
  order by p.included desc, p.document_id, c.chunk_number;
$$;
revoke all on function rag_private.match_chunk_windows(extensions.vector, uuid[], integer, double precision)
  from public, anon, authenticated, service_role;
grant execute on function rag_private.match_chunk_windows(extensions.vector, uuid[], integer, double precision)
  to rag_document_writer;
commit;
