import Link from 'next/link';
import Icon from './Icon';

export function Stars({ value = 0, count }) {
  const full = Math.round(value);
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-mist-500">
      <span className="flex text-ember-500">
        {[1, 2, 3, 4, 5].map((n) => (
          <svg key={n} viewBox="0 0 24 24" className={`h-3.5 w-3.5 ${n <= full ? 'fill-current' : 'fill-mist-200'}`} aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" /></svg>
        ))}
      </span>
      {count !== undefined && <span className="font-semibold">{count > 0 ? `${Number(value).toFixed(1)} (${count})` : 'New'}</span>}
    </span>
  );
}

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  amber: 'bg-ember-50 text-ember-700 ring-1 ring-ember-200',
  red: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  slate: 'bg-mist-100 text-mist-600 ring-1 ring-mist-200',
  indigo: 'bg-brand-50 text-brand-700 ring-1 ring-brand-200',
};
const STATUS_TONE = {
  PUBLISHED: 'green', APPROVED: 'green', PAID: 'green', ACTIVE: 'green', SENT: 'green',
  UNDER_REVIEW: 'amber', PENDING: 'amber', REQUESTED: 'amber', CHANGES_REQUESTED: 'amber',
  REJECTED: 'red', FAILED: 'red', SUSPENDED: 'red', REFUNDED: 'red',
  DRAFT: 'slate',
};
export function StatusBadge({ status, label }) {
  const tone = STATUS_TONE[status] || 'slate';
  const dot = { green: 'bg-emerald-500', amber: 'bg-ember-500', red: 'bg-rose-500', slate: 'bg-mist-400', indigo: 'bg-brand-500' }[tone];
  return (
    <span className={`badge ${TONES[tone]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label || status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, ' ')}
    </span>
  );
}

const STAT_TONE = {
  slate: 'bg-mist-100 text-mist-600',
  brand: 'bg-brand-100 text-brand-700',
  accent: 'bg-ember-100 text-ember-700',
  green: 'bg-emerald-100 text-emerald-700',
};
export function Stat({ label, value, tone = 'slate', icon, hint }) {
  return (
    <div className="card flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-mist-600">{label}</p>
        <p className="mt-1.5 truncate font-display text-[1.7rem] font-bold leading-none tracking-tight text-ink">{value}</p>
        {hint && <p className="mt-2 text-xs text-mist-500">{hint}</p>}
      </div>
      {icon && <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${STAT_TONE[tone] || STAT_TONE.slate}`}><Icon name={icon} className="h-5 w-5" /></span>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="h1">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-mist-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon = 'box', title, children }) {
  return (
    <div className="card grid place-items-center gap-2 border-dashed py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Icon name={icon} className="h-6 w-6" /></span>
      <p className="font-display text-lg font-bold text-ink">{title}</p>
      {children && <div className="max-w-sm text-sm text-mist-600">{children}</div>}
    </div>
  );
}

export function Pager({ page, pages, basePath, params }) {
  if (pages <= 1) return null;
  const href = (n) => {
    const sp = new URLSearchParams(params);
    sp.set('page', String(n));
    return `${basePath}?${sp.toString()}`;
  };
  return (
    <div className="flex items-center justify-center gap-3 pt-6">
      {page > 1 && <Link className="btn-ghost btn-sm" href={href(page - 1)}>Previous</Link>}
      <span className="text-sm font-semibold text-mist-600">Page {page} of {pages}</span>
      {page < pages && <Link className="btn-ghost btn-sm" href={href(page + 1)}>Next</Link>}
    </div>
  );
}
