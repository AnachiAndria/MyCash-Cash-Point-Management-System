-- supabase/migrations/20261208000000_payroll_settings.sql

-- Table pour stocker les taux de rémunération (modifiables par le gérant)
CREATE TABLE IF NOT EXISTS public.payroll_settings (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  daily_salary numeric NOT NULL DEFAULT 7000, -- Salaire de base journalier
  daily_meal numeric NOT NULL DEFAULT 3000, -- Indemnité repas journalière
  prime_per_unit numeric NOT NULL DEFAULT 10000, -- Prime par unité de performance
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Insérer une ligne par défaut si la table est vide
INSERT INTO public.payroll_settings (daily_salary, daily_meal, prime_per_unit)
SELECT 7000, 3000, 10000
WHERE NOT EXISTS (SELECT 1 FROM public.payroll_settings);

-- Activer le RLS
ALTER TABLE public.payroll_settings ENABLE ROW LEVEL SECURITY;

-- Seul le gérant peut lire et modifier les paramètres
DROP POLICY IF EXISTS "Gerant peut gerer les parametres de paie" ON public.payroll_settings;
CREATE POLICY "Gerant peut gerer les parametres de paie" ON public.payroll_settings
FOR ALL TO authenticated
USING (public.is_gerant())
WITH CHECK (public.is_gerant());

-- L'agent peut lire les paramètres (pour voir comment sa paie est calculée)
DROP POLICY IF EXISTS "Agent peut lire les parametres de paie" ON public.payroll_settings;
CREATE POLICY "Agent peut lire les parametres de paie" ON public.payroll_settings
FOR SELECT TO authenticated
USING (true);

-- Donner les droits à service_role
GRANT ALL ON TABLE public.payroll_settings TO service_role;
GRANT ALL ON SEQUENCE public.payroll_settings_id_seq TO service_role;
GRANT SELECT ON TABLE public.payroll_settings TO authenticated;