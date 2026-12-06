import Form from '@forgevault/core/ui/Form';

// One small admin action: hidden values + optional reason box + a button.
export default function ActionForm({ action, fields, label, tone = 'primary', reason }) {
  return (
    <Form action={action} submitLabel={label} submitClass={`btn-${tone} btn-sm`} className="flex flex-wrap items-start gap-2">
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {reason && <input name="note" placeholder={reason} className="input !w-64 !py-1.5" />}
    </Form>
  );
}
