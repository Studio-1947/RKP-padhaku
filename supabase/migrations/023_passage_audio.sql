-- Pre-generated passage narration for "Listen first".
-- Files are named <sha256 of the passage text>.mp3 (see lib/server/passage-audio.ts).
-- The bucket is public so browsers can stream the files. No storage policies are
-- added by design: only the service role can list, upload, replace or delete them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('passage-audio', 'passage-audio', true, 10485760, array['audio/mpeg'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
