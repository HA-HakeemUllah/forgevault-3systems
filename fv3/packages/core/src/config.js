const num = (v, d) => {
  const n = Number(v);
  return v !== undefined && v !== '' && Number.isFinite(n) ? n : d;
};

export const CONFIG = {
  appName: process.env.APP_NAME || 'ForgeVault',
  shopUrl: (process.env.SHOP_URL || 'http://localhost:3000').replace(/\/$/, ''),
  sellerUrl: (process.env.SELLER_URL || 'http://localhost:3001').replace(/\/$/, ''),
  adminUrl: (process.env.ADMIN_URL || 'http://localhost:3002').replace(/\/$/, ''),
  commissionRate: num(process.env.COMMISSION_RATE, 0.15), // fallback; the admin panel can override it
  holdDays: num(process.env.HOLD_DAYS, 15),
  payoutMinCents: Math.round(num(process.env.PAYOUT_MIN_USD, 0) * 100), // 0 = sellers may withdraw any amount
  maxUploadBytes: num(process.env.MAX_UPLOAD_MB, 100) * 1024 * 1024,
  minPriceCents: 300,
  maxPriceCents: 200000,
  pageSize: 12,
};
