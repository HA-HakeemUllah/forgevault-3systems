import Link from 'next/link';
import Form from '@forgevault/core/ui/Form';
import AuthShell from '@forgevault/core/ui/AuthShell';
import { registerSeller } from '@/app/actions/auth';
import { CONFIG } from '@forgevault/core/config';

export const metadata = { title: 'Open your store' };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Open your store"
      subtitle="Tell us about your work. We review every application and email you the decision."
      badge="Creators"
      points={['Your own public store page', 'Every sale is tracked in your wallet', 'Withdraw earnings any time']}
      footer={<>Already applied? <Link href="/login" className="font-bold text-brand-700">Sign in</Link></>}
    >
      <Form action={registerSeller} submitLabel="Create account and apply" submitClass="btn-primary btn-lg w-full">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Your full name</label><input name="name" required autoComplete="name" className="input" /></div>
          <div><label className="label">Email</label><input name="email" type="email" required autoComplete="email" className="input" /></div>
        </div>
        <div><label className="label">Password (8+ characters)</label><input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" /></div>
        <hr className="border-mist-200" />
        <div><label className="label">Studio or brand name</label><input name="studioName" required className="input" /></div>
        <div><label className="label">Portfolio link (https://…)</label><input name="portfolioUrl" type="url" required className="input" /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">What will you sell?</label><input name="specialty" placeholder="e.g. WordPress themes" required className="input" /></div>
          <div><label className="label">Country</label><input name="country" required className="input" /></div>
        </div>
        <div><label className="label">About your work (30+ characters)</label><textarea name="pitch" rows={4} required className="input" /></div>
      </Form>
      <p className="text-xs text-mist-500">This account is for selling only. To buy, use a separate account in the <a href={CONFIG.shopUrl} className="font-semibold text-brand-700">shop</a>.</p>
    </AuthShell>
  );
}
