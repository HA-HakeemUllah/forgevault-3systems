import Form from '@forgevault/core/ui/Form';
import { CONFIG } from '@forgevault/core/config';

export default function ProductForm({ product, categories, action, rate }) {
  return (
    <Form action={action} submitLabel={product ? 'Save changes' : 'Create draft'}>
      <div><label className="label">Title</label><input name="title" defaultValue={product?.title} required className="input" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Category</label>
          <select name="categoryId" defaultValue={product?.categoryId || ''} required className="input">
            <option value="" disabled>Choose…</option>
            {categories.filter((c) => c.isActive).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Price (USD)</label>
          <input name="price" defaultValue={product ? (product.priceCents / 100).toFixed(2) : ''} required inputMode="decimal" placeholder="49.00" className="input" />
          <p className="mt-1 text-xs text-slate-400">${CONFIG.minPriceCents / 100} – ${CONFIG.maxPriceCents / 100}. You keep {Math.round((1 - rate) * 100)}% of each sale.</p>
        </div>
      </div>
      <div><label className="label">Short summary (shown on cards)</label><input name="summary" defaultValue={product?.summary} required className="input" /></div>
      <div><label className="label">Full description</label><textarea name="description" defaultValue={product?.description} rows={8} required className="input" /></div>
      <div><label className="label">Tech specs / requirements</label><input name="techSpecs" defaultValue={product?.techSpecs} required placeholder="e.g. WordPress 6.6+, PHP 8.1+" className="input" /></div>
      <div><label className="label">Live preview URL (optional)</label><input name="demoUrl" type="url" defaultValue={product?.demoUrl || ''} className="input" /></div>
    </Form>
  );
}
