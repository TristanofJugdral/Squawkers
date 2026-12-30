CREATE FUNCTION public.squawk_changed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 PERFORM realtime.send('{}'::jsonb, 'changed', 'post:' || NEW.post_id::text, true);
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.squawk_changed() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER squawk_changed AFTER INSERT ON public.squawks FOR EACH ROW EXECUTE FUNCTION public.squawk_changed();
CREATE POLICY "Readers receive post signals" ON realtime.messages FOR SELECT TO authenticated USING (realtime.topic() ~ '^post:[0-9a-f-]{36}$');