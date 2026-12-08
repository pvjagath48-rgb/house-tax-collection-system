import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Building2, MapPin, ReceiptText, ShieldCheck } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, ErrorState, LoadingState, PageIntro, StatusPill } from '../components/PortalPrimitives';
import { createDemoPaymentIntent, formatRupees, friendlyDate, loadProperties } from '../lib/data';
import type { PropertyRecord } from '../lib/supabase';

export default function PropertyDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const propertyId = id || searchParams.get('id');
  const { profile } = useAuth();
  const [property, setProperty] = useState<PropertyRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!profile || !propertyId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const records = await loadProperties(profile.role === 'admin' || profile.role === 'tax_officer' ? undefined : profile.id, true);
      setProperty(records.find((record) => record.id === propertyId || record.property_id === propertyId) || null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load this property.');
    } finally {
      setLoading(false);
    }
  }, [profile, propertyId]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function createIntent(taxRecordId: string, balance: number) {
    setBusy(true);
    setActionMessage('');
    setError('');
    try {
      const intentId = await createDemoPaymentIntent(taxRecordId, balance);
      setActionMessage(`Demo payment intent ${intentId} created. No money was charged; the outstanding balance is unchanged.`);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The demo intent could not be created.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="portal-page"><LoadingState label="Loading verified property details" /></div>;
  if (error && !property) return <div className="portal-page"><ErrorState message={error} onRetry={() => void refresh()} /></div>;
  if (!property) return <div className="portal-page"><Link to="/properties" className="line-link"><ArrowLeft size={15} /> Back to property records</Link><EmptyState title="This property record is not available." body="It may not be assigned to your account, or your access may have changed." /></div>;

  const taxes = (property.tax_records || []).slice().sort((a, b) => b.financial_year.localeCompare(a.financial_year));
  const baseTax = Number(property.assessment_value) * Number(property.tax_rate) / 100;

  return (
    <div className="portal-page">
      <Link to="/properties" className="line-link detail-back"><ArrowLeft size={15} /> Property register</Link>
      <PageIntro kicker={`PROPERTY / ${property.property_id}`} title={property.property_id} description={property.property_description || 'Verified property record and associated assessments.'} action={<span className="admin-verified"><ShieldCheck size={15} /> AUTHORIZED RECORD</span>} />
      {actionMessage && <div className="form-message form-message-success" role="status">{actionMessage}</div>}
      {error && <ErrorState message={error} onRetry={() => void refresh()} />}
      <section className="property-hero-card">
        <div className="property-hero-visual"><div className="property-hero-grid" /><div className="property-hero-house"><Building2 size={54} strokeWidth={0.8} /></div><span className="property-hero-id">RECORD / {property.property_id}</span><span className="property-hero-ward">WARD {property.ward_number.toString().padStart(2, '0')}</span></div>
        <div className="property-hero-info">
          <span className="section-index">REGISTERED ADDRESS</span>
          <h2>{property.property_address}</h2>
          <p><MapPin size={15} /> Ward {property.ward_number} · {property.property_type}</p>
          <div className="property-hero-metrics"><span><small>AREA</small><strong>{Number(property.area_sqft).toLocaleString('en-IN')} <i>sq. ft.</i></strong></span><span><small>ASSESSED VALUE</small><strong>{formatRupees(Number(property.assessment_value))}</strong></span><span><small>CONFIGURED TAX RATE</small><strong>{Number(property.tax_rate).toLocaleString('en-IN')}%</strong></span><span><small>ILLUSTRATIVE BASE</small><strong>{formatRupees(baseTax)}</strong></span></div>
        </div>
      </section>

      <section className="portal-section detail-assessment-section">
        <div className="portal-section-heading"><div><span className="micro-label">ASSESSMENT HISTORY</span><h2>Tax records</h2><p>Tax totals and balances are stored and calculated in the database.</p></div></div>
        {taxes.length === 0 ? <EmptyState title="No assessments have been recorded." body="A municipal administrator must create an assessment before a due amount can be displayed." /> : (
          <div className="records-table-wrap"><table className="records-table">
            <thead><tr><th>YEAR</th><th>TOTAL (₹)</th><th>PAID (₹)</th><th>BALANCE (₹)</th><th>DUE DATE</th><th>STATUS</th><th /></tr></thead>
            <tbody>{taxes.map((tax) => <tr key={tax.id}><td><strong>{tax.financial_year}</strong></td><td>{formatRupees(Number(tax.total_tax))}</td><td>{formatRupees(Number(tax.amount_paid))}</td><td>{formatRupees(Number(tax.balance_amount))}</td><td>{friendlyDate(tax.due_date)}</td><td><StatusPill status={tax.status} /></td><td>{Number(tax.balance_amount) > 0 && profile?.role === 'citizen' ? <button className="table-edit" type="button" disabled={busy} onClick={() => void createIntent(tax.id, Number(tax.balance_amount))}>Demo intent</button> : null}</td></tr>)}</tbody>
          </table></div>
        )}
      </section>
      <section className="detail-followup"><span className="record-icon"><ReceiptText size={17} /></span><div><strong>Need to review a payment record?</strong><span>Payment history is limited to transactions returned for this property.</span></div><Link className="button button-outline button-small" to="/payments">Payment history <ArrowUpRight size={14} /></Link></section>
      <p className="portal-disclaimer">A demo payment intent is not a payment and does not change this assessment. Follow official local-authority instructions.</p>
    </div>
  );
}
