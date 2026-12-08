create type public.app_role as enum ('citizen', 'tax_officer', 'admin');
create type public.property_type as enum ('residential', 'commercial', 'other');
create type public.tax_status as enum ('pending', 'partially_paid', 'paid', 'overdue');
create type public.payment_status as enum ('pending', 'successful', 'failed', 'refunded');
create type public.complaint_status as enum ('submitted', 'under_review', 'resolved', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  phone text check (phone is null or char_length(phone) between 7 and 32),
  address text check (address is null or char_length(address) <= 500),
  role public.app_role not null default 'citizen',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.officer_wards (
  officer_id uuid not null references public.profiles (id) on delete cascade,
  ward_number integer not null check (ward_number > 0),
  created_at timestamptz not null default now(),
  primary key (officer_id, ward_number)
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  property_id text not null unique
    check (property_id ~ '^[A-Za-z0-9][A-Za-z0-9-]{2,31}$'),
  owner_id uuid not null references public.profiles (id) on delete restrict,
  property_description text check (property_description is null or char_length(property_description) <= 500),
  property_address text not null check (char_length(property_address) between 1 and 500),
  ward_number integer not null check (ward_number > 0),
  property_type public.property_type not null,
  area_sqft numeric(12, 2) not null check (area_sqft > 0),
  assessment_value numeric(14, 2) not null check (assessment_value >= 0),
  tax_rate numeric(7, 4) not null check (tax_rate >= 0 and tax_rate <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tax_records (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete restrict,
  financial_year text not null
    check (
      case
        when financial_year ~ '^[0-9]{4}-[0-9]{2}$' then
          substring(financial_year from 6 for 2)::integer =
            ((substring(financial_year from 1 for 4)::integer + 1) % 100)
        else false
      end
    ),
  base_tax numeric(14, 2) not null check (base_tax >= 0),
  penalty_amount numeric(14, 2) not null default 0 check (penalty_amount >= 0),
  discount_amount numeric(14, 2) not null default 0 check (discount_amount >= 0),
  total_tax numeric(14, 2) not null check (total_tax >= 0),
  amount_paid numeric(14, 2) not null default 0 check (amount_paid >= 0),
  balance_amount numeric(14, 2) not null check (balance_amount >= 0),
  due_date date not null,
  status public.tax_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tax_record_year_per_property unique (property_id, financial_year),
  constraint tax_record_total_matches_parts
    check (total_tax = round(base_tax + penalty_amount - discount_amount, 2)),
  constraint tax_record_balance_matches_total
    check (balance_amount = round(total_tax - amount_paid, 2)),
  constraint tax_record_paid_not_over_total check (amount_paid <= total_tax)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  tax_record_id uuid not null references public.tax_records (id) on delete restrict,
  transaction_reference text unique,
  amount numeric(14, 2) not null check (amount > 0),
  payment_method text not null check (
    payment_method in ('upi', 'card', 'bank_transfer', 'demo')
  ),
  payment_status public.payment_status not null default 'pending',
  is_demo boolean not null default false,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  constraint payment_demo_method_matches check (
    (is_demo and payment_method = 'demo' and payment_status <> 'successful')
    or (not is_demo and payment_method <> 'demo')
  ),
  constraint successful_payment_has_timestamp check (
    payment_status <> 'successful' or paid_at is not null
  )
);

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  property_id uuid references public.properties (id) on delete restrict,
  complaint_reference text not null unique
    default ('CMP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  subject text not null check (char_length(subject) between 3 and 160),
  description text not null check (char_length(description) between 10 and 5000),
  category text not null check (category in ('assessment', 'payment', 'property', 'other')),
  status public.complaint_status not null default 'submitted',
  admin_response text check (admin_response is null or char_length(admin_response) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  title text not null check (char_length(title) between 1 and 160),
  message text not null check (char_length(message) between 1 and 2000),
  notification_type text not null check (
    notification_type in ('tax', 'payment', 'complaint', 'account', 'system')
  ),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(action) between 1 and 100),
  entity_type text not null check (char_length(entity_type) between 1 and 100),
  entity_id uuid,
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);

create index properties_owner_id_idx on public.properties (owner_id);
create index properties_ward_number_idx on public.properties (ward_number);
create index tax_records_due_date_status_idx on public.tax_records (due_date, status);
create index payments_tax_record_created_at_idx on public.payments (tax_record_id, created_at desc);
create index complaints_user_created_at_idx on public.complaints (user_id, created_at desc);
create index complaints_status_created_at_idx on public.complaints (status, created_at desc);
create index notifications_user_unread_idx on public.notifications (user_id, is_read, created_at desc);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

create trigger properties_touch_updated_at
before update on public.properties
for each row execute function public.touch_updated_at();

create trigger tax_records_touch_updated_at
before update on public.tax_records
for each row execute function public.touch_updated_at();

create trigger complaints_touch_updated_at
before update on public.complaints
for each row execute function public.touch_updated_at();

create function public.calculate_tax_record()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.total_tax := round(new.base_tax + new.penalty_amount - new.discount_amount, 2);
  if new.total_tax < 0 then
    raise exception 'Discount cannot exceed base tax plus penalty';
  end if;
  if new.amount_paid > new.total_tax then
    raise exception 'Amount paid cannot exceed total tax';
  end if;

  new.balance_amount := round(new.total_tax - new.amount_paid, 2);
  if new.balance_amount = 0 then
    new.status := 'paid';
  elsif new.amount_paid > 0 then
    new.status := 'partially_paid';
  elsif new.due_date < current_date then
    new.status := 'overdue';
  else
    new.status := 'pending';
  end if;
  return new;
end;
$$;

create trigger tax_records_calculate
before insert or update of base_tax, penalty_amount, discount_amount, amount_paid, due_date
on public.tax_records
for each row execute function public.calculate_tax_record();

create view public.tax_records_current_status
with (security_invoker = true)
as
select
  tr.*,
  case
    when tr.balance_amount = 0 then 'paid'::public.tax_status
    when tr.amount_paid > 0 then 'partially_paid'::public.tax_status
    when tr.due_date < current_date then 'overdue'::public.tax_status
    else 'pending'::public.tax_status
  end as effective_status
from public.tax_records as tr;

create function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_name text;
begin
  profile_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Citizen'
  );

  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    profile_name,
    nullif(btrim(new.raw_user_meta_data ->> 'phone'), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.create_profile_for_new_user();
