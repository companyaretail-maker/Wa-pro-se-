import express from 'express';
import crypto from 'crypto';
import path from 'path';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  getUserContracts,
  saveUserContract,
  deleteUserContract,
  getUserLicenses,
  createUserLicense,
} from './src/db/users.ts';

const LICENSE_SIGNING_KEY =
  process.env.LICENSE_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');

interface PlanSpec {
  id: string;
  name: string;
  customerType: 'consumer' | 'business';
  monthlyCents: number;
  annualCents: number;
  includedSeats: number;
  extraSeatMonthlyCents: number;
  extraSeatAnnualCents: number;
  maxSeats: number;
  platforms: string;
}

const SERVER_PLAN_CATALOG: Record<string, PlanSpec> = {
  'consumer-pro': {
    id: 'consumer-pro',
    name: 'Republica Consumer & Pro Se Edition',
    customerType: 'consumer',
    monthlyCents: 4900,
    annualCents: 39000,
    includedSeats: 1,
    extraSeatMonthlyCents: 2900,
    extraSeatAnnualCents: 24000,
    maxSeats: 5,
    platforms: 'Direct Web PWA, Apple iOS/macOS (Web-Install), Google Android (Web-Install)',
  },
  'business-clm': {
    id: 'business-clm',
    name: 'Republica Business & Law Firm CLM Suite',
    customerType: 'business',
    monthlyCents: 19900,
    annualCents: 189000,
    includedSeats: 5,
    extraSeatMonthlyCents: 3500,
    extraSeatAnnualCents: 33000,
    maxSeats: 100,
    platforms: 'Direct Web Enterprise, Apple iOS/macOS, Google Android, Offline Desktop Package',
  },
  'enterprise-court': {
    id: 'enterprise-court',
    name: 'Republica Enterprise Air-Gapped & Courtroom Vault',
    customerType: 'business',
    monthlyCents: 49900,
    annualCents: 479000,
    includedSeats: 25,
    extraSeatMonthlyCents: 2500,
    extraSeatAnnualCents: 24000,
    maxSeats: 500,
    platforms: 'All Platforms + Self-Hosted Air-Gapped Bundle (Web, macOS, Windows, iOS, Android)',
  },
};

const PROMO_CODES: Record<string, { code: string; discountPercent: number; label: string }> = {
  HOLIDAY25: {
    code: 'HOLIDAY25',
    discountPercent: 25,
    label: 'Holiday Season Direct Special (25% Off)',
  },
  DIRECTWEB15: {
    code: 'DIRECTWEB15',
    discountPercent: 15,
    label: 'Direct Web App Store Fee Bypass (15% Off)',
  },
};

function sanitizeString(input: unknown, maxLength: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

function calculateServerPriceQuote(
  planId: string,
  billingCycle: string,
  rawSeats: number,
  rawPromoCode: string
) {
  const plan = SERVER_PLAN_CATALOG[planId];
  if (!plan) {
    throw new Error('Invalid license plan selected.');
  }
  const cycle = billingCycle === 'annual' ? 'annual' : 'monthly';
  const seats = Math.max(
    plan.includedSeats,
    Math.min(plan.maxSeats, Math.floor(Number(rawSeats) || plan.includedSeats))
  );
  const extraSeats = Math.max(0, seats - plan.includedSeats);

  const baseCents = cycle === 'annual' ? plan.annualCents : plan.monthlyCents;
  const extraCents =
    extraSeats * (cycle === 'annual' ? plan.extraSeatAnnualCents : plan.extraSeatMonthlyCents);
  const subtotalCents = baseCents + extraCents;

  const normalizedPromo = sanitizeString(rawPromoCode, 32).toUpperCase();
  const promo = PROMO_CODES[normalizedPromo] || null;
  const discountCents = promo ? Math.round((subtotalCents * promo.discountPercent) / 100) : 0;
  const totalCents = Math.max(0, subtotalCents - discountCents);

  return {
    plan,
    cycle,
    seats,
    subtotalCents,
    discountCents,
    totalCents,
    appliedPromo: promo ? promo.code : 'NONE',
    promoLabel: promo ? promo.label : null,
  };
}

function generateSignedLicenseKey(orderId: string, planId: string, seats: number): string {
  const planTag = planId === 'consumer-pro' ? 'CONS' : planId === 'business-clm' ? 'BIZ' : 'ENT';
  const payload = `${planTag}-${seats}S-${orderId}`;
  const hmac = crypto
    .createHmac('sha256', LICENSE_SIGNING_KEY)
    .update(payload)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();
  return `PSG-${payload}-${hmac}`;
}

function verifySignedLicenseKey(licenseKey: string): {
  valid: boolean;
  planTag?: string;
  seats?: number;
  orderId?: string;
} {
  const clean = sanitizeString(licenseKey, 120).toUpperCase();
  const parts = clean.split('-');
  // Expected format: PSG - <PLANTAG> - <SEATS>S - <ORDERID> - <HMAC12>
  if (parts.length !== 5 || parts[0] !== 'PSG') {
    return { valid: false };
  }
  const [, planTag, seatPart, orderId, providedSig] = parts;
  if (!/^[0-9A-F]{12}$/.test(providedSig)) {
    return { valid: false };
  }
  const payload = `${planTag}-${seatPart}-${orderId}`;
  const expectedSig = crypto
    .createHmac('sha256', LICENSE_SIGNING_KEY)
    .update(payload)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }

  return {
    valid: true,
    planTag,
    seats: parseInt(seatPart.replace('S', ''), 10) || 1,
    orderId,
  };
}

