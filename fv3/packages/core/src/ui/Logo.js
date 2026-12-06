// ForgeVault mark: an indigo vault tile with an ember-gold gem.
export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="fv-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6B5FF2" /><stop offset="1" stopColor="#2E2A8F" /></linearGradient>
        <linearGradient id="fv-gem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFD166" /><stop offset="1" stopColor="#F79009" /></linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#fv-bg)" />
      <path d="M18 7.5 28.5 18 18 28.5 7.5 18Z" fill="#0F0D2E" opacity=".35" />
      <path d="M18 10.5 25.5 18 18 25.5 10.5 18Z" fill="url(#fv-gem)" />
      <path d="M18 10.5 25.5 18H10.5Z" fill="#fff" opacity=".28" />
    </svg>
  );
}

export default function Logo({ name = 'ForgeVault', tone = 'dark', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight ${tone === 'light' ? 'text-white' : 'text-ink'} ${className}`}>
      <LogoMark className="h-9 w-9 drop-shadow-[0_6px_10px_rgba(79,70,229,.35)]" />
      {name}
    </span>
  );
}
