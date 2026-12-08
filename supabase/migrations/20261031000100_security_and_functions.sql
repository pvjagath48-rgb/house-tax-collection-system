create function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.id = (select auth.uid())
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() = 'admin', false)
$$;

create function public.can_manage_ward(target_ward integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(public.current_app_role() = 'admin', false)
    or (
      coalesce(public.current_app_role() = 'tax_officer', false)
      and exists (
        select 1
        from public.officer_wards as ow
        where ow.officer_id = (select auth.uid())
          and ow.ward_number = target_ward
      )
    )
$$;

create function public.can_access_property(target_property uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.properties as p
    where p.id = target_property
      and (
        p.owner_id = (select auth.uid())
        or public.can_manage_ward(p.ward_number)
      )
  )
$$;

create function public.can_access_profile(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    target_user = (select auth.uid())
    or public.is_admin()
    or exists (
      select 1
      from public.properties as p
      where p.owner_id = target_user
        and public.can_manage_ward(p.ward_number)
    )
$$;

revoke all on function public.current_app_role() from public, anon;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.can_manage_ward(integer) from public, anon;
revoke all on function public.can_access_property(uuid) from public, anon;
revoke all on function public.can_access_profile(uuid) from public, anon;
grant execute on function public.current_app_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.can_manage_ward(integer) to authenticated;
grant execute on function public.can_access_property(uuid) to authenticated;
grant execute on function public.can_access_profile(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.officer_wards enable row level security;
alter table public.properties enable row level security;
alter table public.tax_records enable row level security;
alter table public.payments enable row level security;
alter table public.complaints enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

revoke all on public.profiles, public.officer_wards, public.properties,
  public.tax_records, public.payments, public.complaints, public.notifications,
  public.audit_logs, public.tax_records_current_status from anon, authenticated;
grant usage on schema public to anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, phone, address) on public.profiles to authenticated;
grant select on public.officer_wards to authenticated;
grant select on public.properties to authenticated;
grant select on public.tax_records, public.payments to authenticated;
grant select on public.complaints to authenticated;
grant insert (user_id, property_id, subject, description, category)
  on public.complaints to authenticated;
grant select on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;
grant select on public.audit_logs to authenticated;

create policy "Profiles are visible to their owner and assigned staff"
on public.profiles for select to authenticated
using (public.can_access_profile(id));

create policy "Citizens can update permitted profile fields"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "Officers can see their own ward assignments"
on public.officer_wards for select to authenticated
using (officer_id = (select auth.uid()) or public.is_admin());

create policy "Citizens and assigned staff can view properties"
on public.properties for select to authenticated
using (owner_id = (select auth.uid()) or public.can_manage_ward(ward_number));

create policy "Authorized users can view tax records"
on public.tax_records for select to authenticated
using (public.can_access_property(property_id));

create policy "Authorized users can view payments"
on public.payments for select to authenticated
using (
  exists (
    select 1
    from public.tax_records as tr
    where tr.id = tax_record_id
      and public.can_access_property(tr.property_id)
  )
);

create policy "Citizens can view their complaints and assigned staff can view ward complaints"
on public.complaints for select to authenticated
using (
  user_id = (select auth.uid())
  or public.is_admin()
  or (
    property_id is not null
    and exists (
      select 1
      from public.properties as p
      where p.id = property_id
        and public.can_manage_ward(p.ward_number)
    )
  )
);

create policy "Citizens can submit complaints about their own properties"
on public.complaints for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'submitted'
  and admin_response is null
  and (
    property_id is null
    or exists (
      select 1
      from public.properties as p
      where p.id = property_id
        and p.owner_id = (select auth.uid())
    )
  )
);

create policy "Users can read their own notifications"
on public.notifications for select to authenticated
using (user_id = (select auth.uid()));

create policy "Users can mark their own notifications as read"
on public.notifications for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Administrators can read audit logs"
on public.audit_logs for select to authenticated
using (public.is_admin());

revoke all on function public.touch_updated_at() from public, anon, authenticated;
revoke all on function public.calculate_tax_record() from public, anon, authenticated;
revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;

create function public.write_audit_log(
  action_name text,
  entity_name text,
  entity_uuid uuid,
  audit_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
  values ((select auth.uid()), action_name, entity_name, entity_uuid, coalesce(audit_details, '{}'::jsonb));
end;
$$;

revoke all on function public.write_audit_log(text, text, uuid, jsonb) from public, anon, authenticated;

create function public.create_property(
  p_property_id text,
  p_owner_id uuid,
  p_property_description text,
  p_property_address text,
  p_ward_number integer,
  p_property_type public.property_type,
  p_area_sqft numeric,
  p_assessment_value numeric,
  p_tax_rate numeric
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  created_id uuid;
begin
  if (select auth.uid()) is null or not public.can_manage_ward(p_ward_number) then
    raise exception 'Not authorized to manage properties in this ward' using errcode = '42501';
  end if;

  insert into public.properties (
    property_id, owner_id, property_description, property_address, ward_number,
    property_type, area_sqft, assessment_value, tax_rate
  )
  values (
    p_property_id, p_owner_id, p_property_description, p_property_address, p_ward_number,
    p_property_type, p_area_sqft, p_assessment_value, p_tax_rate
  )
  returning id into created_id;

  perform public.write_audit_log(
    'property_created', 'property', created_id,
    jsonb_build_object('property_reference', p_property_id, 'ward_number', p_ward_number)
  );
  return created_id;
end;
$$;

create function public.create_tax_assessment(
  p_property_id uuid,
  p_financial_year text,
  p_penalty_amount numeric,
  p_discount_amount numeric,
  p_due_date date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_property public.properties%rowtype;
  created_id uuid;
  calculated_base_tax numeric(14, 2);
begin
  select * into target_property
  from public.properties
  where id = p_property_id
  for update;

  if not found or not public.can_manage_ward(target_property.ward_number) then
    raise exception 'Not authorized to assess this property' using errcode = '42501';
  end if;

  if p_financial_year is null or p_financial_year !~ '^[0-9]{4}-[0-9]{2}$' then
    raise exception 'Financial year must use YYYY-YY format';
  end if;
  if substring(p_financial_year from 6 for 2)::integer <>
     ((substring(p_financial_year from 1 for 4)::integer + 1) % 100) then
    raise exception 'Financial year must use YYYY-YY format';
  end if;
  if p_due_date is null then
    raise exception 'A due date is required';
  end if;

  calculated_base_tax := round(target_property.assessment_value * target_property.tax_rate / 100, 2);
  insert into public.tax_records (
    property_id, financial_year, base_tax, penalty_amount, discount_amount,
    total_tax, amount_paid, balance_amount, due_date
  )
  values (
    p_property_id, p_financial_year, calculated_base_tax, p_penalty_amount, p_discount_amount,
    0, 0, 0, p_due_date
  )
  returning id into created_id;

  perform public.write_audit_log(
    'tax_assessment_created', 'tax_record', created_id,
    jsonb_build_object('property_id', p_property_id, 'financial_year', p_financial_year)
  );
  return created_id;
end;
$$;

create function public.update_property(
  p_property_uuid uuid,
  p_property_id text,
  p_owner_id uuid,
  p_property_description text,
  p_property_address text,
  p_ward_number integer,
  p_property_type public.property_type,
  p_area_sqft numeric,
  p_assessment_value numeric,
  p_tax_rate numeric
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_property public.properties%rowtype;
begin
  select * into target_property
  from public.properties
  where id = p_property_uuid
  for update;

  if not found
     or not public.can_manage_ward(target_property.ward_number)
     or not public.can_manage_ward(p_ward_number) then
    raise exception 'Not authorized to update this property' using errcode = '42501';
  end if;

  update public.properties
  set property_id = p_property_id,
      owner_id = p_owner_id,
      property_description = p_property_description,
      property_address = p_property_address,
      ward_number = p_ward_number,
      property_type = p_property_type,
      area_sqft = p_area_sqft,
      assessment_value = p_assessment_value,
      tax_rate = p_tax_rate
  where id = p_property_uuid;

  perform public.write_audit_log(
    'property_updated', 'property', p_property_uuid,
    jsonb_build_object('ward_number', p_ward_number)
  );
end;
$$;

create function public.create_demo_payment_intent(
  p_tax_record_id uuid,
  p_amount numeric
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_record public.tax_records%rowtype;
  created_id uuid;
begin
  if (select auth.uid()) is null
     or not coalesce(public.current_app_role() = 'citizen', false) then
    raise exception 'Citizen sign-in is required' using errcode = '42501';
  end if;

  select tr.* into target_record
  from public.tax_records as tr
  join public.properties as p on p.id = tr.property_id
  where tr.id = p_tax_record_id
    and p.owner_id = (select auth.uid())
  for update of tr;

  if not found then
    raise exception 'Tax record not found' using errcode = 'P0002';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount > target_record.balance_amount then
    raise exception 'Payment amount must be positive and no greater than the outstanding balance';
  end if;

  insert into public.payments (
    tax_record_id, transaction_reference, amount, payment_method, payment_status, is_demo
  )
  values (
    p_tax_record_id,
    'DEMO-' || upper(replace(gen_random_uuid()::text, '-', '')),
    p_amount,
    'demo',
    'pending',
    true
  )
  returning id into created_id;

  perform public.write_audit_log(
    'demo_payment_intent_created', 'payment', created_id,
    jsonb_build_object('tax_record_id', p_tax_record_id, 'is_demo', true)
  );
  return created_id;
end;
$$;

create function public.record_verified_payment(
  p_tax_record_id uuid,
  p_transaction_reference text,
  p_amount numeric,
  p_payment_method text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_record public.tax_records%rowtype;
  existing_payment public.payments%rowtype;
  created_id uuid;
begin
  if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then
    raise exception 'Only a trusted payment verifier may record successful payments'
      using errcode = '42501';
  end if;
  if p_transaction_reference is null or btrim(p_transaction_reference) = '' then
    raise exception 'Verified provider transaction reference is required';
  end if;
  if p_payment_method is null or p_payment_method not in ('upi', 'card', 'bank_transfer') then
    raise exception 'Unsupported verified payment method';
  end if;

  select * into existing_payment
  from public.payments
  where transaction_reference = p_transaction_reference;
  if found then
    if existing_payment.tax_record_id = p_tax_record_id
       and existing_payment.amount = p_amount
       and existing_payment.payment_method = p_payment_method
       and existing_payment.payment_status = 'successful'
       and not existing_payment.is_demo then
      return existing_payment.id;
    end if;
    raise exception 'Transaction reference has already been used';
  end if;

  select * into target_record
  from public.tax_records
  where id = p_tax_record_id
  for update;

  if not found then
    raise exception 'Tax record not found' using errcode = 'P0002';
  end if;
  select * into existing_payment
  from public.payments
  where transaction_reference = p_transaction_reference;
  if found then
    if existing_payment.tax_record_id = p_tax_record_id
       and existing_payment.amount = p_amount
       and existing_payment.payment_method = p_payment_method
       and existing_payment.payment_status = 'successful'
       and not existing_payment.is_demo then
      return existing_payment.id;
    end if;
    raise exception 'Transaction reference has already been used';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount > target_record.balance_amount then
    raise exception 'Verified amount exceeds the outstanding balance';
  end if;

  insert into public.payments (
    tax_record_id, transaction_reference, amount, payment_method,
    payment_status, is_demo, paid_at
  )
  values (
    p_tax_record_id, p_transaction_reference, p_amount, p_payment_method,
    'successful', false, now()
  )
  returning id into created_id;

  update public.tax_records
  set amount_paid = amount_paid + p_amount
  where id = p_tax_record_id;

  perform public.write_audit_log(
    'verified_payment_recorded', 'payment', created_id,
    jsonb_build_object('tax_record_id', p_tax_record_id, 'amount', p_amount)
  );
  return created_id;
end;
$$;

create function public.update_complaint_status(
  p_complaint_id uuid,
  p_status public.complaint_status,
  p_admin_response text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_complaint public.complaints%rowtype;
begin
  select * into target_complaint
  from public.complaints
  where id = p_complaint_id
  for update;

  if not found then
    raise exception 'Complaint not found' using errcode = 'P0002';
  end if;
  if (select auth.uid()) is null or (
    not public.is_admin()
    and (
      target_complaint.property_id is null
      or not exists (
        select 1 from public.properties as p
        where p.id = target_complaint.property_id
          and public.can_manage_ward(p.ward_number)
      )
    )
  ) then
    raise exception 'Not authorized to update this complaint' using errcode = '42501';
  end if;

  update public.complaints
  set status = p_status, admin_response = p_admin_response
  where id = p_complaint_id;

  if target_complaint.status is distinct from p_status
     or target_complaint.admin_response is distinct from p_admin_response then
    insert into public.notifications (user_id, title, message, notification_type)
    values (
      target_complaint.user_id,
      'Complaint status updated',
      'Your complaint ' || target_complaint.complaint_reference || ' is now ' ||
        replace(p_status::text, '_', ' ') || '.',
      'complaint'
    );
    perform public.write_audit_log(
      'complaint_updated', 'complaint', p_complaint_id,
      jsonb_build_object('status', p_status)
    );
  end if;
end;
$$;

create function public.assign_user_role(
  p_user_id uuid,
  p_role public.app_role
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  admin_count bigint;
begin
  if (select auth.uid()) is null or not public.is_admin() then
    raise exception 'Administrator authorization is required' using errcode = '42501';
  end if;
  perform 1
  from public.profiles
  where role = 'admin'
  order by id
  for update;

  if p_role <> 'admin' then
    select count(*) into admin_count
    from public.profiles
    where role = 'admin';
    if admin_count <= 1 and exists (
      select 1 from public.profiles where id = p_user_id and role = 'admin'
    ) then
      raise exception 'The final administrator cannot be demoted';
    end if;
  end if;

  update public.profiles set role = p_role where id = p_user_id;
  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;
  perform public.write_audit_log(
    'user_role_assigned', 'profile', p_user_id, jsonb_build_object('role', p_role)
  );
end;
$$;

create function public.set_officer_ward_assignment(
  p_officer_id uuid,
  p_ward_number integer,
  p_assigned boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.is_admin() then
    raise exception 'Administrator authorization is required' using errcode = '42501';
  end if;
  if p_assigned is null then
    raise exception 'Assignment state is required';
  end if;
  if p_ward_number is null or p_ward_number <= 0 or not exists (
    select 1 from public.profiles
    where id = p_officer_id and role = 'tax_officer'
  ) then
    raise exception 'A valid tax officer and ward are required';
  end if;

  if p_assigned then
    insert into public.officer_wards (officer_id, ward_number)
    values (p_officer_id, p_ward_number)
    on conflict do nothing;
  else
    delete from public.officer_wards
    where officer_id = p_officer_id and ward_number = p_ward_number;
  end if;

  perform public.write_audit_log(
    case when p_assigned then 'officer_ward_assigned' else 'officer_ward_unassigned' end,
    'officer_ward', p_officer_id, jsonb_build_object('ward_number', p_ward_number)
  );
end;
$$;

revoke all on function public.create_property(text, uuid, text, text, integer, public.property_type, numeric, numeric, numeric) from public, anon, authenticated;
revoke all on function public.update_property(uuid, text, uuid, text, text, integer, public.property_type, numeric, numeric, numeric) from public, anon, authenticated;
revoke all on function public.create_tax_assessment(uuid, text, numeric, numeric, date) from public, anon, authenticated;
revoke all on function public.create_demo_payment_intent(uuid, numeric) from public, anon, authenticated;
revoke all on function public.record_verified_payment(uuid, text, numeric, text) from public, anon, authenticated;
revoke all on function public.update_complaint_status(uuid, public.complaint_status, text) from public, anon, authenticated;
revoke all on function public.assign_user_role(uuid, public.app_role) from public, anon, authenticated;
revoke all on function public.set_officer_ward_assignment(uuid, integer, boolean) from public, anon, authenticated;
grant execute on function public.create_property(text, uuid, text, text, integer, public.property_type, numeric, numeric, numeric) to authenticated;
grant execute on function public.update_property(uuid, text, uuid, text, text, integer, public.property_type, numeric, numeric, numeric) to authenticated;
grant execute on function public.create_tax_assessment(uuid, text, numeric, numeric, date) to authenticated;
grant execute on function public.create_demo_payment_intent(uuid, numeric) to authenticated;
grant execute on function public.update_complaint_status(uuid, public.complaint_status, text) to authenticated;
grant execute on function public.assign_user_role(uuid, public.app_role) to authenticated;
grant execute on function public.set_officer_ward_assignment(uuid, integer, boolean) to authenticated;
grant execute on function public.record_verified_payment(uuid, text, numeric, text) to service_role;
