import { useEffect, useState } from 'react';
import { checkBackendStatus, type BackendStatus as Status } from '../lib/data';

export default function BackendStatus() {
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    let active = true;
    void checkBackendStatus().then((result) => {
      if (active) setStatus(result);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!status) {
    return <span className="service-state"><i className="service-dot is-pending" /> Checking service</span>;
  }

  const stateLabel = {
    'not-configured': 'Backend not configured',
    'migrations-required': 'Database setup required',
    ready: 'Supabase connected',
    unreachable: 'Service unavailable',
  }[status.state];

  return (
    <span className={`service-state service-state-${status.state}`} title={status.message}>
      <i className="service-dot" />
      {stateLabel}
    </span>
  );
}
