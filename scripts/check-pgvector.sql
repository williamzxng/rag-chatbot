-- Run this read-only check in the project's Supabase SQL Editor.
select
  extversion as version,
  1 - ('[1,0]'::extensions.vector operator(extensions.<=>) '[1,0]'::extensions.vector) as same_direction,
  1 - ('[1,0]'::extensions.vector operator(extensions.<=>) '[0,1]'::extensions.vector) as right_angle
from pg_extension
where extname = 'vector';
