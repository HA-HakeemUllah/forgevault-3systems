import Form from '@forgevault/core/ui/Form';
import AuthShell from '@forgevault/core/ui/AuthShell';
import { login } from '@/app/actions/auth';

export const metadata = { title: 'Admin sign in' };

export default function LoginPage() {
  return (
    <AuthShell
      title="Admin sign in"
      subtitle="Restricted area. Every sign-in attempt is recorded."
      badge="Admin"
      points={['Approve sellers and products', 'Track sales, payouts and your own earnings', 'Protected by 2-factor login']}
    >
      <Form action={login} submitLabel="Sign in" submitClass="btn-primary btn-lg w-full">
        <div><label className="label">Email</label><input name="email" type="email" required autoComplete="username" className="input" /></div>
        <div><label className="label">Password</label><input name="password" type="password" required autoComplete="current-password" className="input" /></div>
        <div>
          <label className="label">Authenticator code (if 2FA is on)</label>
          <input name="code" inputMode="numeric" autoComplete="one-time-code" placeholder="123456" maxLength={7} className="input" />
        </div>
      </Form>
    </AuthShell>
  );
}