// Sliding-window in-memory rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimitMiddleware(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const forwarded = req.headers['x-forwarded-for'];
    const clientIp =
      (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.ip) || 'local';
    const key = `${clientIp}:${req.baseUrl || req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);

    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({
        error: 'Rate limit exceeded. Please wait a moment before sending more requests.',
      });
    }
    bucket.count += 1;
    return next();
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Hardened HTTP security headers (preserving iframe preview compatibility)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    }
    next();
  });

  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      securityHeaders: true,
      rateLimiting: true,
      hmacLicenseVerification: true,
    });
  });

  app.post('/api/checkout/quote', rateLimitMiddleware(45, 60_000), (req, res) => {
    try {
      const planId = sanitizeString(req.body?.planId, 40);
      const billingCycle = sanitizeString(req.body?.billingCycle, 20);
      const seats = Number(req.body?.seats) || 1;
      const promoCode = sanitizeString(req.body?.promoCode, 32);

      const quote = calculateServerPriceQuote(planId, billingCycle, seats, promoCode);
      res.json({
        planId: quote.plan.id,
        planName: quote.plan.name,
        customerType: quote.plan.customerType,
        billingCycle: quote.cycle,
        seats: quote.seats,
        subtotalCents: quote.subtotalCents,
        discountCents: quote.discountCents,
        totalCents: quote.totalCents,
        appliedPromo: quote.appliedPromo,
        promoLabel: quote.promoLabel,
        platforms: quote.plan.platforms,
      });
    } catch (error: any) {
      res.status(400).json({
        error:
          error?.message === 'Invalid license plan selected.'
            ? 'Invalid license plan selected.'
            : 'Unable to calculate price quote.',
      });
    }
  });

  app.post('/api/licenses/verify', rateLimitMiddleware(30, 60_000), (req, res) => {
    const key = sanitizeString(req.body?.licenseKey, 120);
    if (!key) {
      return res.status(400).json({ valid: false, error: 'License key is required' });
    }
    const result = verifySignedLicenseKey(key);
    res.json(result);
  });

  app.get(
    '/api/licenses',
    rateLimitMiddleware(60, 60_000),
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const uid = req.user?.uid;
        const email = req.user?.email || 'authenticated-user@local';
        if (!uid) {
          return res.status(401).json({ error: 'Unauthorized user identity' });
        }
        const rows = await getUserLicenses(uid, email);
        res.json(rows);
      } catch (error: any) {
        console.error('Failed to fetch licenses:', error);
        res.status(500).json({ error: 'Failed to fetch licenses.' });
      }
    }
  );

  app.post(
    '/api/checkout/purchase',
    rateLimitMiddleware(15, 60_000),
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const uid = req.user?.uid;
        const email = req.user?.email || 'authenticated-user@local';
        if (!uid) {
          return res.status(401).json({ error: 'Unauthorized user identity' });
        }

        const planId = sanitizeString(req.body?.planId, 40);
        const billingCycle = sanitizeString(req.body?.billingCycle, 20);
        const seats = Number(req.body?.seats) || 1;
        const promoCode = sanitizeString(req.body?.promoCode, 32);
        const organizationName =
          sanitizeString(req.body?.organizationName, 120) || 'Individual Licensee';

        const quote = calculateServerPriceQuote(planId, billingCycle, seats, promoCode);
        const orderId = `ORD${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        const licenseKey = generateSignedLicenseKey(orderId, quote.plan.id, quote.seats);

        const created = await createUserLicense(uid, email, {
          orderId,
          planId: quote.plan.id,
          planName: quote.plan.name,
          customerType: quote.plan.customerType,
          organizationName,
          billingCycle: quote.cycle,
          seats: quote.seats,
          promoCode: quote.appliedPromo,
          amountCents: quote.totalCents,
          licenseKey,
          platforms: quote.plan.platforms,
          status: 'Active',
        });

        res.json(created);
      } catch (error: any) {
        console.error('Checkout transaction error:', error);
        res.status(400).json({
          error:
            error?.message === 'Invalid license plan selected.'
              ? 'Invalid license plan selected.'
              : 'Failed to complete checkout.',
        });
      }
    }
  );

  app.get(
    '/api/contracts',
    rateLimitMiddleware(60, 60_000),
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const uid = req.user?.uid;
        const email = req.user?.email || 'authenticated-user@local';
        if (!uid) {
          return res.status(401).json({ error: 'Unauthorized user identity' });
        }
        const rows = await getUserContracts(uid, email);
        const formatted = rows.map((r) => ({
          id: r.docId,
          title: r.title,
          counterparty: r.counterparty,
          stage: r.stage,
          jurisdiction: r.jurisdiction,
          effectiveDate: r.effectiveDate,
          reviewDeadline: r.reviewDeadline,
          category: r.category,
          content: r.content,
          lastModified: r.lastModified,
        }));
        res.json(formatted);
      } catch (error: any) {
        console.error('Failed to fetch contracts:', error);
        res.status(500).json({ error: 'Failed to fetch contracts.' });
      }
    }
  );

  app.post(
    '/api/contracts',
    rateLimitMiddleware(30, 60_000),
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const uid = req.user?.uid;
        const email = req.user?.email || 'authenticated-user@local';
        if (!uid) {
          return res.status(401).json({ error: 'Unauthorized user identity' });
        }
        const id = sanitizeString(req.body?.id, 80);
        const title = sanitizeString(req.body?.title, 200);
        const counterparty = sanitizeString(req.body?.counterparty, 200) || 'Counterparty';
        const stage = sanitizeString(req.body?.stage, 80) || 'Pre-Contract Draft';
        const jurisdiction =
          sanitizeString(req.body?.jurisdiction, 200) || 'General Jurisdiction';
        const effectiveDate =
          sanitizeString(req.body?.effectiveDate, 40) || new Date().toISOString().slice(0, 10);
        const reviewDeadline =
          sanitizeString(req.body?.reviewDeadline, 40) || new Date().toISOString().slice(0, 10);
        const category = sanitizeString(req.body?.category, 100) || 'Contract';
        const content = sanitizeString(req.body?.content, 100_000);
        const lastModified =
          sanitizeString(req.body?.lastModified, 40) ||
          new Date().toISOString().slice(0, 16).replace('T', ' ');

        if (!id || !title || !content) {
          return res.status(400).json({ error: 'Missing required contract fields' });
        }

        const saved = await saveUserContract(uid, email, {
          docId: id,
          title,
          counterparty,
          stage,
          jurisdiction,
          effectiveDate,
          reviewDeadline,
          category,
          content,
          lastModified,
        });

        res.json({
          id: saved.docId,
          title: saved.title,
          counterparty: saved.counterparty,
          stage: saved.stage,
          jurisdiction: saved.jurisdiction,
          effectiveDate: saved.effectiveDate,
          reviewDeadline: saved.reviewDeadline,
          category: saved.category,
          content: saved.content,
          lastModified: saved.lastModified,
        });
      } catch (error: any) {
        console.error('Failed to save contract:', error);
        res.status(500).json({ error: 'Failed to save contract.' });
      }
    }
  );

  app.delete(
    '/api/contracts/:docId',
    rateLimitMiddleware(20, 60_000),
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const uid = req.user?.uid;
        const email = req.user?.email || 'authenticated-user@local';
        if (!uid) {
          return res.status(401).json({ error: 'Unauthorized user identity' });
        }
        const docId = sanitizeString(req.params.docId, 80);
        if (!docId) {
          return res.status(400).json({ error: 'Invalid contract identifier' });
        }
        const result = await deleteUserContract(uid, email, docId);
        res.json(result);
      } catch (error: any) {
        console.error('Failed to delete contract:', error);
        res.status(500).json({ error: 'Failed to delete contract.' });
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
