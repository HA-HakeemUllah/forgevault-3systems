// Only UserError messages are shown to visitors. Anything else is logged and replaced
// with a generic message so internal details never leak.
export class UserError extends Error {}

export function toMessage(e) {
  if (e instanceof UserError) return e.message;
  console.error(e);
  return 'Something went wrong. Please try again.';
}
