import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { fmt } from '@forgevault/core/money';
import { dateShort } from '@forgevault/core/format';
import ActionForm from '@/components/ActionForm';
import { StatusBadge } from '@forgevault/core/ui/kit';
import { setUserDisabled } from '@/app/actions/admin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Buyers' };

export default async function Buyers() {
  await requireUser();
  const [users, spent] = await Promise.all([
    db.user.findMany({
      where: { role: 'BUYER' }, orderBy: { createdAt: 'desc' }, take: 200,
      include: { _count: { select: { orders: { where: { status: 'PAID' } } } } },
    }),
    db.order.groupBy({ by: ['buyerId'], where: { status: 'PAID' }, _sum: { totalCents: true } }),
  ]);
  const spentBy = Object.fromEntries(spent.map((r) => [r.buyerId, r._sum.totalCents || 0]));

  return (
    <div className="space-y-4">
      <h1 className="h1">Buyers ({users.length})</h1>
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Joined</th><th className="th">Last login</th><th className="th">Orders</th><th className="th">Total spent</th><th className="th">Account</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {users.length === 0 && <tr><td className="td text-slate-400" colSpan={7}>No buyers yet.</td></tr>}
            {users.map((u) => (
              <tr key={u.id}>
                <td className="td font-semibold">{u.name}</td><td className="td">{u.email}</td><td className="td">{dateShort(u.createdAt)}</td><td className="td">{dateShort(u.lastLoginAt)}</td>
                <td className="td">{u._count.orders}</td><td className="td">{fmt(spentBy[u.id] || 0)}</td>
                <td className="td">
                  {u.disabled && <StatusBadge status="SUSPENDED" label="DISABLED" />}{' '}
                  <ActionForm action={setUserDisabled} fields={{ userId: u.id, disabled: u.disabled ? 'false' : 'true' }} label={u.disabled ? 'Enable' : 'Disable'} tone={u.disabled ? 'primary' : 'danger'} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
