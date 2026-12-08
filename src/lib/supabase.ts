import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && publishableKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, publishableKey!, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    })
  : null;

export type AppRole = 'citizen' | 'tax_officer' | 'admin';

export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  address: string | null;
  role: AppRole;
}

export interface TaxRecord {
  id: string;
  financial_year: string;
  total_tax: number;
  amount_paid: number;
  balance_amount: number;
  due_date: string;
  status: 'pending' | 'partially_paid' | 'paid' | 'overdue';
  payments?: PaymentRecord[];
}

export interface PropertyRecord {
  id: string;
  property_id: string;
  property_description: string | null;
  property_address: string;
  ward_number: number;
  property_type: 'residential' | 'commercial' | 'other';
  area_sqft: number;
  assessment_value: number;
  tax_rate: number;
  owner_id: string;
  profiles?: Pick<Profile, 'full_name'> | null;
  tax_records?: TaxRecord[];
}

export interface PaymentRecord {
  id: string;
  tax_record_id: string;
  transaction_reference: string | null;
  amount: number;
  payment_method: string;
  payment_status: 'pending' | 'successful' | 'failed' | 'refunded';
  is_demo: boolean;
  paid_at: string | null;
  created_at: string;
}

export interface ComplaintRecord {
  id: string;
  complaint_reference: string;
  subject: string;
  description: string;
  category: 'assessment' | 'payment' | 'property' | 'other';
  status: 'submitted' | 'under_review' | 'resolved' | 'rejected';
  admin_response: string | null;
  created_at: string;
  property_id: string | null;
  user_id: string;
}

export function getSupabaseError(error: { code?: string; message: string }) {
  if (error.code === 'PGRST205' || error.code === '42P01') {
    return 'The Supabase database schema is not installed yet. Run both migration files in order in the project SQL Editor.';
  }
  if (error.code === '42501' || error.code === 'PGRST301') {
    return 'This account does not have permission for that action. Check the account role and database access policies.';
  }
  return error.message;
}
