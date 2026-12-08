import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Calculator, FilePlus2 } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState, PageIntro, StatusPill } from '../components/PortalPrimitives';
import { createAssessment, formatRupees, friendlyDate, loadAllManagedProperties } from '../lib/data';
import type { PropertyRecord } from '../lib/supabase';

function currentFinancialYear() {
  const now = new Date();
  const start = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

function localDate(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function TaxAssessmentsPage() {
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [year, setYear] = useState(currentFinancialYear());
  const [dueDate, setDueDate] = useState(() => {
    const now = new Date();
    const start = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
    return localDate(start + 1, 3, 31);
  });
  const [penalty, setPenalty] = useState('0');
  const [discount, setDiscount] = useState('0');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await loadAllManagedProperties();
      setProperties(result);
      setSelectedPropertyId((current) => current || result[0]?.id || '');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load properties for assessment.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const selectedProperty = properties.find((property) => property.id === selectedPropertyId);
  const baseTax = selectedProperty ? Number(selectedProperty.assessment_value) * Number(selectedProperty.tax_rate) / 100 : 0;
  const projectedTotal = Math.max(0, baseTax + Number(penalty || 0) - Number(discount || 0));
  const allTaxes = properties.flatMap((property) => (property.tax_records || []).map((record) => ({ property, record })));
  const filteredTaxes = allTaxes.filter(({ property, record }) => {
    const query = search.trim().toLowerCase();
    return (!query || property.property_id.toLowerCase().includes(query) || property.property_address.toLowerCase().includes(query)) &&
      (!year || record.financial_year === year);
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPropertyId) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await createAssessment({
        propertyUuid: selectedPropertyId,
        year,
        penalty: Number(penalty),
        discount: Number(discount),
        dueDate,
      });
      setMessage(`Assessment created for ${selectedProperty?.property_id || 'the selected property'}. The server calculated the official database total.`);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The assessment could not be created.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="portal-page">
      <PageIntro kicker="MUNICIPAL OFFICE / ASSESSMENTS" title="Assessment desk." description="Create tax records using the database calculation and permitted ward scope." />
      {message && <div className="form-message form-message-success" role="status">{message}</div>}
      {loading ? <LoadingState label="Loading authorized properties" /> : error && !properties.length ? <ErrorState message={error} onRetry={() => void refresh()} /> : (
        <>
          <section className="assessment-workspace">
            <div className="assessment-form-panel">
              <span className="section-index">NEW TAX RECORD</span>
              <h2>Build an assessment.</h2>
              <p>Tax is calculated from the stored property value and rate. The database validates totals and balance.</p>
              <form className="data-form" onSubmit={(event) => void submit(event)}>
                <label><span>Property</span><select value={selectedPropertyId} onChange={(event) => setSelectedPropertyId(event.target.value)} required><option value="" disabled>Select authorized property</option>{properties.map((property) => <option value={property.id} key={property.id}>{property.property_id} · Ward {property.ward_number}</option>)}</select></label>
                <div className="form-grid">
                  <label><span>Financial year</span><input value={year} onChange={(event) => setYear(event.target.value)} pattern="[0-9]{4}-[0-9]{2}" placeholder="2026-27" required /></label>
                  <label><span>Due date</span><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} required /></label>
                  <label><span>Penalty (₹)</span><input type="number" value={penalty} onChange={(event) => setPenalty(event.target.value)} min="0" step="0.01" required /></label>
                  <label><span>Discount (₹)</span><input type="number" value={discount} onChange={(event) => setDiscount(event.target.value)} min="0" step="0.01" required /></label>
                </div>
                <div className="assessment-calculation"><span><Calculator size={16} /> SERVER-CALCULATED BASIS</span><div><small>Base · {formatRupees(baseTax)}</small><small>Penalty · {formatRupees(Number(penalty || 0))}</small><small>Discount · −{formatRupees(Number(discount || 0))}</small></div><strong>Illustrative total <b>{formatRupees(projectedTotal)}</b></strong><p>Preview only. Database function applies official project tax formula.</p></div>
                {error && <div className="form-message form-message-error" role="alert">{error}</div>}
                <button className="button button-lime" type="submit" disabled={saving || !properties.length}><FilePlus2 size={16} /> {saving ? 'Creating…' : 'Create assessment'}</button>
              </form>
            </div>
            <div className="assessment-context">
              <div className="context-art"><div className="context-ring"><span>₹</span></div><span className="context-coordinate">TAX / RECORD<br />CALCULATION ENGINE</span><i className="context-beam" /></div>
              <div className="context-copy"><span className="micro-label">ACCOUNTABLE BY DESIGN</span><h3>Calculated once.<br />Recorded clearly.</h3><p>Assessment totals, outstanding balances, and status are enforced by database triggers—not by trusting browser inputs.</p></div>
            </div>
          </section>

          <section className="portal-section">
            <div className="portal-section-heading"><div><span className="micro-label">OFFICIAL RECORDS</span><h2>Assessments</h2><p>Records visible under your municipal role.</p></div><label className="year-select"><span>FILTER YEAR</span><input className="table-year-input" value={year} onChange={(event) => setYear(event.target.value)} /></label></div>
            <label className="portal-search assessment-search"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search property ID or address" aria-label="Search tax records" /></label>
            {error && properties.length > 0 && <ErrorState message={error} onRetry={() => void refresh()} />}
            {filteredTaxes.length === 0 ? <EmptyState title="No assessment records for this selection." body="Choose another financial year, or create an assessment for a property in your authorized scope." /> : (
              <div className="records-table-wrap"><table className="records-table">
                <thead><tr><th>PROPERTY ID</th><th>FINANCIAL YEAR</th><th>ASSESSED (₹)</th><th>PAID (₹)</th><th>BALANCE (₹)</th><th>DUE DATE</th><th>STATUS</th></tr></thead>
                <tbody>{filteredTaxes.map(({ property, record }) => <tr key={record.id}><td><strong>{property.property_id}</strong><small>Ward {property.ward_number}</small></td><td>{record.financial_year}</td><td>{formatRupees(Number(record.total_tax))}</td><td>{formatRupees(Number(record.amount_paid))}</td><td>{formatRupees(Number(record.balance_amount))}</td><td>{friendlyDate(record.due_date)}</td><td><StatusPill status={record.status} /></td></tr>)}</tbody>
              </table></div>
            )}
          </section>
          <p className="portal-disclaimer">Assessment formulas and rates must match the applicable local authority’s rules before any operational use.</p>
        </>
      )}
    </div>
  );
}
