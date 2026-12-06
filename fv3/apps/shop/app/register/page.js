import Link from 'next/link';
import Form from '@forgevault/core/ui/Form';
import AuthShell from '@forgevault/core/ui/AuthShell';
import { register } from '@/app/actions/auth';

export const metadata = { title: 'Create account' };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your free account"
      subtitle="One account for every purchase."
      badge="Buyers"
      points={['Instant downloads after payment', 'Every product inspected by our team', 'Refund window on every purchase']}
      footer={<>Already a member? <Link href="/login" className="font-bold text-brand-700">Sign in</Link></>}
    >
      <Form action={register} submitLabel="Create account" submitClass="btn-primary btn-lg w-full">
        <div><label className="label">Full name</label><input name="name" required autoComplete="name" className="input" /></div>
        <div><label className="label">Email</label><input name="email" type="email" required autoComplete="email" className="input" /></div>
        <div><label className="label">Password (8+ characters)</label><input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" /></div>
      </Form>
      <p className="text-xs text-mist-500">By joining you agree to our <Link href="/legal/terms" className="font-semibold text-brand-700">Terms</Link> and <Link href="/legal/privacy" className="font-semibold text-brand-700">Privacy Policy</Link>.</p>
    </AuthShell>
  );
}
