(function () {
  const supabaseUrl = window.SUPABASE_URL || 'https://example-project.supabase.co';
  const supabaseAnonKey = window.SUPABASE_ANON_KEY || 'demo-anon-key';

    window.appConfig = {
    siteName: 'Digital House Tax',
    demoNotice: 'Demo data only — no live database is connected yet.',
    supabase: null,
    isSupabaseReady: false,
    properties: [
    {
      id: 'PT-1045',
      owner: 'Asha Sharma',
      address: '12, Green Park, Bengaluru',
      type: 'Independent House',
      area: 1450,
      financialYear: '2025-26',
      annualTax: 18000,
      paid: 12000,
      dueDate: '2026-03-31',
      status: 'Partially Paid',
      paymentMethod: 'UPI',
      verified: true,
      payments: [
        { id: 'TXN-2071', date: '2025-05-12', amount: 6500, status: 'Verified', method: 'UPI' },
        { id: 'TXN-2167', date: '2025-09-24', amount: 5500, status: 'Verified', method: 'Net Banking' }
      ]
    },
    {
      id: 'PT-1089',
      owner: 'Raghav Nair',
      address: '7th Floor, Sunset Residency, Mysuru',
      type: 'Apartment',
      area: 980,
      financialYear: '2025-26',
      annualTax: 12600,
      paid: 12600,
      dueDate: '2026-02-25',
      status: 'Paid',
      paymentMethod: 'Debit Card',
      verified: true,
      payments: [
        { id: 'TXN-2208', date: '2025-07-18', amount: 12600, status: 'Verified', method: 'Debit Card' }
      ]
    },
    {
      id: 'PT-1124',
      owner: 'Mohan Das',
      address: '45, Market Road, Hubballi',
      type: 'Commercial Shop',
      area: 720,
      financialYear: '2025-26',
      annualTax: 21400,
      paid: 8800,
      dueDate: '2026-01-12',
      status: 'Pending',
      paymentMethod: 'Not Selected',
      verified: false,
      payments: [
        { id: 'TXN-2254', date: '2025-06-20', amount: 8800, status: 'Pending', method: 'UPI' }
      ]
    }
  ],
  payments: [
    {
      transactionId: 'TXN-2071',
      propertyId: 'PT-1045',
      financialYear: '2025-26',
      paymentDate: '2025-05-12',
      amount: 6500,
      method: 'UPI',
      status: 'Verified'
    },
    {
      transactionId: 'TXN-2167',
      propertyId: 'PT-1045',
      financialYear: '2025-26',
      paymentDate: '2025-09-24',
      amount: 5500,
      method: 'Net Banking',
      status: 'Verified'
    },
    {
      transactionId: 'TXN-2208',
      propertyId: 'PT-1089',
      financialYear: '2025-26',
      paymentDate: '2025-07-18',
      amount: 12600,
      method: 'Debit Card',
      status: 'Verified'
    },
    {
      transactionId: 'TXN-2254',
      propertyId: 'PT-1124',
      financialYear: '2025-26',
      paymentDate: '2025-06-20',
      amount: 8800,
      method: 'UPI',
      status: 'Pending'
    }
  ],
  taxRecords: [
    { propertyId: 'PT-1045', financialYear: '2025-26', assessment: 18000, dueDate: '2026-03-31', status: 'Partially Paid' },
    { propertyId: 'PT-1089', financialYear: '2025-26', assessment: 12600, dueDate: '2026-02-25', status: 'Paid' },
    { propertyId: 'PT-1124', financialYear: '2025-26', assessment: 21400, dueDate: '2026-01-12', status: 'Pending' },
    { propertyId: 'PT-1045', financialYear: '2024-25', assessment: 17250, dueDate: '2025-03-31', status: 'Paid' }
  ],
  complaints: [
    {
      id: 'CMP-101',
      subject: 'Tax calculation mismatch',
      propertyId: 'PT-1045',
      description: 'The latest tax notice appears higher than the assessed amount in the old receipt.',
      status: 'Open'
    },
    {
      id: 'CMP-102',
      subject: 'Payment receipt missing',
      propertyId: 'PT-1089',
      description: 'I need a digital receipt for the verified payment made in July.',
      status: 'Resolved'
    }
  ],
  formatCurrency(value) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(Number(value || 0));
  },
  formatDate(dateValue) {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(new Date(dateValue));
  },

  async initializeSupabase() {
  if (window.appConfig.isSupabaseReady && window.appConfig.supabase) {
    return window.appConfig.supabase;
  }

  if (!window.supabase) {
    console.warn('Supabase client not loaded. Using demo mode.');
    window.appConfig.isSupabaseReady = false;
    return null;
  }

  const url = window.SUPABASE_URL || '';
  const key = window.SUPABASE_ANON_KEY || '';

  if (!url || !key || url.includes('example-project') || key.includes('demo')) {
    console.warn('Supabase credentials are not configured. Using demo mode.');
    window.appConfig.isSupabaseReady = false;
    return null;
  }

  const client = window.supabase.createClient(url, key);
  window.appConfig.supabase = client;
  window.appConfig.isSupabaseReady = true;
  return client;
  }
  };

  window.appConfig.initializeSupabase();
})();
