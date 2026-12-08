import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, MessageCircleMore, Send } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, ErrorState, LoadingState, PageIntro, StatusPill } from '../components/PortalPrimitives';
import { createComplaint, loadAllManagedProperties, loadComplaints, loadProperties, updateComplaint } from '../lib/data';
import type { ComplaintRecord, PropertyRecord } from '../lib/supabase';

type ReplyDraft = { status: ComplaintRecord['status']; response: string };

export default function ComplaintsPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin' || profile?.role === 'tax_officer';
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [drafts, setDrafts] = useState<Record<string, ReplyDraft>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError('');
    try {
      const propertyRecords = isAdmin ? await loadAllManagedProperties() : await loadProperties(profile.id);
      const requests = await loadComplaints();
      setProperties(propertyRecords);
      setComplaints(requests);
      setDrafts(Object.fromEntries(requests.map((request) => [request.id, {
        status: request.status,
        response: request.admin_response || '',
      }])));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load support requests.');
    } finally {
      setLoading(false);
    }
  }, [profile, isAdmin]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await createComplaint({
        userId: profile.id,
        propertyId: String(form.get('propertyId') || ''),
        subject: String(form.get('subject') || '').trim(),
        description: String(form.get('description') || '').trim(),
        category: String(form.get('category') || 'other') as ComplaintRecord['category'],
      });
      formElement.reset();
      setNotice('Your support request has been submitted to the database.');
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The request could not be submitted.');
    } finally {
      setSaving(false);
    }
  }

  async function saveReply(complaint: ComplaintRecord) {
    const draft = drafts[complaint.id];
    if (!draft) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await updateComplaint({ complaintId: complaint.id, status: draft.status, response: draft.response });
      setNotice(`Response saved for ${complaint.complaint_reference}.`);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The response could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  const propertyRef = (id: string | null) => properties.find((property) => property.id === id)?.property_id || 'Property reference unavailable';

  return (
    <div className="portal-page">
      <PageIntro kicker={isAdmin ? 'MUNICIPAL OFFICE / SUPPORT' : 'CITIZEN / SUPPORT'} title={isAdmin ? 'The civic inbox.' : 'We’re here to help.'} description={isAdmin ? 'Review and respond to resident requests within your authorized scope.' : 'Submit a property-related request and follow its status from your account.'} />
      {notice && <div className="form-message form-message-success" role="status">{notice}</div>}
      {error && !loading && <ErrorState message={error} onRetry={() => void refresh()} />}
      {loading ? <LoadingState label="Loading support records" /> : (
        <div className={`complaints-layout${isAdmin ? ' complaints-admin' : ''}`}>
          {!isAdmin && (
            <section className="request-form-panel">
              <span className="section-index">A NEW REQUEST</span>
              <h2>Tell us what happened.</h2>
              <p>Your request is linked to a property you own and receives a database reference.</p>
              {properties.length === 0 ? <EmptyState title="A linked property is required." body="A municipal administrator must assign a property to your account before you can create a property request." /> : (
                <form className="data-form" onSubmit={(event) => void submitRequest(event)}>
                  <label><span>Property</span><select name="propertyId" required><option value="">Choose your property</option>{properties.map((property) => <option value={property.id} key={property.id}>{property.property_id} · {property.property_address}</option>)}</select></label>
                  <div className="form-grid">
                    <label><span>Request type</span><select name="category"><option value="assessment">Assessment</option><option value="payment">Payment record</option><option value="property">Property details</option><option value="other">Other</option></select></label>
                    <label><span>Subject</span><input name="subject" minLength={3} maxLength={160} placeholder="A short summary" required /></label>
                  </div>
                  <label><span>Details</span><textarea name="description" rows={5} minLength={10} maxLength={5000} placeholder="Please describe the issue. Avoid adding sensitive payment details." required /></label>
                  {error && <div className="form-message form-message-error" role="alert">{error}</div>}
                  <button className="button button-lime" type="submit" disabled={saving}><Send size={15} />{saving ? 'Submitting…' : 'Submit request'}</button>
                </form>
              )}
            </section>
          )}
          <section className="requests-panel">
            <div className="portal-section-heading"><div><span className="micro-label">{isAdmin ? 'AUTHORIZED REQUESTS' : 'YOUR REQUESTS'}</span><h2>{isAdmin ? 'Service inbox' : 'Request history'}</h2><p>Current status is updated by authorized municipal staff.</p></div><span className="records-count">{complaints.length.toLocaleString('en-IN')} TOTAL</span></div>
            {complaints.length === 0 ? <EmptyState title="No support requests yet." body="When a request is submitted or assigned to your scope, it will appear here with its reference and current status." /> : (
              <div className="request-list">
                {complaints.map((request) => {
                  const draft = drafts[request.id] || { status: request.status, response: request.admin_response || '' };
                  return (
                    <article className="request-item" key={request.id}>
                      <div className="request-item-head"><span className="request-mark"><MessageCircleMore size={17} /></span><span className="request-ref">{request.complaint_reference}</span><StatusPill status={request.status} /></div>
                      <h3>{request.subject}</h3>
                      <div className="request-meta"><span>{propertyRef(request.property_id)}</span><span>{request.category}</span><span>{new Date(request.created_at).toLocaleDateString('en-IN')}</span></div>
                      <p className="request-description">{request.description}</p>
                      {request.admin_response && <div className="request-response"><span className="micro-label">MUNICIPAL RESPONSE</span><p>{request.admin_response}</p></div>}
                      {isAdmin && (
                        <div className="request-reply">
                          <label><span>Update status</span><select value={draft.status} onChange={(event) => setDrafts((value) => ({ ...value, [request.id]: { ...draft, status: event.target.value as ComplaintRecord['status'] } }))}><option value="submitted">Submitted</option><option value="under_review">Under review</option><option value="resolved">Resolved</option><option value="rejected">Rejected</option></select></label>
                          <label><span>Response to resident</span><textarea rows={2} maxLength={5000} value={draft.response} onChange={(event) => setDrafts((value) => ({ ...value, [request.id]: { ...draft, response: event.target.value } }))} placeholder="Optional update" /></label>
                          <button className="button button-outline button-small" type="button" onClick={() => void saveReply(request)} disabled={saving}>Save update <ArrowUpRight size={14} /></button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
      <p className="portal-disclaimer">Do not include bank details, card numbers, passwords, or other sensitive information in a support request.</p>
    </div>
  );
}
