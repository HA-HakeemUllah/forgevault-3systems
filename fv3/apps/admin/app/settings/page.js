import { requireUser } from '@/lib/auth';
import { getRules } from '@forgevault/core/settings';
import { CONFIG } from '@forgevault/core/config';
import { otpauthUrl } from '@forgevault/core/totp';
import Form from '@forgevault/core/ui/Form';
import { PageHeader } from '@forgevault/core/ui/kit';
import { saveRulesAction, sendTestEmailAction, startTotp, confirmTotp, disableTotp } from '@/app/actions/admin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Settings & security' };

export default async function Settings() {
  const admin = await requireUser();
  const rules = await getRules();
  const secret = admin.totpSecret;
  const groups = secret ? secret.match(/.{1,4}/g).join(' ') : '';
  const smtp = Boolean(process.env.SMTP_HOST);

  return (
    <div className="max-w-2xl space-y-7">
      <PageHeader title="Settings & security" />

      <section className="card space-y-4">
        <div>
          <h2 className="h2">Marketplace rules</h2>
          <p className="mt-1 text-sm text-mist-600">These apply to future sales and payout requests. Past sales keep the rule they were made under. You can set a different commission for one seller on their own page.</p>
        </div>
        <Form action={saveRulesAction} submitLabel="Save rules" submitClass="btn-primary btn-sm">
          <div className="grid gap-4 sm:grid-cols-3">
            <div><label className="label">Platform commission (%)</label><input name="percent" inputMode="decimal" defaultValue={String(Math.round(rules.commissionRate * 1000) / 10)} className="input" /></div>
            <div><label className="label">Refund hold (days)</label><input name="holdDays" inputMode="numeric" defaultValue={String(rules.holdDays)} className="input" /></div>
            <div><label className="label">Minimum payout (USD)</label><input name="minPayout" inputMode="decimal" defaultValue={String(rules.payoutMinCents / 100)} className="input" /></div>
          </div>
          <p className="text-xs text-mist-500">Minimum payout 0 means sellers can withdraw any amount. Hold days is how long a sale stays unavailable so refunds stay possible; 0 releases money immediately.</p>
        </Form>
      </section>

      <section className="card space-y-4">
        <div>
          <h2 className="h2">Email</h2>
          <p className="mt-1 text-sm text-mist-600">Sellers and buyers receive their notifications from this email account.</p>
        </div>
        {smtp ? <p className="alert-ok">SMTP is configured ({process.env.SMTP_HOST}). Send yourself a test to be sure it works.</p> : <p className="alert-error"><strong>SMTP is not configured.</strong> Emails are only printed in the terminal and are not delivered. Fill the SMTP lines in your .env file and restart.</p>}
        <Form action={sendTestEmailAction} submitLabel={`Send a test email to ${admin.email}`} submitClass="btn-ghost btn-sm" />
      </section>

      <section className="card space-y-4">
        <h2 className="h2">Two-factor login (2FA)</h2>
        {admin.totpEnabled ? (
          <>
            <p className="alert-ok">2FA is ON for {admin.email}.</p>
            <p className="text-sm text-mist-600">To turn it off, confirm your password and a current code.</p>
            <Form action={disableTotp} submitLabel="Turn off 2FA" submitClass="btn-danger btn-sm">
              <div className="grid gap-3 sm:grid-cols-2">
                <input name="password" type="password" placeholder="Password" required className="input" />
                <input name="code" inputMode="numeric" placeholder="6-digit code" required className="input" />
              </div>
            </Form>
          </>
        ) : secret ? (
          <>
            <p className="text-sm leading-relaxed text-mist-700">
              1. Open Google Authenticator (or Microsoft Authenticator, Authy) and choose <em>Add account</em> then <em>Enter a setup key</em>.<br />
              2. Type this key (spaces do not matter):
            </p>
            <p className="rounded-xl bg-mist-100 p-4 text-center font-mono text-xl font-bold tracking-wider text-ink">{groups}</p>
            <p className="break-all text-xs text-mist-500">On a phone with the app you can also open: {otpauthUrl({ secret, account: admin.email, issuer: CONFIG.appName })}</p>
            <p className="text-sm text-mist-700">3. Enter the 6-digit code the app shows to finish:</p>
            <Form action={confirmTotp} submitLabel="Confirm and turn on" submitClass="btn-primary btn-sm" className="flex items-start gap-2">
              <input name="code" inputMode="numeric" placeholder="123456" required className="input !w-40 !py-1.5" />
            </Form>
          </>
        ) : (
          <>
            <p className="text-sm text-mist-600">Add a second step to the admin login: a 6-digit code from your phone. Strongly recommended, this panel controls all the money.</p>
            <Form action={startTotp} submitLabel="Set up 2FA" submitClass="btn-primary btn-sm" />
          </>
        )}
      </section>
    </div>
  );
}
