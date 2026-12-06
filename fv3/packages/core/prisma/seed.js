// Creates the first admin and the default categories. Safe to run more than once.
//   npm run db:seed                                   (needs ADMIN_EMAIL + ADMIN_PASSWORD in .env)
//   npm run db:seed -- --reset-admin-password         (sets the admin password again from .env)
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const db = new PrismaClient();

const CATEGORIES = [
  'WordPress Themes', 'WordPress Plugins', 'UI Kits & Figma', 'Next.js & React Templates',
  'HTML & CSS Templates', 'Mobile App Templates', 'Scripts & Code', 'Graphics & Icons',
];
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

async function main() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || password.length < 12) {
    throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in .env first.');
  }
  const reset = process.argv.includes('--reset-admin-password');
  const passwordHash = await bcrypt.hash(password, 12);

  await db.user.upsert({
    where: { email },
    update: { role: 'ADMIN', ...(reset ? { passwordHash, totpEnabled: false, totpSecret: null, totpLastStep: null } : {}) },
    create: { email, name: 'Administrator', role: 'ADMIN', passwordHash },
  });

  for (const name of CATEGORIES) {
    await db.category.upsert({ where: { slug: slugify(name) }, update: {}, create: { name, slug: slugify(name) } });
  }
  console.log(`Admin ready: ${email}${reset ? ' (password reset, 2FA cleared)' : ''}\nCategories: ${CATEGORIES.length}`);
}

main().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => db.$disconnect());
