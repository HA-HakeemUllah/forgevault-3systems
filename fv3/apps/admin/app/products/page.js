import Link from 'next/link';
import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { fmt } from '@forgevault/core/money';
import { dateShort } from '@forgevault/core/format';
import { StatusBadge } from '@forgevault/core/ui/kit';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Products' };

const STATUSES = ['UNDER_REVIEW', 'PUBLISHED', 'SUSPENDED', 'REJECTED', 'DRAFT'];

export default async function AdminProducts({ searchParams }) {
  await requireUser();
  const status = STATUSES.includes(searchParams?.status) ? searchParams.status : null;
  const products = await db.product.findMany({
    where: status ? { status } : {},
    orderBy: status === 'UNDER_REVIEW' ? { updatedAt: 'asc' } : { updatedAt: 'desc' },
    take: 200,
    include: { seller: { select: { studioName: true } }, category: true },
  });

  return (
    <div className="space-y-4">
      <h1 className="h1">Products</h1>
      <div className="flex flex-wrap gap-2">
        <Link href="/products" className={status ? 'btn-ghost btn-sm' : 'btn-primary btn-sm'}>All</Link>
        {STATUSES.map((st) => <Link key={st} href={`/products?status=${st}`} className={status === st ? 'btn-primary btn-sm' : 'btn-ghost btn-sm'}>{st.replace('_', ' ')}</Link>)}
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead><tr><th className="th">Title</th><th className="th">Seller</th><th className="th">Category</th><th className="th">Price</th><th className="th">Sales</th><th className="th">Status</th><th className="th">Updated</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {products.length === 0 && <tr><td className="td text-slate-400" colSpan={8}>Nothing here.</td></tr>}
            {products.map((p) => (
              <tr key={p.id}>
                <td className="td font-semibold">{p.title}</td><td className="td">{p.seller.studioName}</td><td className="td">{p.category.name}</td>
                <td className="td">{fmt(p.priceCents)}</td><td className="td">{p.salesCount}</td><td className="td"><StatusBadge status={p.status} /></td>
                <td className="td">{dateShort(p.updatedAt)}</td>
                <td className="td text-right"><Link href={`/products/${p.id}`} className={`btn-sm ${p.status === 'UNDER_REVIEW' ? 'btn-accent' : 'btn-ghost'}`}>{p.status === 'UNDER_REVIEW' ? 'Review' : 'Open'}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
