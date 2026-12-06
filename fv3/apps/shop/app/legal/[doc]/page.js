import { notFound } from 'next/navigation';
import { CONFIG } from '@forgevault/core/config';

const DOCS = {
  terms: {
    title: 'Terms of Service',
    body: [
      ['Using the marketplace', `By creating an account you agree to use ${CONFIG.appName} lawfully and to keep your login details secure.`],
      ['Licences', 'Every purchase grants the buyer a single-project commercial licence unless the product page states otherwise. Files may not be resold or redistributed as-is.'],
      ['Creators', `Creators confirm they own or have the right to sell what they upload. Sales are subject to a platform commission agreed with each creator. Earnings are held for ${CONFIG.holdDays} days and paid out on request above the minimum threshold.`],
      ['Removal', 'We may remove products or suspend accounts that infringe intellectual property, contain malware, or breach these terms.'],
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      ['What we collect', 'Your name, email, order history, and (for creators) payout details you provide. Passwords are stored only as salted hashes.'],
      ['How we use it', 'To run your account, process orders and payouts, prevent fraud, and send essential service emails.'],
      ['Sharing', 'We share data only with payment and hosting providers needed to operate the service, or when the law requires it.'],
      ['Your rights', 'You may request a copy or deletion of your data by contacting support.'],
    ],
  },
  refunds: {
    title: 'Refund Policy',
    body: [
      ['Digital goods', 'Because files are delivered instantly, refunds are considered case by case.'],
      ['When we refund', `Within ${CONFIG.holdDays} days of purchase if the product is materially different from its description, is broken and the creator cannot fix it, or was purchased in error and not downloaded.`],
      ['How', 'Contact support with your receipt number. Approved refunds revoke the download licence.'],
    ],
  },
};

export function generateMetadata({ params }) {
  return { title: DOCS[params.doc]?.title };
}

export default function LegalPage({ params }) {
  const doc = DOCS[params.doc];
  if (!doc) notFound();
  return (
    <article className="mx-auto max-w-2xl space-y-6">
      <h1 className="h1">{doc.title}</h1>
      <p className="alert-error">Template text only. Have a lawyer review and adapt it to your business and jurisdiction before launch.</p>
      {doc.body.map(([h, t]) => (
        <section key={h}><h2 className="font-bold">{h}</h2><p className="mt-1 text-sm leading-relaxed text-slate-700">{t}</p></section>
      ))}
    </article>
  );
}
