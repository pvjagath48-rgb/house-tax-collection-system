import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, BadgeAlert, Building2, CircleHelp, Coins, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState, PageIntro, StatusPill } from '../components/PortalPrimitives';
import { formatRupees, loadAllManagedProperties, loadComplaints, loadPayments } from '../lib/data';
import type { ComplaintRecord, PaymentRecord, PropertyRecord } from '../lib/supabase';

export default function AdminDashboard() {
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [nextProperties, nextPayments, nextComplaints] = await Promise.all([
        loadAllManagedProperties(),
        loadPayments(),
        loadComplaints(),
      ]);
      setProperties(nextProperties);
      setPayments(nextPayments);
      setComplaints(nextComplaints);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load administrative records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const taxRecords = properties.flatMap((property) => property.tax_records || []);
  const assessed = taxRecords.reduce((sum, record) => sum + Number(record.total_tax), 0);
  const outstanding = taxRecords.reduce((sum, record) => sum + Number(record.balance_amount), 0);
  const verifiedPayments = payments.filter((payment) => payment.payment_status === 'successful' && !payment.is_demo);
  const collected = verifiedPayments.reduce((sum, payment) => sum + Number(payment.amount), 0);
  const openRequests = complaints.filter((complaint) => complaint.status === 'submitted' || complaint.status === 'under_review');
  const propertyByTaxId = new Map(taxRecords.map((record) => [record.id, properties.find((property) => property.tax_records?.some((tax) => tax.id === record.id))]));

  return (
    <div className="portal-page">
      <PageIntro kicker="MUNICIPAL OFFICE / OPERATIONS" title="The civic ledger." description="A live overview of the records your role is authorized to manage." action={<span className="admin-verified"><BadgeAlert size={15} /> AUTHORIZED STAFF VIEW</span>} />
      {loading ? <LoadingState label="Loading authorized municipal records" /> : error ? <ErrorState message={error} onRetry={() => void refresh()} /> : (
        <>
          <section className="metric-grid">
            <article className="metric-card"><span>PROPERTIES IN SCOPE</span><strong>{properties.length.toLocaleString('en-IN')}</strong><small>Visible under your ward and role access</small><Building2 size={18} /></article>
            <article className="metric-card"><span>TAX ASSESSED</span><strong>{formatRupees(assessed)}</strong><small>Visible assessment records</small><FileText size={18} /></article>
            <article className="metric-card"><span>VERIFIED COLLECTION</span><strong>{formatRupees(collected)}</strong><small>Provider-verified payments only</small><Coins size={18} /></article>
            <article className="metric-card metric-card-highlight"><span>OUTSTANDING BALANCE</span><strong>{formatRupees(outstanding)}</strong><small>Balance on visible tax records</small><ArrowUpRight size={18} /></article>
          </section>

          <div className="admin-command-row">
            <Link to="/properties" className="admin-command"><span className="admin-command-number">01</span><span><strong>Manage property records</strong><small>Create and update authorized property records</small></span><ArrowUpRight size={17} /></Link>
            <Link to="/tax" className="admin-command"><span className="admin-command-number">02</span><span><strong>Prepare an assessment</strong><small>Calculate tax from configured property values</small></span><ArrowUpRight size={17} /></Link>
            <Link to="/complaints" className="admin-command"><span className="admin-command-number">03</span><span><strong>Respond to civic requests</strong><small>{openRequests.length.toLocaleString('en-IN')} open request{openRequests.length === 1 ? '' : 's'} in your permitted scope</small></span><ArrowUpRight size={17} /></Link>
          </div>

          <div className="portal-section admin-record-grid">
            <section className="admin-record-panel">
              <div className="portal-section-heading"><div><span className="micro-label">RECENT ACTIVITY</span><h2>Verified payments</h2><p>Unverified and demo payment intents are excluded.</p></div><Link className="text-link portal-text-link" to="/payments">See history <ArrowRight size={15} /></Link></div>
              {verifiedPayments.length === 0 ? <EmptyState title="No verified payments are recorded." body="Only payment confirmations entered by the trusted provider-verification workflow appear here." /> : (
                <div className="compact-record-list">{verifiedPayments.slice(0, 5).map((payment) => {
                  const property = propertyByTaxId.get(payment.tax_record_id);
                  return <div className="compact-record" key={payment.id}><span className="record-icon"><Coins size={15} /></span><span><strong>{property?.property_id || 'Property record'}</strong><small>{payment.transaction_reference || 'Verified transaction'} · {payment.paid_at ? new Date(payment.paid_at).toLocaleDateString('en-IN') : 'Date unavailable'}</small></span><b>{formatRupees(Number(payment.amount))}</b></div>;
                })}</div>
              )}
            </section>
            <section className="admin-record-panel">
              <div className="portal-section-heading"><div><span className="micro-label">CITIZEN SUPPORT</span><h2>Requests to review</h2><p>Visible under your authorized access.</p></div><Link className="text-link portal-text-link" to="/complaints">Open inbox <ArrowRight size={15} /></Link></div>
              {openRequests.length === 0 ? <EmptyState title="No open requests." body="New resident requests will appear here when they are submitted." /> : (
                <div className="compact-record-list">{openRequests.slice(0, 5).map((complaint) => <Link className="compact-record request-record" to="/complaints" key={complaint.id}><span className="record-icon"><CircleHelp size={15} /></span><span><strong>{complaint.subject}</strong><small>{complaint.complaint_reference} · {new Date(complaint.created_at).toLocaleDateString('en-IN')}</small></span><StatusPill status={complaint.status} /></Link>)}</div>
              )}
            </section>
          </div>
          <p className="portal-disclaimer">Dashboard totals are calculated from authorized database records. Row-level security remains enforced by Supabase.</p>
        </>
      )}
    </div>
  );
}
