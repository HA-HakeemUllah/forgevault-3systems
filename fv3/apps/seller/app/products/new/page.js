import { db } from '@forgevault/core/db';
import { requireApprovedSeller } from '@/lib/auth';
import { commissionForSeller } from '@forgevault/core/settings';
import ProductForm from '@/components/ProductForm';
import { saveProduct } from '@/app/actions/seller';

export const metadata = { title: 'New product' };

export default async function NewProduct() {
  const { seller } = await requireApprovedSeller();
  const rate = await commissionForSeller(seller);
  const categories = await db.category.findMany({ orderBy: { name: 'asc' } });
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="h1">Launch a product</h1>
      <p className="text-sm text-mist-600">Create the listing first. On the next screen you upload the ZIP and submit it for review.</p>
      <div className="card"><ProductForm categories={categories} rate={rate} action={saveProduct.bind(null, 'new')} /></div>
    </div>
  );
}
