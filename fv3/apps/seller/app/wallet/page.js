import { db } from '@forgevault/core/db';
import { requireApprovedSeller } from '@/lib/auth';
import { getBalances } from '@forgevault/core/ledger';
import { getRules, commissionForSeller } from '@forgevault/core/settings';
import { fmt } from '@forgevault/core/money';
import { dateShort } from '@forgevault/core/format';
import Form from '@forgevault/core/ui/Form';
import { PageHeader, Stat, StatusBadge } from '@forgevault/core/ui/kit';
import { requestPayoutAction } from '@/app/actions/seller';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Wallet & payouts' };

const LABEL = { SALE_CREDIT: 'Sale', REFUND_DEBIT: 'Refund', PAYOUT_DEBIT: 'Payout request', PAYOUT_REVERSAL: 'Payout returned' };
const METHODS = ['Payoneer', 'Bank Transfer', 'Wise', 'JazzCash/Easypaisa', 'PayPal'];

export default async function Wallet() {
  const { seller } = await requireApprovedSeller();
  const now = new Date();
  const [bal, rules, rate, entries, payouts] = await Promise.all([
    getBalances(db, seller.id),
    getRules(),
    commissionForSeller(seller),
    db.ledgerEntry.findMany({ where: { sellerId: seller.id }, orderBy: { createdAt: 'desc' }, take: 50 }),
    db.payout.findMany({ where: { sellerId: seller.id }, orderBy: { requestedAt: 'desc' }, take: 20 }),
  ]);
  const floor = Math.max(1, rules.payoutMinCents);
  const canRequest = bal.availableCents >= floor;

  return (
    <div className="space-y-7">
      <PageHeader title="Wallet & payouts" subtitle={`Withdraw your available balance whenever you like${rules.payoutMinCents > 0 ? `, from ${fmt(rules.payoutMinCents)} upwards` : ' — any amount, no minimum'}.`} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Available to withdraw" value={fmt(bal.availableCents)} tone="brand" icon="wallet" />
        <Stat label="On hold" value={fmt(bal.pendingCents)} tone="accent" icon="clock" hint={`Each sale is held ${rules.holdDays} day${rules.holdDays === 1 ? '' : 's'} for refunds, then moves to Available.`} />
        <Stat label="Paid out so far" value={fmt(bal.paidOutCents)} tone="green" icon="coins" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <div className="card h-fit space-y-4">
          <h2 className="h2">Request a payout</h2>
          {!canRequest && (
            <p className="alert-error">{bal.availableCents <= 0 ? 'You have no available balance yet.' : `The minimum payout is ${fmt(rules.payoutMinCents)}.`} Sales move here after the {rules.holdDays}-day hold.</p>
          )}
          <Form action={requestPayoutAction} submitLabel="Request payout" submitClass="btn-primary w-full">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Amount (USD)</label><input name="amount" inputMode="decimal" defaultValue={(bal.availableCents / 100).toFixed(2)} required className="input" /></div>
              <div><label className="label">Method</label><select name="method" className="input">{METHODS.map((m) => <option key={m}>{m}</option>)}</select></div>
            </div>
            <div><label className="label">Account details (email, IBAN or number)</label><input name="accountDetail" required className="input" /></div>
          </Form>
          <p className="text-xs text-mist-500">Platform commission on your sales: {Math.round(rate * 1000) / 10}%.</p>
        </div>

        <div className="card overflow-x-auto !p-0">
          <h2 className="h2 p-5 pb-3">Payout history</h2>
          <table className="w-full">
            <thead><tr><th className="th">Requested</th><th className="th">Amount</th><th className="th">Method</th><th className="th">Status</th><th className="th">Note</th></tr></thead>
            <tbody className="divide-y divide-mist-100">
              {payouts.length === 0 && <tr><td className="td text-mist-500" colSpan={5}>No payouts yet.</td></tr>}
              {payouts.map((p) => (
                <tr key={p.id}><td className="td">{dateShort(p.requestedAt)}</td><td className="td font-bold">{fmt(p.amountCents)}</td><td className="td">{p.method}</td><td className="td"><StatusBadge status={p.status} /></td><td className="td text-xs text-mist-600">{p.reference || p.adminNote || '—'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card overflow-x-auto !p-0">
        <h2 className="h2 p-5 pb-3">Every movement of your money</h2>
        <table className="w-full">
          <thead><tr><th className="th">Date</th><th className="th">Type</th><th className="th">Amount</th><th className="th">State</th><th className="th">Becomes available</th></tr></thead>
          <tbody className="divide-y divide-mist-100">
            {entries.length === 0 && <tr><td className="td text-mist-500" colSpan={5}>Nothing here yet.</td></tr>}
            {entries.map((e) => (
              <tr key={e.id}>
                <td className="td">{dateShort(e.createdAt)}</td><td className="td">{LABEL[e.type]}</td>
                <td className={`td font-bold ${e.amountCents < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>{fmt(e.amountCents)}</td>
                <td className="td"><StatusBadge status={e.availableAt > now ? 'PENDING' : 'APPROVED'} label={e.availableAt > now ? 'On hold' : 'Available'} /></td>
                <td className="td text-xs text-mist-600">{e.availableAt > now ? dateShort(e.availableAt) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
