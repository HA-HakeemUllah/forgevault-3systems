import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import Form from '@forgevault/core/ui/Form';
import { StatusBadge } from '@forgevault/core/ui/kit';
import { resubmitApplication } from '@/app/actions/seller';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Application status' };

export default async function StatusPage() {
  const user = await requireUser();
  const s = user.seller;
  if (!s) redirect('/register');
  if (s.status === 'APPROVED') redirect('/');

  const canEdit = s.status === 'CHANGES_REQUESTED' || s.status === 'REJECTED';

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="card space-y-3 shadow-soft">
        <h1 className="h1">Your application</h1>
        <p>Studio: <strong>{s.studioName}</strong> <StatusBadge status={s.status} /></p>
        {s.status === 'PENDING' && <p className="text-sm text-slate-600">Our team is reviewing your details. We will email you as soon as there is a decision — you do not need to do anything.</p>}
        {s.status === 'CHANGES_REQUESTED' && <p className="alert-error"><strong>Please change:</strong> {s.reviewNote}</p>}
        {s.status === 'REJECTED' && <p className="alert-error"><strong>Not approved:</strong> {s.reviewNote} You may update your details and apply again.</p>}
        {s.status === 'SUSPENDED' && <p className="alert-error"><strong>Your account is suspended.</strong> {s.reviewNote} Please reply to the email we sent you if you think this is a mistake.</p>}
      </div>

      {canEdit && (
        <div className="card">
          <h2 className="mb-3 font-bold">Update and resubmit</h2>
          <Form action={resubmitApplication} submitLabel="Resubmit application" submitClass="btn-primary w-full">
            <div><label className="label">Studio / brand name</label><input name="studioName" defaultValue={s.studioName} required className="input" /></div>
            <div><label className="label">Portfolio link</label><input name="portfolioUrl" type="url" defaultValue={s.portfolioUrl} required className="input" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">What will you sell?</label><input name="specialty" defaultValue={s.specialty} required className="input" /></div>
              <div><label className="label">Country</label><input name="country" defaultValue={s.country} required className="input" /></div>
            </div>
            <div><label className="label">About your work</label><textarea name="pitch" defaultValue={s.pitch} rows={4} required className="input" /></div>
          </Form>
        </div>
      )}
    </div>
  );
}
