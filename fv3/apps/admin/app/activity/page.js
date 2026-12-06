import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { StatusBadge } from '@forgevault/core/ui/kit';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Activity log' };

const when = (d) => new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const TONE = { LOGIN: 'APPROVED', LOGOUT: 'DRAFT', LOGIN_FAILED: 'REJECTED' };
const SITE = { SHOP: 'Shop', SELLER: 'Seller portal', ADMIN: 'Admin' };

export default async function Activity() {
  await requireUser();
  const [events, mails, week] = await Promise.all([
    db.authEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
    db.emailLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    db.authEvent.groupBy({ by: ['type'], where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 3600 * 1000) } }, _count: true }),
  ]);
  const w = (t) => week.find((r) => r.type === t)?._count || 0;

  return (
    <div className="space-y-8">
      <h1 className="h1">Activity log</h1>
      <p className="text-sm text-slate-500">Last 7 days: <strong>{w('LOGIN')}</strong> logins · <strong>{w('LOGOUT')}</strong> logouts · <strong className={w('LOGIN_FAILED') > 20 ? 'text-rose-600' : ''}>{w('LOGIN_FAILED')}</strong> failed attempts. Many failures from one IP can mean someone is guessing passwords.</p>

      <div className="card overflow-x-auto p-0">
        <h2 className="p-4 font-bold">Sign-ins and sign-outs (latest 100)</h2>
        <table className="w-full">
          <thead><tr><th className="th">Time</th><th className="th">Event</th><th className="th">Site</th><th className="th">Email</th><th className="th">IP</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {events.length === 0 && <tr><td className="td text-slate-400" colSpan={5}>No events yet.</td></tr>}
            {events.map((e) => (
              <tr key={e.id}><td className="td">{when(e.createdAt)}</td><td className="td"><StatusBadge status={TONE[e.type]} label={e.type.replace('_', ' ')} /></td><td className="td">{SITE[e.app] || e.app}</td><td className="td">{e.email || '—'}</td><td className="td font-mono text-xs">{e.ip || '—'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card overflow-x-auto p-0">
        <h2 className="p-4 font-bold">Emails sent by the system (latest 50)</h2>
        <table className="w-full">
          <thead><tr><th className="th">Time</th><th className="th">To</th><th className="th">Subject</th><th className="th">Type</th><th className="th">Result</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {mails.length === 0 && <tr><td className="td text-slate-400" colSpan={5}>No emails yet.</td></tr>}
            {mails.map((m) => (
              <tr key={m.id}><td className="td">{when(m.createdAt)}</td><td className="td">{m.to}</td><td className="td">{m.subject}</td><td className="td text-xs">{m.kind}</td>
                <td className="td"><StatusBadge status={m.status === 'SENT' ? 'APPROVED' : m.status === 'FAILED' ? 'REJECTED' : 'DRAFT'} label={m.status === 'LOGGED' ? 'LOGGED (no SMTP)' : m.status} />{m.error && <span className="ml-2 text-xs text-rose-600">{m.error}</span>}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
