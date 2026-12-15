-- Ajout de la colonne cash_breakdown (JSONB) à la table reports
-- Format attendu : { "20000": 2, "10000": 1, "5000": 3, ... }
ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS cash_breakdown jsonb DEFAULT '{}'::jsonb;

-- Index optionnel pour recherche future
CREATE INDEX IF NOT EXISTS idx_reports_cash_breakdown ON public.reports USING gin (cash_breakdown);