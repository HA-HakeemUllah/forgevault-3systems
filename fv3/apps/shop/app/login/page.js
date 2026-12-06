import Link from 'next/link';
import Form from '@forgevault/core/ui/Form';
import AuthShell from '@forgevault/core/ui/AuthShell';
import { login } from '@/app/actions/auth';

export const metadata = { title: 'Sign in' };

export default function LoginPage({ searchParams }) {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to download your purchases and manage your account."
      badge="Buyers"
      points={['Re-download your files any time', 'Your licence keys in one place', 'Leave reviews on what you bought']}
      footer={<>New here? <Link href="/register" className="font-bold text-brand-700">Create a free account</Link></>}
    >
      {searchParams?.reset && <p className="alert-ok">Password updated. Please sign in.</p>}
      <Form action={login} submitLabel="Sign in" submitClass="btn-primary btn-lg w-full">
        <div><label className="label">Email</label><input name="email" type="email" required autoComplete="email" className="input" /></div>
        <div><label className="label">Password</label><input name="password" type="password" required autoComplete="current-password" className="input" /></div>
      </Form>
      <Link href="/forgot-password" className="block text-sm font-semibold text-brand-700">Forgot your password?</Link>
    </AuthShell>
  );
}
