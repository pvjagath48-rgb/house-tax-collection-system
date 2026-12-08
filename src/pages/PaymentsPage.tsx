import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowDownToLine, CreditCard, ExternalLink, ReceiptText } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, ErrorState, LoadingState, PageIntro, StatusPill } from '../components/PortalPrimitives';
import { createDemoPaymentIntent, formatRupees, friendlyDate, loadProperties } from '../lib/data';
import type { PaymentRecord, PropertyRecord, TaxRecord } from '../lib/supabase';

type PaymentRow = PaymentRecord & { property: PropertyRecord; financialYear: string };
type TaxOption = { property: PropertyRecord; tax: TaxRecord };

export default function PaymentsPage() {
  const { profile } = useAuth();
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [selectedTaxId, setSelectedTaxId] = useState('');
  const [amount, setAmount] = useState('');
  const [query, setQuery] = useState('');

  const refresh = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError('');
    try {
      const rows = await loadProperties(profile.id);
      setProperties(rows);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load payment records.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => { void refresh(); }, [refresh]);

  const taxOptions = useMemo<TaxOption[]>(() => properties.flatMap((property) => (property.tax_records || [])
    .filter((tax) => Number(tax.balance_amount) > 0)
    .map((tax) => ({ property, tax }))), [properties]);
  const selectedTax = taxOptions.find((option) => option.tax.id === selectedTaxId);
  const paymentRows = useMemo<PaymentRow[]>(() => properties.flatMap((property) => (property.tax_records || [])
    .flatMap((tax) => (tax.payments || []).map((payment) => ({ ...payment, property, financialYear: tax.financial_year })))), [properties]);
  const filteredRows = paymentRows.filter((payment) => {
    const needle = query.trim().toLowerCase();
    return !needle || payment.property.property_id.toLowerCase().includes(needle) ||
      (payment.transaction_reference || '').toLowerCase().includes(needle);
  });

  async function submitDemoIntent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTax || !amount) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const intentId = await createDemoPaymentIntent(selectedTax.tax.id, Number(amount));
      setMessage(`Demo intent created (${intentId}). No money was charged and the tax record remains unpaid until an authorized payment verifier confirms a transaction.`);
      setAmount('');
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The demo payment intent could not be created.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="portal-page">
      <PageIntro kicker="CITIZEN / PAYMENT RECORDS" title="Every transaction, accounted for." description="Review verified payments and clearly labelled demo intents linked to your tax records." />
      {message && <div className="form-message form-message-success" role="status">{message}</div>}
      {loading ? <LoadingState label="Loading your payment history" /> : error && !properties.length ? <ErrorState message={error} onRetry={() => void refresh()} /> : (
        <>
          <section className="payment-notice">
            <span className="payment-notice-icon"><CreditCard size={19} /></span>
            <div><span className="micro-label">PAYMENTS ARE NOT LIVE</span><strong>No payment gateway is connected.</strong><p>You can review confirmed records. A demo intent does not move money or mark tax as paid.</p></div>
            <span className="payment-notice-label">DEMO ONLY</span>
          </section>

          <section className="portal-section payment-section">
            <div className="portal-section-heading"><div><span className="micro-label">VERIFIED RECORDS</span><h2>Payment history</h2><p>Only records returned under your account permissions appear.</p></div><button className="button button-outline button-small" type="button" onClick={() => window.print()}><ArrowDownToLine size={14} /> Print history</button></div>
            <label className="portal-search payment-search"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search property ID or transaction reference" aria-label="Search payments" /></label>
            {error && properties.length > 0 && <ErrorState message={error} onRetry={() => void refresh()} />}
            {filteredRows.length === 0 ? <EmptyState title="No payment records to show." body="Verified payment activity will appear here after it is recorded by the authorized payment-verification workflow." /> : (
              <div className="records-table-wrap"><table className="records-table">
                <thead><tr><th>TRANSACTION</th><th>PROPERTY</th><th>FINANCIAL YEAR</th><th>DATE</th><th>AMOUNT (₹)</th><th>METHOD</th><th>STATUS</th></tr></thead>
                <tbody>{filteredRows.map((payment) => <tr key={payment.id}><td><strong>{payment.transaction_reference || 'Intent reference'}</strong><small>{payment.is_demo ? 'Demo intent' : 'Provider record'}</small></td><td>{payment.property.property_id}</td><td>{payment.financialYear}</td><td>{payment.paid_at ? friendlyDate(payment.paid_at) : friendlyDate(payment.created_at)}</td><td>{formatRupees(Number(payment.amount))}</td><td>{payment.payment_method.replaceAll('_', ' ')}</td><td><StatusPill status={payment.is_demo ? `demo ${payment.payment_status}` : payment.payment_status} /></td></tr>)}</tbody>
              </table></div>
            )}
          </section>

          <section className="demo-payment-panel">
            <div className="demo-payment-copy"><span className="section-index">OPTIONAL / DATABASE TEST</span><h2>Create a demo payment intent.</h2><p>This calls the database’s guarded demo-intent function. It never charges money, confirms a payment, or clears an outstanding balance.</p></div>
            {taxOptions.length === 0 ? <div className="demo-payment-empty"><ReceiptText size={17} /><span>No outstanding tax records are available for a demo intent.</span></div> : (
              <form className="demo-intent-form" onSubmit={(event) => void submitDemoIntent(event)}>
                <label><span>Tax record</span><select value={selectedTaxId || taxOptions[0].tax.id} onChange={(event) => setSelectedTaxId(event.target.value)}>{taxOptions.map(({ property, tax }) => <option value={tax.id} key={tax.id}>{property.property_id} · {tax.financial_year} · balance {formatRupees(Number(tax.balance_amount))}</option>)}</select></label>
                <label><span>Intent amount (₹)</span><input type="number" value={amount} onChange={(event) => setAmount(event.target.value)} min="0.01" max={selectedTax?.tax.balance_amount || taxOptions[0].tax.balance_amount} step="0.01" placeholder="Enter an amount" required /></label>
                {error && properties.length > 0 && <div className="form-message form-message-error" role="alert">{error}</div>}
                <button className="button button-lime" type="submit" disabled={saving}><ExternalLink size={15} />{saving ? 'Creating intent…' : 'Create demo intent'}</button>
              </form>
            )}
          </section>
          <p className="portal-disclaimer">No card, UPI, banking, or payment-gateway details are collected on this page.</p>
        </>
      )}
    </div>
  );
}
