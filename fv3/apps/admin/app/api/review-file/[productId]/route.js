import { db } from '@forgevault/core/db';
import { getCurrentUser } from '@/lib/auth';
import { fileResponse } from '@forgevault/core/download';

export const runtime = 'nodejs';

// Lets the admin download a submitted package to inspect it before approving.
export async function GET(_request, { params }) {
  const user = await getCurrentUser();
  if (!user) return new Response('Forbidden', { status: 403 });
  const product = await db.product.findUnique({ where: { id: params.productId } });
  if (!product?.fileKey) return new Response('Not found.', { status: 404 });
  return fileResponse(product.fileKey, `review-${product.slug}.zip`);
}
