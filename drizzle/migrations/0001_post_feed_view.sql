CREATE INDEX read_markers_post_idx ON public.read_markers (post_id);

CREATE VIEW public.post_feed WITH (security_invoker = true) AS
SELECT p.id, p.category, p.title, left(p.body, 280) AS preview, p.author_id, p.source, p.source_url,
       (p.pdf_path IS NOT NULL) AS has_pdf, p.created_at,
       (SELECT count(*) FROM public.squawks s WHERE s.post_id = p.id)::integer AS squawk_count,
       (SELECT count(*) FROM public.post_readers r WHERE r.post_id = p.id AND r.last_seen > now() - interval '45 seconds')::integer AS readers
FROM public.posts p;
REVOKE ALL ON public.post_feed FROM anon, authenticated;
GRANT SELECT ON public.post_feed TO service_role;