import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import { fmt } from '@forgevault/core/money';
import { bytes, dateShort } from '@forgevault/core/format';
import { StatusBadge } from '@forgevault/core/ui/kit';
import ActionForm from '@/components/ActionForm';
import { reviewProduct } from '@/app/actions/admin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Product' };

export default async function ProductDetail({ params }) {
  await requireUser();
  const p = await db.product.findUnique({
    where: { id: params.id },
    include: { seller: { select: { id: true, studioName: true, status: true } }, category: true },
  });
  if (!p) notFound();
  const st = p.status;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/products" className="btn-ghost btn-sm">← Products</Link>
        <h1 className="h1">{p.title}</h1><StatusBadge status={st} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="card space-y-3 text-sm">
            <p className="text-slate-500">{p.category.name} · {fmt(p.priceCents)} · {p.salesCount} sales · updated {dateShort(p.updatedAt)}</p>
            <p className="font-semibold">{p.summary}</p>
            <p className="whitespace-pre-line text-slate-700">{p.description}</p>
            <p><strong>Tech specs:</strong> {p.techSpecs}</p>
            {p.demoUrl && <p><strong>Demo:</strong> <a href={p.demoUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-brand-600">{p.demoUrl} ↗</a></p>}
            {p.reviewNote && <p className="alert-error">Last note sent to seller: {p.reviewNote}</p>}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card space-y-3">
            <h2 className="font-bold">Seller</h2>
            <p className="text-sm"><Link href={`/sellers/${p.seller.id}`} className="font-semibold text-brand-600">{p.seller.studioName}</Link> <StatusBadge status={p.seller.status} /></p>
            <h2 className="pt-2 font-bold">Package file</h2>
            <p className="text-sm text-slate-600">{p.fileName ? `${p.fileName} · ${bytes(p.fileSize)}` : 'No file uploaded'}</p>
            {p.fileKey && <a href={`/api/review-file/${p.id}`} className="btn-ghost w-full">Download &amp; inspect file</a>}
            <p className="text-xs text-slate-400">Open the ZIP in a safe environment: check for malware, copied code, hidden backdoors and licence problems before approving.</p>
          </div>

          <div className="card space-y-3">
            <h2 className="font-bold">Decision</h2>
            <p className="text-xs text-slate-500">The seller is emailed automatically, including your reason.</p>
            {['UNDER_REVIEW', 'SUSPENDED'].includes(st) && (
              <ActionForm action={reviewProduct} fields={{ productId: p.id, decision: 'PUBLISHED' }} label={st === 'SUSPENDED' ? 'Reinstate (publish)' : 'Approve & publish'} />
            )}
            {st === 'UNDER_REVIEW' && <ActionForm action={reviewProduct} fields={{ productId: p.id, decision: 'REJECTED' }} label="Reject (needs changes)" tone="accent" reason="What should the seller fix?" />}
            {['PUBLISHED', 'UNDER_REVIEW'].includes(st) && <ActionForm action={reviewProduct} fields={{ productId: p.id, decision: 'SUSPENDED' }} label="Suspend" tone="danger" reason="Reason for suspension" />}
            {['DRAFT', 'REJECTED'].includes(st) && <p className="text-sm text-slate-500">Waiting for the seller to submit this product.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
