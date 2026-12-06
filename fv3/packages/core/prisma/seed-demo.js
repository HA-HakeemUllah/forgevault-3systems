// DEVELOPMENT ONLY: a demo seller, a demo buyer and 4 published products so you can click through everything.
// Refuses to run in production.
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const db = new PrismaClient();
const PASSWORD = 'DemoPass#2026';
const EMPTY_ZIP = Buffer.concat([Buffer.from([0x50, 0x4b, 0x05, 0x06]), Buffer.alloc(18)]);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo seed is disabled in production.');
  const passwordHash = await bcrypt.hash(PASSWORD, 12);

  const sellerUser = await db.user.upsert({
    where: { email: 'seller@demo.test' }, update: { role: 'SELLER' },
    create: { email: 'seller@demo.test', name: 'Demo Seller', role: 'SELLER', passwordHash },
  });
  await db.user.upsert({
    where: { email: 'buyer@demo.test' }, update: { role: 'BUYER' },
    create: { email: 'buyer@demo.test', name: 'Demo Buyer', role: 'BUYER', passwordHash },
  });
  const seller = await db.sellerProfile.upsert({
    where: { userId: sellerUser.id }, update: { status: 'APPROVED' },
    create: {
      userId: sellerUser.id, studioName: 'ApexPixel Craft', portfolioUrl: 'https://example.com/portfolio',
      specialty: 'Next.js & WordPress', country: 'Pakistan', status: 'APPROVED', approvedAt: new Date(),
      pitch: 'Five years building fast, accessible templates and themes for agencies.',
    },
  });

  const cats = await db.category.findMany();
  const cat = (frag) => (cats.find((c) => c.name.includes(frag)) || cats[0]).id;
  const items = [
    ['VelocityWP — Multipurpose WordPress Theme', 'WordPress Themes', 59, 'Lightning-fast multipurpose theme with 40+ demos and a drag-and-drop builder.'],
    ['ChronosSaaS — Next.js Starter Kit', 'Next.js', 79, 'Production-ready SaaS starter with auth, billing screens and a dashboard.'],
    ['AmberGrid — Fintech Dashboard UI Kit', 'UI Kits', 39, '120+ modular components for wallets, exchanges and analytics dashboards.'],
    ['TurboFilter — AJAX Product Filter Plugin', 'WordPress Plugins', 29, 'Instant search and filtering for WooCommerce shops without page reloads.'],
  ];

  for (const [title, catFrag, price, summary] of items) {
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
    if (await db.product.findUnique({ where: { slug } })) continue;
    const p = await db.product.create({
      data: {
        sellerId: seller.id, categoryId: cat(catFrag), title, slug, summary,
        description: `${summary}\n\nIncludes full documentation, lifetime updates and 6 months of support. This is demo content.`,
        techSpecs: 'See documentation. Demo content.', demoUrl: 'https://example.com/demo', priceCents: price * 100,
        status: 'PUBLISHED', publishedAt: new Date(),
      },
    });
    const key = `products/${p.id}/${crypto.randomBytes(12).toString('hex')}.zip`;
    const full = path.resolve(PROJECT_ROOT, process.env.STORAGE_DIR || 'storage', key);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, EMPTY_ZIP);
    await db.product.update({ where: { id: p.id }, data: { fileKey: key, fileName: `${slug}.zip`, fileSize: EMPTY_ZIP.length } });
  }
  console.log(`Demo ready.\n  Seller portal: seller@demo.test / ${PASSWORD}\n  Shop:          buyer@demo.test  / ${PASSWORD}`);
}

main().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => db.$disconnect());
