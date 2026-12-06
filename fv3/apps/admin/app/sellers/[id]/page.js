import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { getBalances } from '@forgevault/core/ledger';
import { getDefaultCommission } from '@forgevault/core/settings';
import { fmt } from '@forgevault/core/money';
import { dateShort } from '@forgevault/core/format';
import Form from '@forgevault/core/ui/Form';
import { Stat, StatusBadge } from '@forgevault/core/ui/kit';
import ActionForm from '@/components/ActionForm';
import { decideSeller, setSellerCommission } from '@/app/actions/admin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Seller' };

export default async function SellerDetail({ params }) {
  await requireUser();
  const s = await db.sellerProfile.findUnique({
    where: { id: params.id },
    include: { user: true, products: { orderBy: { createdAt: 'desc' }, include: { category: true } } },
  });
  if (!s) notFound();

  const [bal, sales, defaultRate] = await Promise.all([
    getBalances(db, s.id),
    db.orderItem.aggregate({ where: { sellerId: s.id, status: 'ACTIVE', order: { status: 'PAID' } }, _sum: { priceCents: true, feeCents: true, sellerShareCents: true }, _count: true }),
    getDefaultCommission(),
  ]);
  const rate = s.commissionRate ?? defaultRate;
  const st = s.status;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/sellers" className="btn-ghost btn-sm">← Sellers</Link>
        <h1 className="h1">{s.studioName}</h1><StatusBadge status={st} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="card space-y-2 text-sm">
            <p><strong>{s.user.name}</strong> · {s.user.email} · {s.country}</p>
            <p>Sells: <strong>{s.specialty}</strong></p>
            <p>Portfolio: <a href={s.portfolioUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-brand-600">{s.portfolioUrl} ↗</a></p>
            <p className="whitespace-pre-line text-slate-700">{s.pitch}</p>
            <p className="text-xs text-slate-400">Applied {dateShort(s.createdAt)} · Last login {dateShort(s.user.lastLoginAt)}</p>
            {s.reviewNote && <p className="alert-error">Last note sent: {s.reviewNote}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Items sold" value={sales._count} />
            <Stat label="Gross sales" value={fmt(sales._sum.priceCents)} />
            <Stat label="Our commission" value={fmt(sales._sum.feeCents)} tone="brand" />
            <Stat label="Seller earned" value={fmt(sales._sum.sellerShareCents)} />
            <Stat label="Available to withdraw" value={fmt(bal.availableCents)} tone="accent" />
            <Stat label="Pending (on hold)" value={fmt(bal.pendingCents)} />
          </div>

          <div className="card overflow-x-auto p-0">
            <h2 className="p-4 font-bold">Products ({s.products.length})</h2>
            <table className="w-full">
              <thead><tr><th className="th">Title</th><th className="th">Category</th><th className="th">Price</th><th className="th">Sales</th><th className="th">Status</th><th className="th" /></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {s.products.length === 0 && <tr><td className="td text-slate-400" colSpan={6}>No products yet.</td></tr>}
                {s.products.map((p) => (
                  <tr key={p.id}><td className="td font-semibold">{p.title}</td><td className="td">{p.category.name}</td><td className="td">{fmt(p.priceCents)}</td><td className="td">{p.salesCount}</td><td className="td"><StatusBadge status={p.status} /></td><td className="td text-right"><Link href={`/products/${p.id}`} className="btn-ghost btn-sm">Open</Link></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card space-y-3">
            <h2 className="font-bold">Decision</h2>
            <p className="text-xs text-slate-500">Every decision is emailed to the seller automatically. Reasons are included in the email.</p>
            {['PENDING', 'CHANGES_REQUESTED', 'REJECTED'].includes(st) && (
              <ActionForm action={decideSeller} fields={{ sellerId: s.id, decision: 'APPROVED' }} label="Approve seller" />
            )}
            {st === 'SUSPENDED' && <ActionForm action={decideSeller} fields={{ sellerId: s.id, decision: 'APPROVED' }} label="Reinstate seller" />}
            {['PENDING', 'APPROVED'].includes(st) && (
              <ActionForm action={decideSeller} fields={{ sellerId: s.id, decision: 'CHANGES_REQUESTED' }} label="Ask for changes" tone="accent" reason="What must they change?" />
            )}
            {['PENDING', 'CHANGES_REQUESTED'].includes(st) && (
              <ActionForm action={decideSeller} fields={{ sellerId: s.id, decision: 'REJECTED' }} label="Reject" tone="danger" reason="Reason for rejection" />
            )}
            {['APPROVED', 'PENDING'].includes(st) && (
              <ActionForm action={decideSeller} fields={{ sellerId: s.id, decision: 'SUSPENDED' }} label="Suspend account" tone="danger" reason="Reason for suspension" />
            )}
          </div>

          <div className="card space-y-3">
            <h2 className="font-bold">Commission for this seller</h2>
            <p className="text-sm text-slate-600">Currently <strong>{Math.round(rate * 1000) / 10}%</strong> {s.commissionRate === null ? '(platform default)' : '(custom)'} — the seller keeps {Math.round((1 - rate) * 1000) / 10}% of each sale.</p>
            <Form action={setSellerCommission} submitLabel="Save" submitClass="btn-primary btn-sm" className="flex items-start gap-2">
              <input type="hidden" name="sellerId" value={s.id} />
              <input name="percent" inputMode="decimal" defaultValue={s.commissionRate === null ? '' : String(Math.round(s.commissionRate * 1000) / 10)} placeholder={`default ${Math.round(defaultRate * 1000) / 10}`} className="input !w-32 !py-1.5" />
              <span className="pt-1.5 text-sm text-slate-500">% — empty = default</span>
            </Form>
          </div>
        </aside>
      </div>
    </div>
  );
}
