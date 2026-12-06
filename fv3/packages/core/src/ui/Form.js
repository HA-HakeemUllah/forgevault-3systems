'use client';

import { useFormState, useFormStatus } from 'react-dom';

function Submit({ label, className }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className || 'btn-primary'}>
      {pending ? 'Working…' : label}
    </button>
  );
}

// Wraps any server action with the signature (prevState, formData) and shows its error / success message.
export default function Form({ action, children, submitLabel = 'Save', submitClass, className = 'space-y-4' }) {
  const [state, formAction] = useFormState(action, null);
  return (
    <form action={formAction} className={className}>
      {state?.error && <p className="alert-error">{state.error}</p>}
      {state?.ok && <p className="alert-ok">{state.ok}</p>}
      {children}
      <Submit label={submitLabel} className={submitClass} />
    </form>
  );
}
