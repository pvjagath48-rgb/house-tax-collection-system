import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, Plus, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, ErrorState, LoadingState, PageIntro } from '../components/PortalPrimitives';
import { createProperty, formatRupees, loadAllManagedProperties, loadProfiles, loadProperties, updateProperty } from '../lib/data';
import type { Profile, PropertyRecord } from '../lib/supabase';

type PropertyFormValues = {
  propertyId: string;
  ownerId: string;
  description: string;
  address: string;
  wardNumber: number;
  type: PropertyRecord['property_type'];
  areaSqft: number;
  assessmentValue: number;
  taxRate: number;
};

function PropertyForm({
  property,
  profiles,
  onCancel,
  onSave,
}: {
  property: PropertyRecord | null;
  profiles: Profile[];
  onCancel: () => void;
  onSave: (values: PropertyFormValues) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values: PropertyFormValues = {
      propertyId: String(form.get('propertyId') || '').trim(),
      ownerId: String(form.get('ownerId') || ''),
      description: String(form.get('description') || '').trim(),
      address: String(form.get('address') || '').trim(),
      wardNumber: Number(form.get('wardNumber')),
      type: String(form.get('type') || 'residential') as PropertyRecord['property_type'],
      areaSqft: Number(form.get('areaSqft')),
      assessmentValue: Number(form.get('assessmentValue')),
      taxRate: Number(form.get('taxRate')),
    };
    setBusy(true);
    setError('');
    try {
      await onSave(values);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The property could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="dialog-scrim" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <section className="property-dialog" role="dialog" aria-modal="true" aria-labelledby="property-form-heading">
        <div className="dialog-heading"><div><span className="section-index">{property ? 'EDIT RECORD' : 'NEW RECORD'}</span><h2 id="property-form-heading">{property ? 'Update property.' : 'Add a property.'}</h2></div><button className="icon-button" type="button" onClick={onCancel} aria-label="Close form"><X size={18} /></button></div>
        <form className="data-form" onSubmit={(event) => void submit(event)}>
          <div className="form-grid">
            <label><span>Property ID</span><input name="propertyId" defaultValue={property?.property_id || ''} minLength={3} maxLength={32} pattern="[A-Za-z0-9][A-Za-z0-9-]{2,31}" required /></label>
            <label><span>Resident owner</span><select name="ownerId" defaultValue={property?.owner_id || profiles[0]?.id || ''} required>{profiles.map((person) => <option value={person.id} key={person.id}>{person.full_name} · {person.role}</option>)}</select></label>
            <label className="form-span-two"><span>Property address</span><textarea name="address" defaultValue={property?.property_address || ''} minLength={1} maxLength={500} required rows={2} /></label>
            <label><span>Ward number</span><input name="wardNumber" type="number" defaultValue={property?.ward_number || ''} min={1} step={1} required /></label>
            <label><span>Property type</span><select name="type" defaultValue={property?.property_type || 'residential'}><option value="residential">Residential</option><option value="commercial">Commercial</option><option value="other">Other</option></select></label>
            <label><span>Area (sq. ft.)</span><input name="areaSqft" type="number" defaultValue={property?.area_sqft || ''} min="0.01" step="0.01" required /></label>
            <label><span>Assessment value (₹)</span><input name="assessmentValue" type="number" defaultValue={property?.assessment_value || ''} min="0" step="0.01" required /></label>
            <label><span>Tax rate (%)</span><input name="taxRate" type="number" defaultValue={property?.tax_rate || ''} min="0" max="100" step="0.0001" required /></label>
            <label className="form-span-two"><span>Description <small>Optional</small></span><textarea name="description" defaultValue={property?.property_description || ''} maxLength={500} rows={2} /></label>
          </div>
          {error && <div className="form-message form-message-error" role="alert">{error}</div>}
          <div className="dialog-actions"><button className="button button-outline" type="button" onClick={onCancel}>Cancel</button><button className="button button-lime" type="submit" disabled={busy || !profiles.length}>{busy ? 'Saving…' : property ? 'Save changes' : 'Create record'}</button></div>
        </form>
      </section>
    </div>
  );
}

export default function PropertiesPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin' || profile?.role === 'tax_officer';
  const [records, setRecords] = useState<PropertyRecord[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<PropertyRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState('');
  const [profileError, setProfileError] = useState('');

  const refresh = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError('');
    try {
      const propertyRecords = isAdmin ? await loadAllManagedProperties() : await loadProperties(profile.id, true);
      setRecords(propertyRecords);
      if (isAdmin) {
        try {
          setProfiles(await loadProfiles());
          setProfileError('');
        } catch (reason) {
          setProfileError(reason instanceof Error ? reason.message : 'Unable to load resident records.');
        }
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load property records.');
    } finally {
      setLoading(false);
    }
  }, [profile, isAdmin]);

  useEffect(() => { void refresh(); }, [refresh]);

  const filtered = records.filter((property) => {
    const query = search.trim().toLowerCase();
    return !query || property.property_id.toLowerCase().includes(query) ||
      property.property_address.toLowerCase().includes(query) ||
      property.profiles?.full_name.toLowerCase().includes(query);
  });

  async function save(values: PropertyFormValues) {
    if (!profile) throw new Error('You must sign in to save property records.');
    if (editing) {
      await updateProperty({ id: editing.id, ...values });
      setNotice('Property record updated.');
    } else {
      await createProperty({ ...values });
      setNotice('Property record created.');
    }
    setCreating(false);
    setEditing(null);
    await refresh();
  }

  const title = isAdmin ? 'Property register.' : 'Your property records.';
  const description = isAdmin
    ? 'Create or update records within the wards your role is authorized to manage.'
    : 'Properties and assessments linked to your verified resident account.';

  return (
    <div className="portal-page">
      <PageIntro kicker={isAdmin ? 'MUNICIPAL OFFICE / REGISTER' : 'CITIZEN / PROPERTY REGISTER'} title={title} description={description} action={isAdmin ? <button className="button button-lime" type="button" onClick={() => { setNotice(''); setCreating(true); }}><Plus size={16} /> Add property</button> : undefined} />
      {notice && <div className="form-message form-message-success" role="status">{notice}</div>}
      {profileError && <div className="form-message form-message-error" role="alert">{profileError}</div>}
      <section className="portal-section">
        <div className="register-toolbar">
          <label className="portal-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ID, address, or resident" aria-label="Search property records" /></label>
          <span className="records-count">{loading ? '—' : filtered.length.toLocaleString('en-IN')} RECORDS</span>
        </div>
        {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={() => void refresh()} /> : filtered.length === 0 ? <EmptyState title={search ? 'No records match that search.' : 'No property records are available.'} body={search ? 'Try another property ID, address, or resident name.' : 'Records will appear here when an authorized municipal administrator assigns them.'} /> : (
          <div className="records-table-wrap"><table className="records-table">
            <thead><tr><th>PROPERTY ID</th>{isAdmin && <th>RESIDENT</th>}<th>ADDRESS</th><th>WARD</th><th>ANNUAL BASE</th><th>ASSESSMENTS</th><th /></tr></thead>
            <tbody>{filtered.map((property) => {
              const annualBase = Number(property.assessment_value) * Number(property.tax_rate) / 100;
              return <tr key={property.id}>
                <td><strong>{property.property_id}</strong><small>{property.property_type} · {Number(property.area_sqft).toLocaleString('en-IN')} sq. ft.</small></td>
                {isAdmin && <td>{property.profiles?.full_name || 'Resident record'}</td>}
                <td>{property.property_address}</td><td>{property.ward_number}</td><td>{formatRupees(annualBase)}<small>Illustrative base</small></td>
                <td>{property.tax_records?.length ? `${property.tax_records.length.toLocaleString('en-IN')} record${property.tax_records.length === 1 ? '' : 's'}` : 'None yet'}</td>
                <td className="table-actions"><Link className="table-arrow" to={`/properties/${property.id}`} aria-label={`View ${property.property_id}`}><ArrowUpRight size={16} /></Link>{isAdmin && <button className="table-edit" type="button" onClick={() => { setNotice(''); setEditing(property); }}>Edit</button>}</td>
              </tr>;
            })}</tbody>
          </table></div>
        )}
      </section>
      {isAdmin && <p className="portal-disclaimer">Property changes run through audited database functions. Deletion is intentionally unavailable in the current schema.</p>}
      {(creating || editing) && <PropertyForm property={editing} profiles={profiles} onCancel={() => { setCreating(false); setEditing(null); }} onSave={save} />}
    </div>
  );
}
