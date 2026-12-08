begin;

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data
)
values
  ('a0000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'citizen-a@example.test', '', now(), now(), now(), '{}'::jsonb, '{"full_name":"Test Citizen A"}'::jsonb),
  ('a0000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'citizen-b@example.test', '', now(), now(), now(), '{}'::jsonb, '{"full_name":"Test Citizen B"}'::jsonb),
  ('a0000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'officer@example.test', '', now(), now(), now(), '{}'::jsonb, '{"full_name":"Test Officer"}'::jsonb),
  ('a0000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'admin@example.test', '', now(), now(), now(), '{}'::jsonb, '{"full_name":"Test Admin"}'::jsonb);

update public.profiles
set role = 'tax_officer'
where id = 'a0000000-0000-4000-8000-000000000003';

update public.profiles
set role = 'admin'
where id = 'a0000000-0000-4000-8000-000000000004';

insert into public.officer_wards (officer_id, ward_number)
values ('a0000000-0000-4000-8000-000000000003', 7);

insert into public.properties (
  id, property_id, owner_id, property_address, ward_number, property_type,
  area_sqft, assessment_value, tax_rate
)
values
  ('b0000000-0000-4000-8000-000000000001', 'TEST-CIT-A', 'a0000000-0000-4000-8000-000000000001', 'Test address A', 7, 'residential', 1000, 1000000, 1),
  ('b0000000-0000-4000-8000-000000000002', 'TEST-CIT-B', 'a0000000-0000-4000-8000-000000000002', 'Test address B', 8, 'commercial', 1200, 2000000, 1.5);

insert into public.tax_records (
  id, property_id, financial_year, base_tax, penalty_amount, discount_amount,
  total_tax, amount_paid, balance_amount, due_date
)
values (
  'c0000000-0000-4000-8000-000000000001',
  'b0000000-0000-4000-8000-000000000001',
  '2026-27', 10000, 0, 0, 10000, 0, 10000, current_date + 30
);

insert into public.payments (
  id, tax_record_id, transaction_reference, amount, payment_method, payment_status, is_demo
)
values (
  'd0000000-0000-4000-8000-000000000001',
  'c0000000-0000-4000-8000-000000000001',
  'TEST-PENDING-PAYMENT',
  1000,
  'upi',
  'pending',
  false
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', true);

do $$
begin
  if (select count(*) from public.properties) <> 1 then
    raise exception 'A citizen must see exactly their own property';
  end if;
  if exists (select 1 from public.properties where property_id = 'TEST-CIT-B') then
    raise exception 'A citizen must not see another citizen property';
  end if;
  if exists (select 1 from public.tax_records where id = 'c0000000-0000-4000-8000-000000000001' and amount_paid <> 0) then
    raise exception 'Unexpected tax record data';
  end if;

  begin
    update public.profiles set role = 'admin'
    where id = 'a0000000-0000-4000-8000-000000000001';
    raise exception 'A citizen must not change their role';
  exception when insufficient_privilege then
    null;
  end;

  begin
    update public.tax_records set amount_paid = 10000
    where id = 'c0000000-0000-4000-8000-000000000001';
    raise exception 'A citizen must not edit assessments or balances';
  exception when insufficient_privilege then
    null;
  end;

  begin
    update public.payments set payment_status = 'successful', paid_at = now()
    where id = 'd0000000-0000-4000-8000-000000000001';
    raise exception 'A citizen must not mark a payment as successful';
  exception when insufficient_privilege then
    null;
  end;

  begin
    perform public.record_verified_payment(
      'c0000000-0000-4000-8000-000000000001',
      'CITIZEN-FORGED-REFERENCE',
      1000,
      'upi'
    );
    raise exception 'A citizen must not call the trusted payment verifier';
  exception when insufficient_privilege then
    null;
  end;

  begin
    update public.complaints set status = 'resolved'
    where user_id = 'a0000000-0000-4000-8000-000000000001';
    raise exception 'A citizen must not resolve a complaint';
  exception when insufficient_privilege then
    null;
  end;

  begin
    insert into public.properties (
      property_id, owner_id, property_address, ward_number, property_type,
      area_sqft, assessment_value, tax_rate
    )
    values ('TEST-UNAUTH', 'a0000000-0000-4000-8000-000000000001', 'Unauthorized', 7, 'residential', 500, 1000, 1);
    raise exception 'A citizen must not create property records';
  exception when insufficient_privilege then
    null;
  end;

  insert into public.complaints (user_id, property_id, subject, description, category)
  values (
    'a0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000001',
    'Test complaint',
    'This is a test complaint description.',
    'assessment'
  );
  if not exists (
    select 1 from public.complaints
    where user_id = 'a0000000-0000-4000-8000-000000000001'
      and status = 'submitted'
  ) then
    raise exception 'A citizen must be able to submit their complaint';
  end if;

  perform public.create_demo_payment_intent(
    'c0000000-0000-4000-8000-000000000001',
    1000
  );
  if not exists (
    select 1 from public.payments
    where tax_record_id = 'c0000000-0000-4000-8000-000000000001'
      and is_demo
      and payment_status = 'pending'
  ) then
    raise exception 'Demo payment intents must remain pending and labelled as demo';
  end if;
  if (select amount_paid from public.tax_records where id = 'c0000000-0000-4000-8000-000000000001') <> 0 then
    raise exception 'A demo payment must not change an official balance';
  end if;

  begin
    insert into public.complaints (user_id, subject, description, category)
    values ('a0000000-0000-4000-8000-000000000002', 'Forged complaint', 'This complaint is for another citizen.', 'other');
    raise exception 'A citizen must not submit a complaint for another user';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000003', true);
do $$
begin
  if not exists (select 1 from public.properties where property_id = 'TEST-CIT-A') then
    raise exception 'An officer must see properties in an assigned ward';
  end if;
  if exists (select 1 from public.properties where property_id = 'TEST-CIT-B') then
    raise exception 'An officer must not see properties in an unassigned ward';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000004', true);
do $$
declare
  new_property_id uuid;
  new_tax_record_id uuid;
begin
  if (select count(*) from public.properties) <> 2 then
    raise exception 'An administrator must see all properties';
  end if;

  new_property_id := public.create_property(
    'TEST-ADMIN-001',
    'a0000000-0000-4000-8000-000000000002',
    'Database test property',
    'Test address in ward 7',
    7,
    'residential',
    500,
    500000,
    1
  );
  new_tax_record_id := public.create_tax_assessment(
    new_property_id,
    '2027-28',
    0,
    0,
    current_date + 60
  );
  if (select base_tax from public.tax_records where id = new_tax_record_id) <> 5000 then
    raise exception 'The assessment function must calculate tax from the configured property rate';
  end if;

  perform public.assign_user_role('a0000000-0000-4000-8000-000000000002', 'tax_officer');
end;
$$;

rollback;
