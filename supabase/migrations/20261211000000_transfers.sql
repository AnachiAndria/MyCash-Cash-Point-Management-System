-- Nettoyage si la table existe partiellement
drop table if exists public.transfers cascade;

-- Table des versements (agent → gérant)
create table public.transfers (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.profiles(id) on delete cascade,
  cashpoint_id bigint not null references public.cashpoints(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  transfer_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create index idx_transfers_agent on public.transfers(agent_id);
create index idx_transfers_cashpoint on public.transfers(cashpoint_id);
create index idx_transfers_date on public.transfers(transfer_date);

alter table public.transfers enable row level security;

-- L'agent voit et crée ses propres versements
create policy "agent_select_own_transfers" on public.transfers
  for select using (agent_id = auth.uid());

create policy "agent_insert_own_transfers" on public.transfers
  for insert with check (agent_id = auth.uid());

-- Le gérant voit et gère tout
create policy "gerant_all_transfers" on public.transfers
  for all using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'gerant'
    )
  );

grant select, insert, update, delete on public.transfers to authenticated;