import Link from 'next/link';
import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { fmt } from '@forgevault/core/money';
import { getDefaultCommission } from '@forgevault/core/settings';
import { Stat, PageHeader } from '@forgevault/core/ui/kit';
import Icon from '@forgevault/core/ui/Icon';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dashboard' };

const count = (rows, key, val) => rows.find((r) => r[key] === val)?._count || 0;

export default async function Dashboard() {
  await requireUser();
  const day = new Date(Date.now() - 24 * 3600 * 1000);
  const month = new Date(Date.now() - 30 * 24 * 3600 * 1000);

  const [buyers, sellers, products, gross, gross30, fees, ledgerTotal, reqPayouts, paidPayouts, auth24, refunded, defaultRate] = await Promise.all([
    db.user.count({ where: { role: 'BUYER' } }),
    db.sellerProfile.groupBy({ by: ['status'], _count: true }),
    db.product.groupBy({ by: ['status'], _count: true }),
    db.order.aggregate({ where: { status: 'PAID' }, _sum: { totalCents: true }, _count: true }),
    db.order.aggregate({ where: { status: 'PAID', paidAt: { gte: month } }, _sum: { totalCents: true } }),
    db.orderItem.aggregate({ where: { status: 'ACTIVE', order: { status: 'PAID' } }, _sum: { feeCents: true } }),
    db.ledgerEntry.aggregate({ _sum: { amountCents: true } }),
    db.payout.aggregate({ where: { status: 'REQUESTED' }, _sum: { amountCents: true }, _count: true }),
    db.payout.aggregate({ where: { status: 'PAID' }, _sum: { amountCents: true } }),
    db.authEvent.groupBy({ by: ['app', 'type'], where: { createdAt: { gte: day } }, _count: true }),
    db.orderItem.count({ where: { status: 'REFUNDED' } }),
    getDefaultCommission(),
  ]);

  const owed = (ledgerTotal._sum.amountCents || 0) + (reqPayouts._sum.amountCents || 0);
  const totalSellers = sellers.reduce((a, r) => a + r._count, 0);
  const authCount = (app, type) => auth24.find((r) => r.app === app && r.type === type)?._count || 0;

  return (
    <div className="space-y-8">
      <PageHeader title="Marketplace overview" subtitle="Everything that needs your attention, and how the shop is doing." />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/sellers" className="card card-lift"><p className="font-display text-4xl font-extrabold text-ember-600">{count(sellers, 'status', 'PENDING')}</p><p className="text-sm text-slate-500">seller applications waiting</p></Link>
        <Link href="/products?status=UNDER_REVIEW" className="card card-lift"><p className="font-display text-4xl font-extrabold text-ember-600">{count(products, 'status', 'UNDER_REVIEW')}</p><p className="text-sm text-slate-500">products waiting for review</p></Link>
        <Link href="/payouts" className="card card-lift"><p className="font-display text-4xl font-extrabold text-ember-600">{reqPayouts._count}</p><p className="text-sm text-slate-500">payout requests ({fmt(reqPayouts._sum.amountCents)})</p></Link>
        <Link href="/orders" className="card card-lift"><p className="font-display text-4xl font-extrabold text-brand-600">{gross._count}</p><p className="text-sm text-slate-500">paid orders · {refunded} refunded items</p></Link>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Gross sales (all time)" value={fmt(gross._sum.totalCents)} icon="chart" />
        <Stat label="Gross sales (30 days)" value={fmt(gross30._sum.totalCents)} icon="chart" tone="brand" />
        <Link href="/earnings" className="block"><Stat label="Your commission earned" value={fmt(fees._sum.feeCents)} tone="green" icon="coins" hint="Open My earnings" /></Link>
        <Stat label="Default commission" value={`${Math.round(defaultRate * 1000) / 10}%`} icon="tag" />
        <Stat label="Owed to sellers" value={fmt(owed)} tone="accent" icon="wallet" hint="Held + available + requested" />
        <Stat label="Payouts completed" value={fmt(paidPayouts._sum.amountCents)} icon="download" />
        <Stat label="Registered buyers" value={buyers} icon="user" />
        <Stat label="Sellers (total)" value={totalSellers} icon="users" />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-bold">Sellers by status</h2>
          <ul className="space-y-1 text-sm">
            {['PENDING', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED', 'SUSPENDED'].map((st) => (
              <li key={st} className="flex justify-between"><span>{st.replace('_', ' ')}</span><strong>{count(sellers, 'status', st)}</strong></li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h2 className="mb-3 font-bold">Products by status</h2>
          <ul className="space-y-1 text-sm">
            {['DRAFT', 'UNDER_REVIEW', 'PUBLISHED', 'REJECTED', 'SUSPENDED'].map((st) => (
              <li key={st} className="flex justify-between"><span>{st.replace('_', ' ')}</span><strong>{count(products, 'status', st)}</strong></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="card overflow-x-auto p-0">
        <div className="flex items-center justify-between p-4"><h2 className="font-bold">Sign-ins in the last 24 hours</h2><Link href="/activity" className="text-sm font-semibold text-brand-600">Full log →</Link></div>
        <table className="w-full">
          <thead><tr><th className="th">Site</th><th className="th">Logins</th><th className="th">Logouts</th><th className="th">Failed attempts</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {[['SHOP', 'Shop (buyers)'], ['SELLER', 'Seller portal'], ['ADMIN', 'Admin']].map(([app, label]) => (
              <tr key={app}><td className="td font-semibold">{label}</td><td className="td">{authCount(app, 'LOGIN')}</td><td className="td">{authCount(app, 'LOGOUT')}</td><td className={`td ${authCount(app, 'LOGIN_FAILED') > 10 ? 'font-bold text-rose-600' : ''}`}>{authCount(app, 'LOGIN_FAILED')}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
