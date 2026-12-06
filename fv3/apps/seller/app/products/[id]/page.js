import { notFound } from 'next/navigation';
import Link from 'next/link';
import { db } from '@forgevault/core/db';
import { requireApprovedSeller } from '@/lib/auth';
import { bytes } from '@forgevault/core/format';
import { commissionForSeller } from '@forgevault/core/settings';
import { CONFIG } from '@forgevault/core/config';
import ProductForm from '@/components/ProductForm';
import Form from '@forgevault/core/ui/Form';
import { StatusBadge } from '@forgevault/core/ui/kit';
import Cover from '@forgevault/core/ui/Cover';
import Icon from '@forgevault/core/ui/Icon';
import { saveProduct, submitForReview, unpublishProduct, deleteProduct } from '@/app/actions/seller';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Manage product' };

const UPLOAD_ERRORS = {
  nofile: 'Please choose a file.',
  type: 'Only valid .zip files are accepted.',
  size: `File is too large (max ${CONFIG.maxUploadBytes / 1024 / 1024} MB).`,
};

export default async function ManageProduct({ params, searchParams }) {
  const { seller } = await requireApprovedSeller();
  const product = await db.product.findUnique({ where: { id: params.id } });
  if (!product || product.sellerId !== seller.id) notFound();
  const categories = await db.category.findMany({ orderBy: { name: 'asc' } });
  const rate = await commissionForSeller(seller);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <Cover seed={product.title} className="h-16 w-24 shrink-0" rounded="rounded-xl" />
          <div className="space-y-1.5"><h1 className="h1">{product.title}</h1><StatusBadge status={product.status} /></div>
        </div>
        {['REJECTED', 'SUSPENDED'].includes(product.status) && product.reviewNote && <p className="alert-error"><strong>{product.status === 'SUSPENDED' ? 'Suspended by admin:' : 'Reviewer feedback:'}</strong> {product.reviewNote}</p>}
        {product.status === 'PUBLISHED' && <p className="text-xs text-slate-500">Editing a live product sends it back to review before it is visible again.</p>}
        <div className="card"><ProductForm product={product} categories={categories} rate={rate} action={saveProduct.bind(null, product.id)} /></div>
      </div>

      <aside className="space-y-4">
        <div className="card space-y-3">
          <h2 className="font-bold">Product file</h2>
          {searchParams?.uploaded && <p className="alert-ok">File uploaded.</p>}
          {searchParams?.err && <p className="alert-error">{UPLOAD_ERRORS[searchParams.err] || 'Upload failed.'}</p>}
          <p className="text-sm text-slate-600">{product.fileName ? <>{product.fileName} · {bytes(product.fileSize)}</> : 'No file uploaded yet.'}</p>
          <form action="/api/upload" method="post" encType="multipart/form-data" className="space-y-3">
            <input type="hidden" name="productId" value={product.id} />
            <input type="file" name="file" accept=".zip,application/zip" required className="block w-full text-sm" />
            <button className="btn-ghost w-full"><Icon name="upload" className="h-4 w-4" /> Upload ZIP</button>
          </form>
        </div>

        <div className="card space-y-3">
          <h2 className="font-bold">Publishing</h2>
          {['DRAFT', 'REJECTED'].includes(product.status) && (
            <Form action={submitForReview.bind(null, product.id)} submitLabel="Submit for review" submitClass="btn-accent w-full" />
          )}
          {product.status === 'UNDER_REVIEW' && <p className="text-sm text-slate-500">Our team is reviewing this product.</p>}
          {product.status === 'SUSPENDED' && <p className="text-sm text-slate-500">Only the admin can re-activate a suspended product. Fix the issue, then reply to the email you received.</p>}
          {product.status === 'PUBLISHED' && (
            <>
              <a href={`${CONFIG.shopUrl}/product/${product.slug}`} className="btn-ghost w-full">View in shop ↗</a>
              <Form action={unpublishProduct.bind(null, product.id)} submitLabel="Hide from marketplace" submitClass="btn-ghost w-full" />
            </>
          )}
          {product.salesCount === 0 && (
            <Form action={deleteProduct.bind(null, product.id)} submitLabel="Delete product" submitClass="btn-danger w-full" />
          )}
        </div>
      </aside>
    </div>
  );
}
