-- Chitra Cars Attendance — sales log + leaderboard (dealership feature)
-- Sales staff log the cars they sell; a monthly leaderboard ranks the team.
-- Privacy: an employee can read only their OWN sale rows (RLS). The cross-team
-- leaderboard is exposed via a SECURITY DEFINER RPC that returns aggregate counts
-- only — never another person's raw sale rows.

create table sales_entries (
  id            uuid primary key default gen_random_uuid(),
  employee_id   uuid not null references employees (id) on delete cascade,
  sale_date     date not null default current_date,
  vehicle_model text not null,
  customer_name text,
  amount        numeric(12,2) check (amount >= 0),
  created_at    timestamptz not null default now()
);

create index sales_entries_employee_idx on sales_entries (employee_id);
create index sales_entries_date_idx on sales_entries (sale_date);

alter table sales_entries enable row level security;

-- read own rows, or all if manager
create policy sales_select on sales_entries for select
  using (employee_id = current_employee_id() or is_manager());

-- log only your own sale
create policy sales_insert_self on sales_entries for insert
  with check (employee_id = current_employee_id());

-- remove your own mistaken entry; managers can remove any
create policy sales_delete on sales_entries for delete
  using (employee_id = current_employee_id() or is_manager());

-- ---------------------------------------------------------------------------
-- Monthly leaderboard: every active employee with their sale count + total for
-- the month, ranked. DEFINER so it can aggregate across the whole team without
-- exposing individual rows to peers.
-- ---------------------------------------------------------------------------
create or replace function sales_leaderboard(p_year int, p_month int)
returns table (employee_id uuid, name text, sales_count bigint, total_amount numeric, rank bigint)
language sql
stable
security definer
set search_path = public
as $$
  with counts as (
    select e.id, e.name,
           count(s.id)                as sales_count,
           coalesce(sum(s.amount), 0) as total_amount
    from employees e
    left join sales_entries s
      on s.employee_id = e.id
     and extract(year  from s.sale_date) = p_year
     and extract(month from s.sale_date) = p_month
    where e.active
    group by e.id, e.name
  )
  select id, name, sales_count, total_amount,
         rank() over (order by sales_count desc, total_amount desc) as rank
  from counts
  order by rank, name
$$;

revoke all on function sales_leaderboard(int, int) from public;
grant execute on function sales_leaderboard(int, int) to authenticated;
