import {
  getSupabaseError,
  isSupabaseConfigured,
  supabase,
  type ComplaintRecord,
  type PaymentRecord,
  type Profile,
  type PropertyRecord,
} from './supabase';

export type BackendStatus =
  | { state: 'not-configured'; message: string }
  | { state: 'migrations-required'; message: string }
  | { state: 'ready'; message: string }
  | { state: 'unreachable'; message: string };

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add the project URL and publishable key to the deployment environment.');
  }
  return supabase;
}

export async function checkBackendStatus(): Promise<BackendStatus> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      state: 'not-configured',
      message: 'Supabase project settings are not configured for this deployment.',
    };
  }

  const { error } = await supabase.from('profiles').select('id').limit(0);
  if (!error || error.code === '42501') {
    return {
      state: 'ready',
      message: 'Supabase is reachable. Sign in to access records protected by database policies.',
    };
  }
  if (error.code === 'PGRST205' || error.code === '42P01') {
    return {
      state: 'migrations-required',
      message: 'The database schema is missing. Run both SQL migration files in order in Supabase SQL Editor.',
    };
  }
  return {
    state: 'unreachable',
    message: `Could not verify the Supabase database: ${getSupabaseError(error)}`,
  };
}

export async function fetchProfile(userId: string): Promise<Profile> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, phone, address, role')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(getSupabaseError(error));
  if (!data) throw new Error('Your account profile was not found. Confirm your email and check the profile trigger in the database migrations.');
  return data as Profile;
}

export async function register(email: string, password: string, name: string, phone: string) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name, phone },
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });

  if (error) throw new Error(getSupabaseError(error));
  if (!data.user) throw new Error('Supabase did not return a user after registration.');
  return { needsEmailConfirmation: !data.session, userId: data.user.id };
}

export async function signIn(email: string, password: string) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(getSupabaseError(error));
  if (!data.user) throw new Error('Supabase did not return a user after sign-in.');

  try {
    const profile = await fetchProfile(data.user.id);
    return profile;
  } catch (error) {
    await client.auth.signOut();
    throw error;
  }
}

export async function loadProperties(ownerId?: string, withOwner = false): Promise<PropertyRecord[]> {
  const client = requireSupabase();
  const ownerField = withOwner ? 'profiles!properties_owner_id_fkey(full_name),' : '';
  const select = `id, property_id, property_description, property_address, ward_number, property_type, area_sqft, assessment_value, tax_rate, owner_id, ${ownerField}tax_records(id, financial_year, total_tax, amount_paid, balance_amount, due_date, status, payments(id, tax_record_id, transaction_reference, amount, payment_method, payment_status, is_demo, paid_at, created_at))`;
  const query = client.from('properties').select(select).order('property_id');
  if (ownerId) query.eq('owner_id', ownerId);

  const { data, error } = await query;
  if (error) throw new Error(getSupabaseError(error));
  return (data || []) as unknown as PropertyRecord[];
}

export async function loadProfiles(): Promise<Profile[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, phone, address, role')
    .order('full_name');
  if (error) throw new Error(getSupabaseError(error));
  return (data || []) as Profile[];
}

export async function loadAllManagedProperties(): Promise<PropertyRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('properties')
    .select('id, property_id, property_description, property_address, ward_number, property_type, area_sqft, assessment_value, tax_rate, owner_id, profiles!properties_owner_id_fkey(full_name), tax_records(id, financial_year, total_tax, amount_paid, balance_amount, due_date, status)')
    .order('property_id');
  if (error) throw new Error(getSupabaseError(error));
  return (data || []) as unknown as PropertyRecord[];
}

export async function loadComplaints(): Promise<ComplaintRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('complaints')
    .select('id, complaint_reference, subject, description, category, status, admin_response, created_at, property_id, user_id')
    .order('created_at', { ascending: false });
  if (error) throw new Error(getSupabaseError(error));
  return (data || []) as ComplaintRecord[];
}

export async function loadPayments(): Promise<PaymentRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('payments')
    .select('id, tax_record_id, transaction_reference, amount, payment_method, payment_status, is_demo, paid_at, created_at')
    .order('created_at', { ascending: false });
  if (error) throw new Error(getSupabaseError(error));
  return (data || []) as PaymentRecord[];
}

export async function createComplaint(input: {
  userId: string;
  propertyId: string;
  subject: string;
  description: string;
  category: ComplaintRecord['category'];
}) {
  const client = requireSupabase();
  const { error } = await client.from('complaints').insert({
    user_id: input.userId,
    property_id: input.propertyId,
    subject: input.subject,
    description: input.description,
    category: input.category,
  });
  if (error) throw new Error(getSupabaseError(error));
}

export async function createProperty(input: {
  propertyId: string;
  ownerId: string;
  description: string;
  address: string;
  wardNumber: number;
  type: PropertyRecord['property_type'];
  areaSqft: number;
  assessmentValue: number;
  taxRate: number;
}) {
  const client = requireSupabase();
  const { error } = await client.rpc('create_property', {
    p_property_id: input.propertyId,
    p_owner_id: input.ownerId,
    p_property_description: input.description || null,
    p_property_address: input.address,
    p_ward_number: input.wardNumber,
    p_property_type: input.type,
    p_area_sqft: input.areaSqft,
    p_assessment_value: input.assessmentValue,
    p_tax_rate: input.taxRate,
  });
  if (error) throw new Error(getSupabaseError(error));
}

export async function createAssessment(input: {
  propertyUuid: string;
  year: string;
  penalty: number;
  discount: number;
  dueDate: string;
}) {
  const client = requireSupabase();
  const { error } = await client.rpc('create_tax_assessment', {
    p_property_id: input.propertyUuid,
    p_financial_year: input.year,
    p_penalty_amount: input.penalty,
    p_discount_amount: input.discount,
    p_due_date: input.dueDate,
  });
  if (error) throw new Error(getSupabaseError(error));
}

export async function updateProperty(input: {
  id: string;
  propertyId: string;
  ownerId: string;
  description: string;
  address: string;
  wardNumber: number;
  type: PropertyRecord['property_type'];
  areaSqft: number;
  assessmentValue: number;
  taxRate: number;
}) {
  const client = requireSupabase();
  const { error } = await client.rpc('update_property', {
    p_property_uuid: input.id,
    p_property_id: input.propertyId,
    p_owner_id: input.ownerId,
    p_property_description: input.description || null,
    p_property_address: input.address,
    p_ward_number: input.wardNumber,
    p_property_type: input.type,
    p_area_sqft: input.areaSqft,
    p_assessment_value: input.assessmentValue,
    p_tax_rate: input.taxRate,
  });
  if (error) throw new Error(getSupabaseError(error));
}

export async function updateComplaint(input: {
  complaintId: string;
  status: ComplaintRecord['status'];
  response: string;
}) {
  const client = requireSupabase();
  const { error } = await client.rpc('update_complaint_status', {
    p_complaint_id: input.complaintId,
    p_status: input.status,
    p_admin_response: input.response || null,
  });
  if (error) throw new Error(getSupabaseError(error));
}

export async function createDemoPaymentIntent(taxRecordId: string, amount: number) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('create_demo_payment_intent', {
    p_tax_record_id: taxRecordId,
    p_amount: amount,
  });
  if (error) throw new Error(getSupabaseError(error));
  return data as string;
}

export function formatRupees(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function friendlyDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}
