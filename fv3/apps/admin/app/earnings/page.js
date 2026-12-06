import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { getPlatformBalances } from '@forgevault/core/platform';
import { getRules } from '@forgevault/core/settings';
import { fmt } from '@forgevault/core/money';
import { dateShort } from '@forgevault/core/format';
import Form from '@forgevault/core/ui/Form';
import { PageHeader, Stat } from '@forgevault/core/ui/kit';
import { recordWithdrawal } from '@/app/actions/admin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'My earnings' };

export default async function Earnings() {
  await requireUser();
  const [b, rules, history, owed] = await Promise.all([
    getPlatformBalances(db),
    getRules(),
    db.platformWithdrawal.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    db.ledgerEntry.aggregate({ _sum: { amountCents: true } }),
  ]);
  const sellersOwed = owed._sum.amountCents || 0;

  return (
    <div className="max-w-5xl space-y-7">
      <PageHeader title="My earnings" subtitle="Your share of the marketplace: the commission on every paid, not-refunded sale. Withdrawing is optional and you choose when and how much." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Commission earned" value={fmt(b.earnedCents)} tone="brand" icon="coins" hint="All time, after refunds" />
        <Stat label="Available to withdraw" value={fmt(b.availableCents)} tone="green" icon="wallet" hint={`Past the ${rules.holdDays}-day refund window`} />
        <Stat label="Still in refund window" value={fmt(b.onHoldCents)} tone="accent" icon="clock" />
        <Stat label="Already withdrawn" value={fmt(b.withdrawnCents)} icon="download" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <div className="card h-fit space-y-4">
          <h2 className="h2">Record a withdrawal</h2>
          <p className="text-sm text-mist-600">The money sits in your payment gateway or bank. After you move your share out, record it here so the books stay correct. Any amount, any time.</p>
          <p className="rounded-xl bg-ember-50 px-3.5 py-2.5 text-xs leading-relaxed text-ember-700">
            Keep enough in the gateway to cover sellers: they are owed <strong>{fmt(sellersOwed)}</strong> (held, available and requested payouts) plus possible refunds.
          </p>
          <Form action={recordWithdrawal} submitLabel="Record withdrawal" submitClass="btn-primary w-full">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Amount (USD)</label><input name="amount" inputMode="decimal" defaultValue={b.availableCents > 0 ? (b.availableCents / 100).toFixed(2) : ''} required className="input" /></div>
              <div><label className="label">How you took it</label><select name="method" className="input">{['Bank transfer', 'Payoneer', 'Wise', 'PayPal', 'Cash', 'Other'].map((m) => <option key={m}>{m}</option>)}</select></div>
            </div>
            <div><label className="label">Reference (optional)</label><input name="reference" className="input" /></div>
            <div><label className="label">Note (optional)</label><input name="note" className="input" /></div>
            <label className="flex items-start gap-2.5 text-sm text-mist-700">
              <input type="checkbox" name="allowHeld" className="mt-1 h-4 w-4 rounded border-mist-300" />
              <span>Also allow taking commission that is still inside the refund window (a later refund could leave you short).</span>
            </label>
          </Form>
        </div>

        <div className="card overflow-x-auto !p-0">
          <h2 className="h2 p-5 pb-3">Withdrawal history</h2>
          <table className="w-full">
            <thead><tr><th className="th">Date</th><th className="th">Amount</th><th className="th">Method</th><th className="th">Reference / note</th></tr></thead>
            <tbody className="divide-y divide-mist-100">
              {history.length === 0 && <tr><td className="td text-mist-500" colSpan={4}>Nothing recorded yet.</td></tr>}
              {history.map((w) => (
                <tr key={w.id}><td className="td">{dateShort(w.createdAt)}</td><td className="td font-bold">{fmt(w.amountCents)}</td><td className="td">{w.method}</td><td className="td text-xs text-mist-600">{[w.reference, w.note].filter(Boolean).join(' · ') || '—'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
