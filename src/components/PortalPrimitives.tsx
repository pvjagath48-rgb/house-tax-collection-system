import { AlertCircle, LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';

export function PageIntro({
  kicker,
  title,
  description,
  action,
}: {
  kicker: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="portal-page-intro">
      <div>
        <span className="section-index">{kicker}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="page-intro-action">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading verified records' }: { label?: string }) {
  return <div className="portal-state portal-loading"><LoaderCircle size={20} className="spin" /><span>{label}…</span></div>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="portal-state portal-error" role="alert">
      <AlertCircle size={20} />
      <div><strong>Unable to load records</strong><p>{message}</p></div>
      {onRetry && <button className="button button-outline button-small" type="button" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return <div className="empty-records"><span>NO RECORDS</span><strong>{title}</strong><p>{body}</p></div>;
}

export function StatusPill({ status }: { status: string }) {
  const tone = status === 'paid' || status === 'successful' || status === 'resolved'
    ? 'success'
    : status === 'overdue' || status === 'rejected' || status === 'failed'
      ? 'danger'
      : status === 'partially_paid' || status === 'under_review'
        ? 'accent'
        : 'neutral';
  return <span className={`status-pill status-${tone}`}><i />{status.replaceAll('_', ' ')}</span>;
}
