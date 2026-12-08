import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, CircleHelp, CreditCard, House, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, ErrorState, LoadingState, PageIntro, StatusPill } from '../components/PortalPrimitives';
import { formatRupees, loadProperties } from '../lib/data';
import type { PropertyRecord } from '../lib/supabase';

export default function CitizenDashboard() {
  const { profile } = useAuth();
  const [records, setRecords] = useState<PropertyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [year, setYear] = useState('');

  const refresh = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError('');
    try {
      setRecords(await loadProperties(profile.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load properties.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => { void refresh(); }, [refresh]);

  const availableYears = [...new Set(records.flatMap((property) => property.tax_records || []).map((record) => record.financial_year))].sort().reverse();
  const activeYear = year || availableYears[0] || '';
  const displayedRecords = records.map((property) => ({
    property,
    taxes: (property.tax_records || []).filter((record) => record.financial_year === activeYear),
  }));
  const totals = displayedRecords.reduce((summary, item) => {
    for (const tax of item.taxes) {
      summary.assessed += Number(tax.total_tax);
      summary.paid += Number(tax.amount_paid);
      summary.balance += Number(tax.balance_amount);
    }
    return summary;
  }, { assessed: 0, paid: 0, balance: 0 });

  return (
    <div className="portal-page">
      <PageIntro
        kicker="CITIZEN / OVERVIEW"
        title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, ${profile?.full_name.split(' ')[0] || 'there'}.`}
        description="A clear view of your property records and current tax assessments."
        action={<label className="year-select"><span>FINANCIAL YEAR</span><select value={activeYear} onChange={(event) => setYear(event.target.value)} disabled={!availableYears.length}><option value="">All years</option>{availableYears.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>}
      />

      <section className="portal-welcome-strip">
        <div className="welcome-strip-icon"><ShieldCheck size={19} /></div>
        <div><strong>Your account, in good order.</strong><span>Records shown here are limited to properties assigned to your authenticated account.</span></div>
        <span className="welcome-strip-ref">SECURE / RLS</span>
      </section>

      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={() => void refresh()} /> : (
        <>
          <section className="metric-grid">
            <article className="metric-card"><span>REGISTERED PROPERTIES</span><strong>{records.length.toLocaleString('en-IN')}</strong><small>Assigned to your account</small><House size={18} /></article>
            <article className="metric-card"><span>ASSESSED THIS YEAR</span><strong>{formatRupees(totals.assessed)}</strong><small>{activeYear || 'No financial year selected'}</small><span className="metric-symbol">₹</span></article>
            <article className="metric-card"><span>PAID</span><strong>{formatRupees(totals.paid)}</strong><small>Recorded by the municipality</small><CreditCard size={18} /></article>
            <article className="metric-card metric-card-highlight"><span>OUTSTANDING</span><strong>{formatRupees(totals.balance)}</strong><small>See official notice for instructions</small><ArrowUpRight size={18} /></article>
          </section>

          <section className="portal-section">
            <div className="portal-section-heading"><div><span className="micro-label">PROPERTY REGISTER</span><h2>Your properties</h2><p>Verified property and assessment records</p></div><Link className="text-link portal-text-link" to="/properties">View all <ArrowRight size={15} /></Link></div>
            {records.length === 0 ? <EmptyState title="No property records are linked to your account." body="If you believe this is incorrect, contact your municipal office or submit a support request after a property is assigned." /> : (
              <div className="records-table-wrap"><table className="records-table">
                <thead><tr><th>PROPERTY ID</th><th>ADDRESS</th><th>ASSESSMENT</th><th>STATUS</th><th /></tr></thead>
                <tbody>{displayedRecords.filter((row) => row.taxes.length).map(({ property, taxes }) => (
                  <tr key={property.id}><td><strong>{property.property_id}</strong><small>Ward {property.ward_number}</small></td><td>{property.property_address}</td><td>{taxes.map((record) => <span key={record.id}>{formatRupees(Number(record.total_tax))}<small>{record.financial_year}</small></span>)}</td><td>{taxes.map((record) => <StatusPill key={record.id} status={record.status} />)}</td><td><Link className="table-arrow" to={`/properties/${property.id}`} aria-label={`View ${property.property_id}`}><ArrowUpRight size={16} /></Link></td></tr>
                ))}</tbody>
              </table></div>
            )}
          </section>

          <section className="citizen-actions-grid">
            <Link to="/payments" className="portal-action-card"><span className="action-card-icon"><CreditCard size={18} /></span><span className="micro-label">PAYMENT HISTORY</span><strong>Review recorded payments</strong><span className="action-card-bottom">See transaction details <ArrowUpRight size={14} /></span></Link>
            <Link to="/complaints" className="portal-action-card"><span className="action-card-icon"><CircleHelp size={18} /></span><span className="micro-label">CIVIC SUPPORT</span><strong>Ask for help with a record</strong><span className="action-card-bottom">Create or track a request <ArrowUpRight size={14} /></span></Link>
          </section>
          <p className="portal-disclaimer">Displayed figures are database records only. Use your official municipal notice for payment instructions and deadlines.</p>
        </>
      )}
    </div>
  );
}
