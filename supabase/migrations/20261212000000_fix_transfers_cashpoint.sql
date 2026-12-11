-- Migration de correction : passage de cashpoint_id (bigint) à cashpoint_name (text)
-- Cette migration est sécurisée et peut être exécutée même si la table est déjà modifiée.

DO $$ 
BEGIN
  -- 1. Si la colonne 'cashpoint_id' existe encore, on supprime la contrainte et on la renomme
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'transfers' 
      AND column_name = 'cashpoint_id'
  ) THEN
    -- Suppression de la clé étrangère (si elle existe)
    ALTER TABLE public.transfers DROP CONSTRAINT IF EXISTS transfers_cashpoint_id_fkey;
    
    -- Renommage de la colonne
    ALTER TABLE public.transfers RENAME COLUMN cashpoint_id TO cashpoint_name;
  END IF;

  -- 2. Si la colonne 'cashpoint_name' existe mais n'est pas de type text, on change son type
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'transfers' 
      AND column_name = 'cashpoint_name'
      AND data_type != 'text'
  ) THEN
    -- On supprime les valeurs existantes pour éviter les erreurs de cast (on repart de zéro)
    -- (Optionnel : si tu as déjà des données, il faudra un CAST plus subtil)
    -- Ici, on suppose qu'il n'y a pas encore de données critiques, sinon on utiliserait USING cashpoint_name::text
    ALTER TABLE public.transfers ALTER COLUMN cashpoint_name TYPE text USING cashpoint_name::text;
  END IF;
END $$;

-- 3. On s'assure que la colonne est bien NOT NULL (au cas où)
-- (On la rend nullable pour l'instant pour éviter les crashs, on la rendra NOT NULL quand on aura des données)
ALTER TABLE public.transfers ALTER COLUMN cashpoint_name DROP NOT NULL;

-- 4. On ré-écrit les policies pour qu'elles soient bien à jour
-- (Supprime les anciennes policies si elles existent pour éviter les doublons)
DROP POLICY IF EXISTS "agent_select_own_transfers" ON public.transfers;
DROP POLICY IF EXISTS "agent_insert_own_transfers" ON public.transfers;
DROP POLICY IF EXISTS "admin_all_transfers" ON public.transfers;
DROP POLICY IF EXISTS "gerant_all_transfers" ON public.transfers;

-- L'agent voit et crée ses propres versements
CREATE POLICY "agent_select_own_transfers" ON public.transfers
  FOR SELECT USING (agent_id = auth.uid());

CREATE POLICY "agent_insert_own_transfers" ON public.transfers
  FOR INSERT WITH CHECK (agent_id = auth.uid());

-- Le gérant voit et gère tout
CREATE POLICY "gerant_all_transfers" ON public.transfers
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'gerant'
    )
  );

-- 5. Sécurité des grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transfers TO authenticated;