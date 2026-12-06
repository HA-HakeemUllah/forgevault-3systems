import Link from 'next/link';
import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { getDefaultCommission } from '@forgevault/core/settings';
import { dateShort } from '@forgevault/core/format';
import { StatusBadge } from '@forgevault/core/ui/kit';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sellers' };

const ORDER = { PENDING: 0, CHANGES_REQUESTED: 1, APPROVED: 2, SUSPENDED: 3, REJECTED: 4 };

export default async function AdminSellers() {
  await requireUser();
  const [sellers, defaultRate] = await Promise.all([
    db.sellerProfile.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, email: true, lastLoginAt: true } }, _count: { select: { products: true } } },
    }),
    getDefaultCommission(),
  ]);
  sellers.sort((a, b) => ORDER[a.status] - ORDER[b.status]);

  return (
    <div className="space-y-4">
      <h1 className="h1">Sellers</h1>
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead><tr><th className="th">Studio</th><th className="th">Owner</th><th className="th">Sells</th><th className="th">Status</th><th className="th">Products</th><th className="th">Commission</th><th className="th">Applied</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {sellers.length === 0 && <tr><td className="td text-slate-400" colSpan={8}>No sellers yet.</td></tr>}
            {sellers.map((s) => (
              <tr key={s.id}>
                <td className="td font-semibold">{s.studioName}</td>
                <td className="td">{s.user.name}<br /><span className="text-xs text-slate-400">{s.user.email}</span></td>
                <td className="td">{s.specialty}</td>
                <td className="td"><StatusBadge status={s.status} /></td>
                <td className="td">{s._count.products}</td>
                <td className="td">{Math.round((s.commissionRate ?? defaultRate) * 1000) / 10}%{s.commissionRate === null && <span className="text-xs text-slate-400"> (default)</span>}</td>
                <td className="td">{dateShort(s.createdAt)}</td>
                <td className="td text-right"><Link href={`/sellers/${s.id}`} className="btn-ghost btn-sm">Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
