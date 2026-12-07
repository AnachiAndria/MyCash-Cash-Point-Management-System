-- supabase/migrations/20261207000000_fix_permissions_and_variance.sql

-- 1. AJOUT DE LA COLONNE POUR LE MOTIF D'ÉCART
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS variance_reason text;

-- 2. ACCORDER LES DROITS DE BASE AUX RÔLES
-- On donne tous les droits à service_role (utilisé par les Edge Functions)
GRANT ALL ON TABLE public.products TO service_role;
GRANT ALL ON TABLE public.reports TO service_role;
GRANT ALL ON TABLE public.report_lines TO service_role;
GRANT ALL ON TABLE public.mobile_money_ops TO service_role;
GRANT ALL ON TABLE public.bonus_scales TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- On donne les droits de lecture/écriture à authenticated (utilisé par l'application)
GRANT SELECT ON TABLE public.products TO authenticated;
GRANT SELECT ON TABLE public.bonus_scales TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.reports TO authenticated;
GRANT SELECT, INSERT ON TABLE public.report_lines TO authenticated;
GRANT SELECT, INSERT ON TABLE public.mobile_money_ops TO authenticated;

-- 3. CORRECTION DES POLITIQUES RLS
-- 3a. Table profiles (on garde les policies existantes, on s'assure juste que is_gerant existe)
CREATE OR REPLACE FUNCTION public.is_gerant()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'gerant'
  );
$$;

-- 3b. Table products : tout utilisateur connecté peut lire
DROP POLICY IF EXISTS "Allow authenticated read products" ON public.products;
DROP POLICY IF EXISTS "Temporary full access" ON public.products;
DROP POLICY IF EXISTS "Lecture des produits par tous" ON public.products;
CREATE POLICY "Allow authenticated read products" ON public.products
FOR SELECT TO authenticated USING (true);

-- 3c. Table reports : le gérant peut tout faire, l'agent peut lire/insérer ses propres rapports
DROP POLICY IF EXISTS "Agent peut lire ses rapports" ON public.reports;
DROP POLICY IF EXISTS "Gerant voit tous les rapports" ON public.reports;
DROP POLICY IF EXISTS "Gerant peut modifier les rapports" ON public.reports;
DROP POLICY IF EXISTS "Temporary full access reports" ON public.reports;

-- L'agent peut lire ses propres rapports
CREATE POLICY "Agent peut lire ses rapports" ON public.reports
FOR SELECT TO authenticated
USING (agent_id = auth.uid());

-- Le gérant peut tout voir et tout modifier
CREATE POLICY "Gerant voit tous les rapports" ON public.reports
FOR ALL TO authenticated
USING (public.is_gerant())
WITH CHECK (public.is_gerant());

-- L'agent peut insérer de nouveaux rapports
CREATE POLICY "Agent peut inserer des rapports" ON public.reports
FOR INSERT TO authenticated
WITH CHECK (agent_id = auth.uid());

-- 3d. Table report_lines : l'agent lit/insère les lignes de ses rapports, le gérant voit tout
DROP POLICY IF EXISTS "Agent peut lire ses lignes de rapport" ON public.report_lines;
DROP POLICY IF EXISTS "Temporary full access report_lines" ON public.report_lines;

CREATE POLICY "Agent peut lire ses lignes de rapport" ON public.report_lines
FOR SELECT TO authenticated
USING (report_id IN (SELECT id FROM public.reports WHERE agent_id = auth.uid()));

CREATE POLICY "Agent peut inserer des lignes de rapport" ON public.report_lines
FOR INSERT TO authenticated
WITH CHECK (report_id IN (SELECT id FROM public.reports WHERE agent_id = auth.uid()));

CREATE POLICY "Gerant peut tout voir sur les lignes" ON public.report_lines
FOR ALL TO authenticated
USING (public.is_gerant());

-- 3e. Table mobile_money_ops : même logique
DROP POLICY IF EXISTS "Agent peut lire ses ops mobile money" ON public.mobile_money_ops;
DROP POLICY IF EXISTS "Agent peut inserer des ops mobile money" ON public.mobile_money_ops;

CREATE POLICY "Agent peut lire ses ops mobile money" ON public.mobile_money_ops
FOR SELECT TO authenticated
USING (report_id IN (SELECT id FROM public.reports WHERE agent_id = auth.uid()));

CREATE POLICY "Agent peut inserer des ops mobile money" ON public.mobile_money_ops
FOR INSERT TO authenticated
WITH CHECK (report_id IN (SELECT id FROM public.reports WHERE agent_id = auth.uid()));

CREATE POLICY "Gerant peut tout voir sur les ops mobile money" ON public.mobile_money_ops
FOR ALL TO authenticated
USING (public.is_gerant());