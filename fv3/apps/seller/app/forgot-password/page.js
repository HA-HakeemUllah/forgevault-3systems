import Form from '@forgevault/core/ui/Form';
import AuthShell from '@forgevault/core/ui/AuthShell';
import { requestPasswordReset } from '@/app/actions/auth';

export const metadata = { title: 'Forgot password' };

export default function ForgotPage() {
  return (
    <AuthShell title="Reset your password" subtitle="Enter your creator email and we will send you a link." badge="Creators" points={['The link works for one hour']}>
      <Form action={requestPasswordReset} submitLabel="Send reset link" submitClass="btn-primary btn-lg w-full">
        <div><label className="label">Email</label><input name="email" type="email" required className="input" /></div>
      </Form>
    </AuthShell>
  );
}
