-- supabase/migrations/20261204000000_business_logic_schema.sql

-- ==========================================
-- 1. MISE À JOUR DE LA TABLE PRODUCTS
-- ==========================================
-- On ajoute les colonnes nécessaires au calcul métier
ALTER TABLE public.products 
  ADD COLUMN IF NOT EXISTS code text UNIQUE,
  ADD COLUMN IF NOT EXISTS category text DEFAULT 'recharge', -- 'recharge', 'transfert', 'mobile_money'
  ADD COLUMN IF NOT EXISTS purchase_price numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS selling_price numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unit text DEFAULT 'unité';

-- Mise à jour des colonnes existantes (au cas où elles auraient été créées sans ces noms)
-- (Si ta table products avait déjà 'price', on la renomme, sinon on la crée)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='price') THEN
    ALTER TABLE public.products RENAME COLUMN price TO selling_price;
  END IF;
END $$;

-- ==========================================
-- 2. CRÉATION DE LA TABLE BONUS_SCALES (Barèmes)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.bonus_scales (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  operator text NOT NULL, -- 'AM', 'OM', 'MVOLA'
  operation_type text NOT NULL, -- 'depot', 'retrait', 'cash'
  min_amount numeric NOT NULL DEFAULT 0,
  max_amount numeric NOT NULL DEFAULT 999999999,
  bonus_amount numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Insertion des barèmes de base (ceux de l'Excel)
-- AM - Dépôts
INSERT INTO public.bonus_scales (operator, operation_type, min_amount, max_amount, bonus_amount) VALUES
('AM', 'depot', 500, 1000, 8), ('AM', 'depot', 1001, 5200, 67), ('AM', 'depot', 5201, 10000, 142),
('AM', 'depot', 10001, 25000, 208), ('AM', 'depot', 25001, 50000, 292), ('AM', 'depot', 50001, 100000, 333),
('AM', 'depot', 100001, 500000, 667), ('AM', 'depot', 500001, 1000000, 917), ('AM', 'depot', 1000001, 2000000, 1458);

-- AM - Retraits
INSERT INTO public.bonus_scales (operator, operation_type, min_amount, max_amount, bonus_amount) VALUES
('AM', 'retrait', 500, 1000, 42), ('AM', 'retrait', 1001, 5000, 58), ('AM', 'retrait', 5001, 10000, 83),
('AM', 'retrait', 10001, 25000, 250), ('AM', 'retrait', 25001, 50000, 500), ('AM', 'retrait', 50001, 100000, 1000),
('AM', 'retrait', 100001, 250000, 1667), ('AM', 'retrait', 250001, 500000, 2083), ('AM', 'retrait', 500001, 1000000, 2500),
('AM', 'retrait', 1000001, 2000000, 4167);

-- OM - Dépôts
INSERT INTO public.bonus_scales (operator, operation_type, min_amount, max_amount, bonus_amount) VALUES
('OM', 'depot', 1000, 5000, 53), ('OM', 'depot', 5001, 10000, 113), ('OM', 'depot', 10001, 25000, 167),
('OM', 'depot', 25001, 51000, 263), ('OM', 'depot', 51001, 105000, 300), ('OM', 'depot', 105001, 500000, 650),
('OM', 'depot', 500001, 1000000, 875), ('OM', 'depot', 1000001, 2000000, 1458);

-- OM - Retraits
INSERT INTO public.bonus_scales (operator, operation_type, min_amount, max_amount, bonus_amount) VALUES
('OM', 'retrait', 1000, 5000, 58), ('OM', 'retrait', 5001, 10000, 100), ('OM', 'retrait', 10001, 25000, 225),
('OM', 'retrait', 25001, 50000, 500), ('OM', 'retrait', 50001, 100000, 900), ('OM', 'retrait', 100001, 250000, 1567),
('OM', 'retrait', 250001, 500000, 1871), ('OM', 'retrait', 500001, 1000000, 2500);

-- MVOLA - Dépôts (Telma/Yas)
INSERT INTO public.bonus_scales (operator, operation_type, min_amount, max_amount, bonus_amount) VALUES
('MVOLA', 'depot', 500, 1000, 8), ('MVOLA', 'depot', 1001, 5200, 67), ('MVOLA', 'depot', 5201, 10500, 142),
('MVOLA', 'depot', 10501, 25000, 208), ('MVOLA', 'depot', 25001, 50000, 292), ('MVOLA', 'depot', 50001, 110000, 333),
('MVOLA', 'depot', 110001, 500000, 667), ('MVOLA', 'depot', 500001, 1000000, 917), ('MVOLA', 'depot', 1000001, 2000000, 1458);

-- MVOLA - Retraits (mêmes tranches que AM)
INSERT INTO public.bonus_scales (operator, operation_type, min_amount, max_amount, bonus_amount) VALUES
('MVOLA', 'retrait', 500, 1000, 42), ('MVOLA', 'retrait', 1001, 5000, 58), ('MVOLA', 'retrait', 5001, 10000, 83),
('MVOLA', 'retrait', 10001, 25000, 250), ('MVOLA', 'retrait', 25001, 50000, 500), ('MVOLA', 'retrait', 50001, 100000, 1000),
('MVOLA', 'retrait', 100001, 250000, 1667), ('MVOLA', 'retrait', 250001, 500000, 2083), ('MVOLA', 'retrait', 500001, 1000000, 2500),
('MVOLA', 'retrait', 1000001, 2000000, 4167);


-- ==========================================
-- 3. RESTRUCTURATION DE LA TABLE REPORTS
-- ==========================================
-- On ajoute les colonnes pour gérer les cycles, les mouvements de caisse et les objectifs
ALTER TABLE public.reports 
  ADD COLUMN IF NOT EXISTS cycle_number integer DEFAULT 1, -- 1, 2 ou 3
  ADD COLUMN IF NOT EXISTS theoretical_cash numeric DEFAULT 0, -- Espèces théoriques
  ADD COLUMN IF NOT EXISTS counted_cash numeric DEFAULT 0, -- Espèces comptées
  ADD COLUMN IF NOT EXISTS cash_variance numeric DEFAULT 0, -- Écart (Théorique - Compté)
  ADD COLUMN IF NOT EXISTS transfer_cash_1 numeric DEFAULT 0, -- Versement Cash 1
  ADD COLUMN IF NOT EXISTS transfer_cash_2 numeric DEFAULT 0, -- Versement Cash 2
  ADD COLUMN IF NOT EXISTS total_products_sold numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_products_revenue numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_mobile_money_bonus numeric DEFAULT 0;

-- ==========================================
-- 4. CRÉATION DE LA TABLE REPORT_LINES (Détail Produits)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.report_lines (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  report_id bigint REFERENCES public.reports(id) ON DELETE CASCADE,
  product_id bigint REFERENCES public.products(id),
  initial_stock integer DEFAULT 0,
  added_quantity integer DEFAULT 0,
  returned_quantity integer DEFAULT 0,
  sold_quantity integer DEFAULT 0, -- Calculé par le serveur
  unit_price numeric DEFAULT 0, -- Récupéré du produit au moment de la vente
  total_revenue numeric DEFAULT 0, -- Calculé par le serveur
  variance numeric DEFAULT 0 -- Écart sur ce produit
);

-- ==========================================
-- 5. CRÉATION DE LA TABLE MOBILE_MONEY_OPS (Détail Opérations)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.mobile_money_ops (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  report_id bigint REFERENCES public.reports(id) ON DELETE CASCADE,
  operator text NOT NULL, -- 'AM', 'OM', 'MVOLA'
  operation_type text NOT NULL, -- 'depot', 'retrait', 'cash'
  amount numeric NOT NULL DEFAULT 0,
  calculated_bonus numeric DEFAULT 0, -- Calculé par le serveur
  calculated_balance numeric DEFAULT 0, -- Solde cumulé calculé
  fees numeric DEFAULT 0 -- Frais éventuels
);

-- ==========================================
-- 6. SÉCURITÉ (RLS) POUR LES NOUVELLES TABLES
-- ==========================================
ALTER TABLE public.bonus_scales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mobile_money_ops ENABLE ROW LEVEL SECURITY;

-- Politiques RLS
-- Tout le monde peut lire les barèmes (nécessaire pour l'agent)
DROP POLICY IF EXISTS "Lecture des barèmes par tous" ON public.bonus_scales;
CREATE POLICY "Lecture des barèmes par tous" ON public.bonus_scales FOR SELECT TO authenticated USING (true);

-- Seul le gérant peut modifier les barèmes
DROP POLICY IF EXISTS "Modification des barèmes par le gérant" ON public.bonus_scales;
CREATE POLICY "Modification des barèmes par le gérant" ON public.bonus_scales FOR ALL TO authenticated USING (public.is_gerant());

-- Un agent voit ses propres lignes de rapport
DROP POLICY IF EXISTS "Lecture des lignes de rapport par l'agent" ON public.report_lines;
CREATE POLICY "Lecture des lignes de rapport par l'agent" ON public.report_lines FOR SELECT TO authenticated 
USING (report_id IN (SELECT id FROM public.reports WHERE agent_id = auth.uid()));

-- Un agent voit ses propres opérations mobile money
DROP POLICY IF EXISTS "Lecture des ops mobile money par l'agent" ON public.mobile_money_ops;
CREATE POLICY "Lecture des ops mobile money par l'agent" ON public.mobile_money_ops FOR SELECT TO authenticated 
USING (report_id IN (SELECT id FROM public.reports WHERE agent_id = auth.uid()));

-- Insertion par l'agent pour ses propres rapports
DROP POLICY IF EXISTS "Insertion des lignes de rapport par l'agent" ON public.report_lines;
CREATE POLICY "Insertion des lignes de rapport par l'agent" ON public.report_lines FOR INSERT TO authenticated 
WITH CHECK (report_id IN (SELECT id FROM public.reports WHERE agent_id = auth.uid()));

DROP POLICY IF EXISTS "Insertion des ops mobile money par l'agent" ON public.mobile_money_ops;
CREATE POLICY "Insertion des ops mobile money par l'agent" ON public.mobile_money_ops FOR INSERT TO authenticated 
WITH CHECK (report_id IN (SELECT id FROM public.reports WHERE agent_id = auth.uid()));