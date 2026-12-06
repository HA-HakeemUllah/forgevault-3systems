import { db } from '@forgevault/core/db';
import { getCurrentUser } from '@/lib/auth';
import { fileResponse } from '@forgevault/core/download';

export const runtime = 'nodejs';

export async function GET(_request, { params }) {
  const user = await getCurrentUser();
  if (!user) return new Response('Please sign in.', { status: 401 });

  const item = await db.orderItem.findUnique({
    where: { id: params.itemId },
    include: { order: true, product: true },
  });
  const allowed =
    item && item.order.buyerId === user.id && item.order.status === 'PAID' && item.status === 'ACTIVE' && item.product.fileKey;
  if (!allowed) return new Response('Not found.', { status: 404 });

  return fileResponse(item.product.fileKey, `${item.product.slug}.zip`);
}
