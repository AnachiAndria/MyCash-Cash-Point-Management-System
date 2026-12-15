-- Empêche qu'un agent envoie plusieurs rapports le même jour
-- Nettoyage préalable : au cas où il y aurait déjà des doublons, on les supprime
-- (on garde le rapport le plus ancien par agent et par date)
DELETE FROM public.reports r1
USING public.reports r2
WHERE r1.agent_id = r2.agent_id
  AND r1.date = r2.date
  AND r1.id > r2.id;

-- Ajout de la contrainte unique
ALTER TABLE public.reports
  ADD CONSTRAINT reports_agent_date_unique UNIQUE (agent_id, date);