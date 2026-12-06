import { db } from '@forgevault/core/db';
import { requireUser } from '@/lib/auth';
import Form from '@forgevault/core/ui/Form';
import ActionForm from '@/components/ActionForm';
import { StatusBadge } from '@forgevault/core/ui/kit';
import { createCategory, renameCategory, toggleCategory, deleteCategory } from '@/app/actions/admin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Categories' };

export default async function Categories() {
  await requireUser();
  const cats = await db.category.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { products: true } } } });
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="h1">Categories</h1>
      <p className="text-sm text-slate-500">Deactivating a category hides all its products from the shop (nothing is deleted). A category can be deleted only when it has no products.</p>
      <div className="card">
        <Form action={createCategory} submitLabel="Add category" className="flex items-start gap-2">
          <input name="name" placeholder="New category, e.g. Email Templates" required className="input" />
        </Form>
      </div>
      <div className="card divide-y divide-slate-100 p-0">
        {cats.map((c) => (
          <div key={c.id} className="flex flex-wrap items-start gap-3 p-3">
            <Form action={renameCategory} submitLabel="Rename" submitClass="btn-ghost btn-sm" className="flex flex-1 items-start gap-2">
              <input type="hidden" name="id" value={c.id} />
              <input name="name" defaultValue={c.name} className="input !py-1.5" />
            </Form>
            <span className="pt-1.5 text-xs text-slate-400">{c._count.products} products</span>
            <span className="pt-1"><StatusBadge status={c.isActive ? 'APPROVED' : 'SUSPENDED'} label={c.isActive ? 'Active' : 'Hidden'} /></span>
            <ActionForm action={toggleCategory} fields={{ id: c.id, active: c.isActive ? 'false' : 'true' }} label={c.isActive ? 'Deactivate' : 'Activate'} tone="ghost" />
            {c._count.products === 0 && <ActionForm action={deleteCategory} fields={{ id: c.id }} label="Delete" tone="danger" />}
          </div>
        ))}
      </div>
    </div>
  );
}
