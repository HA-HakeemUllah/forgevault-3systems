import Form from '@forgevault/core/ui/Form';
import AuthShell from '@forgevault/core/ui/AuthShell';
import { resetPassword } from '@/app/actions/auth';

export const metadata = { title: 'Choose a new password' };

export default function ResetPage({ searchParams }) {
  return (
    <AuthShell title="Choose a new password" subtitle="Pick something you have not used elsewhere." points={['At least 8 characters']}>
      <Form action={resetPassword} submitLabel="Update password" submitClass="btn-primary btn-lg w-full">
        <input type="hidden" name="token" value={searchParams?.token || ''} />
        <div><label className="label">New password</label><input name="password" type="password" required minLength={8} className="input" /></div>
      </Form>
    </AuthShell>
  );
}
