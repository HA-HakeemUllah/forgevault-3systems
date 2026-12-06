import { db } from '@forgevault/core/db';
import { getCurrentUser } from '@/lib/auth';
import { CONFIG } from '@forgevault/core/config';
import { saveProductFile, deleteFile } from '@forgevault/core/storage';

export const runtime = 'nodejs';

const go = (productId, query) =>
  new Response(null, { status: 303, headers: { Location: `/products/${productId}?${query}` } });

export async function POST(request) {
  // CSRF guard on top of SameSite cookies: the request must come from our own site.
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== request.headers.get('host')) {
    return new Response('Forbidden', { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user?.seller || user.seller.status !== 'APPROVED') return new Response('Forbidden', { status: 403 });

  const form = await request.formData();
  const productId = String(form.get('productId') || '');
  const file = form.get('file');

  const product = await db.product.findUnique({ where: { id: productId } });
  if (!product || product.sellerId !== user.seller.id) return new Response('Not found', { status: 404 });

  if (!file || typeof file === 'string' || !file.size) return go(productId, 'err=nofile');
  if (!file.name.toLowerCase().endsWith('.zip')) return go(productId, 'err=type');
  if (file.size > CONFIG.maxUploadBytes) return go(productId, 'err=size');

  const buffer = Buffer.from(await file.arrayBuffer());
  const isZip = buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && (buffer[2] === 0x03 || buffer[2] === 0x05);
  if (!isZip) return go(productId, 'err=type');

  const key = await saveProductFile(productId, buffer);
  const oldKey = product.fileKey;
  await db.product.update({
    where: { id: productId },
    data: {
      fileKey: key,
      fileName: file.name.slice(0, 120),
      fileSize: buffer.length,
      // A new file on a live product must be reviewed again.
      status: product.status === 'PUBLISHED' ? 'UNDER_REVIEW' : product.status,
    },
  });
  await deleteFile(oldKey);
  return go(productId, 'uploaded=1');
}
