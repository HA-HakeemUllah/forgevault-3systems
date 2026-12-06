import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { fmt } from '@forgevault/core/money';
import { dateShort } from '@forgevault/core/format';
import Form from '@forgevault/core/ui/Form';
import { StatusBadge } from '@forgevault/core/ui/kit';
import { processPayout } from '@/app/actions/admin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Payouts' };

export default async function AdminPayouts() {
  await requireUser();
  const [open, done] = await Promise.all([
    db.payout.findMany({ where: { status: 'REQUESTED' }, orderBy: { requestedAt: 'asc' }, include: { seller: { include: { user: { select: { email: true } } } } } }),
    db.payout.findMany({ where: { status: { not: 'REQUESTED' } }, orderBy: { processedAt: 'desc' }, take: 30, include: { seller: { select: { studioName: true } } } }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="h1">Payout requests</h1>
      <p className="text-sm text-slate-500">Send the money yourself (Payoneer, bank, Wise…), then mark the request as paid with your transaction reference. Rejecting returns the amount to the seller’s wallet.</p>
      {open.length === 0 && <p className="card text-slate-500">No pending requests.</p>}
      {open.map((p) => (
        <div key={p.id} className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-lg font-bold">{fmt(p.amountCents)} → {p.seller.studioName}</p>
              <p className="text-xs text-slate-500">{p.seller.user.email} · requested {dateShort(p.requestedAt)}</p>
            </div>
            <div className="text-right text-sm"><p className="font-semibold">{p.method}</p><p className="font-mono text-xs text-slate-600">{p.accountDetail}</p></div>
          </div>
          <div className="flex flex-wrap items-start gap-3">
            <Form action={processPayout} submitLabel="Mark as paid" submitClass="btn-primary btn-sm" className="flex items-start gap-2">
              <input type="hidden" name="payoutId" value={p.id} /><input type="hidden" name="decision" value="PAID" />
              <input name="reference" placeholder="Transaction reference" className="input !w-56 !py-1.5" />
            </Form>
            <Form action={processPayout} submitLabel="Reject" submitClass="btn-danger btn-sm" className="flex items-start gap-2">
              <input type="hidden" name="payoutId" value={p.id} /><input type="hidden" name="decision" value="REJECTED" />
              <input name="note" placeholder="Reason" className="input !w-56 !py-1.5" />
            </Form>
          </div>
        </div>
      ))}

      <div className="card overflow-x-auto p-0">
        <h2 className="p-4 font-bold">Recently processed</h2>
        <table className="w-full">
          <thead><tr><th className="th">Date</th><th className="th">Seller</th><th className="th">Amount</th><th className="th">Status</th><th className="th">Reference / note</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {done.map((p) => (
              <tr key={p.id}><td className="td">{dateShort(p.processedAt)}</td><td className="td">{p.seller.studioName}</td><td className="td">{fmt(p.amountCents)}</td><td className="td"><StatusBadge status={p.status} /></td><td className="td text-xs">{p.reference || p.adminNote || '—'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
