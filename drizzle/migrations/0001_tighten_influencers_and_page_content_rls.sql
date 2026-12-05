DROP POLICY IF EXISTS "Public can read influencers" ON public.influencers;
CREATE POLICY "Public read active influencers" ON public.influencers
  FOR SELECT TO anon USING (active IS TRUE);
CREATE POLICY "Auth read influencers" ON public.influencers
  FOR SELECT TO authenticated USING (active IS TRUE OR (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Public read page_content" ON public.page_content;
CREATE POLICY "Public read public page_content" ON public.page_content
  FOR SELECT TO anon USING (key NOT LIKE 'private:%' AND char_length(btrim(key)) > 0);
CREATE POLICY "Auth read page_content" ON public.page_content
  FOR SELECT TO authenticated USING ((key NOT LIKE 'private:%' AND char_length(btrim(key)) > 0) OR (select public.has_role((select auth.uid()), 'admin')));