import Link from 'next/link';
import Logo from './Logo';
import Icon from './Icon';

// Split sign-in / sign-up layout: a vault-ink brand panel + the form.
export default function AuthShell({ title, subtitle, children, footer, points = [], badge, wide = false }) {
  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-vault border border-mist-200 bg-white shadow-lift lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="panel-ink hidden flex-col justify-between rounded-none p-9 lg:flex">
        <div className="grid-lines pointer-events-none absolute inset-0" />
        <div className="relative"><Logo tone="light" /></div>
        <div className="relative space-y-6">
          {badge && <span className="badge bg-white/10 text-ember-300 ring-1 ring-white/15">{badge}</span>}
          <p className="font-display text-3xl font-bold leading-tight tracking-tight">{title}</p>
          <ul className="space-y-3 text-sm text-indigo-100">
            {points.map((p) => (
              <li key={p} className="flex gap-3"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ember-400 text-ink"><Icon name="check" className="h-3 w-3" strokeWidth={3} /></span>{p}</li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-indigo-300/80">Secure sign-in. Your password is never stored in plain text.</p>
      </aside>
      <div className={`p-7 sm:p-10 ${wide ? '' : ''}`}>
        <div className="mb-6 lg:hidden"><Logo /></div>
        <h1 className="h1">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-mist-600">{subtitle}</p>}
        <div className="mt-7 space-y-5">{children}</div>
        {footer && <div className="mt-6 text-sm text-mist-600">{footer}</div>}
      </div>
    </div>
  );
}
