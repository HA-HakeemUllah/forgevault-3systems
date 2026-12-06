import { requireApprovedSeller } from '@/lib/auth';
import { CONFIG } from '@forgevault/core/config';
import Form from '@forgevault/core/ui/Form';
import Icon from '@forgevault/core/ui/Icon';
import { PageHeader } from '@forgevault/core/ui/kit';
import { saveStoreProfile } from '@/app/actions/seller';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Store profile' };

export default async function StoreProfile() {
  const { seller } = await requireApprovedSeller();
  const storeUrl = `${CONFIG.shopUrl}/creator/${seller.slug || seller.id}`;
  return (
    <div className="max-w-2xl space-y-2">
      <PageHeader
        title="Store profile"
        subtitle="This is what buyers see on your public store page."
        actions={<a href={storeUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost"><Icon name="eye" className="h-4 w-4" /> Open public store</a>}
      />
      <div className="card">
        <Form action={saveStoreProfile} submitLabel="Save profile" submitClass="btn-primary">
          <div><label className="label">Tagline (one line)</label><input name="tagline" defaultValue={seller.tagline || ''} maxLength={120} placeholder="e.g. Fast, accessible WordPress themes" className="input" /></div>
          <div><label className="label">About you and your work</label><textarea name="about" defaultValue={seller.about || ''} rows={6} maxLength={3000} placeholder="Tell buyers who you are, what you build and why they can trust your products." className="input" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Portfolio link</label><input name="portfolioUrl" type="url" defaultValue={seller.portfolioUrl} required className="input" /></div>
            <div><label className="label">What you sell</label><input name="specialty" defaultValue={seller.specialty} required className="input" /></div>
          </div>
        </Form>
      </div>
    </div>
  );
}
