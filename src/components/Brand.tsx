import { Link } from 'react-router-dom';

export default function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link className={`brand-lockup${compact ? ' brand-lockup-compact' : ''}`} to="/" aria-label="House Tax home">
      <span className="brand-symbol" aria-hidden="true">
        <svg viewBox="0 0 42 42" fill="none">
          <path d="M5 19.5 21 6l16 13.5v17H5v-17Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M14 36.5V23h14v13.5M21 23v13.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3 19.5 21 4l18 15.5" stroke="#B6FF00" strokeWidth="1.5" />
        </svg>
      </span>
      <span className="brand-name">HOUSE<span>TAX</span></span>
    </Link>
  );
}
