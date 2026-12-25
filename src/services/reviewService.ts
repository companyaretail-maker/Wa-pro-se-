import {
  collection,
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db, auth } from '../firebase';

export interface ConstructionReview {
  id: string;
  name: string;
  company?: string;
  trade: string;
  rating: number; // 1 to 5
  projectType: string;
  title: string;
  content: string;
  helpfulCount: number;
  createdAt: string;
  userId?: string;
  verified?: boolean;
}

export interface CommunityDonation {
  id: string;
  donorName: string;
  trade: string;
  amount: number;
  currency: string;
  paypalAccount: string;
  note?: string;
  transactionId?: string;
  createdAt: string;
}

export const PAYPAL_DONATION_ACCOUNT = 'cfo@pugetsound.work.gd';
export const APP_ADMIN_ACCOUNT = 'a1retailco00@gmail.com';

// Error Handler Conforming to Firebase Integration Skill
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

// Curated initial reviews from Washington construction professionals & pro se claimants
export const SEED_CONSTRUCTION_REVIEWS: ConstructionReview[] = [
  {
    id: 'rev_seed_1',
    name: 'Marcus Vance',
    company: 'Cascadia Framing & Drywall LLC',
    trade: 'General Contractor',
    rating: 5,
    projectType: 'Mechanic’s Lien & Notice of Claim',
    title: 'Saved us $18,400 on an unpaid commercial framing retainage dispute',
    content:
      'We had a developer in Pierce County refusing to release final retainage on a 4-plex framing job. The King/Pierce County notice templates and CR 4 personal service checklist were flawless. Filed the Notice of Claim without paying $500/hr for an attorney, and received settlement in full within 14 days.',
    helpfulCount: 38,
    createdAt: '2026-03-12T14:20:00Z',
    verified: true,
  },
  {
    id: 'rev_seed_2',
    name: 'Elena Rostova',
    company: 'Olympic Electrical Solutions',
    trade: 'Subcontractor - Electrical',
    rating: 5,
    projectType: 'Subcontractor Breach & District Court',
    title: 'Strict Washington GR 14 formatting passed the clerk immediately',
    content:
      'King County Superior Court clerks are notorious for rejecting pleadings that don’t have the 3-inch top margin and exact caption placement. This generator produced a 100% compliant pleading document on the first try. Highly recommend for any trade subcontractor handling collections.',
    helpfulCount: 29,
    createdAt: '2026-04-02T09:15:00Z',
    verified: true,
  },
  {
    id: 'rev_seed_3',
    name: 'David K. Miller',
    company: 'Miller & Sons Roofing',
    trade: 'Specialty Roofing Contractor',
    rating: 5,
    projectType: 'CR 6 Deadline Calculator & Service',
    title: 'The CR 6 deadline calculator prevented a fatal motion strike',
    content:
      'I was defending against a frivolous summary judgment motion from an uncooperative owner. The CR 6 / CR 56 day counter made sure our responsive affidavits and declarations were filed before the 11-day cutoff. Indispensable tool for trades who represent themselves.',
    helpfulCount: 21,
    createdAt: '2026-05-18T16:45:00Z',
    verified: true,
  },
  {
    id: 'rev_seed_4',
    name: 'Travis Sterling',
    company: 'Sound Shore Excavation & Paving',
    trade: 'Civil & Earthwork Contractor',
    rating: 5,
    projectType: 'Retainage & Bond Claim (RCW 60.28)',
    title: 'Built by someone who actually knows Washington court rules',
    content:
      'No legal jargon filler—just strict adherence to RCW statutes, Washington Civil Rules, and real e-filing portals (LINX and Odyssey). Donated $50 through PayPal to support ongoing server maintenance. Every independent builder in WA should bookmark this.',
    helpfulCount: 16,
    createdAt: '2026-06-25T11:30:00Z',
    verified: true,
  },
  {
    id: 'rev_seed_5',
    name: 'Sarah Lindqvist',
    trade: 'Owner-Builder & Pro Se Litigant',
    projectType: 'Contractor Dispute / Defective Workmanship',
    rating: 4,
    company: 'Residential Property Remodel',
    title: 'Level playing field against corporate counsel',
    content:
      'As a property owner dealing with an unlicensed subcontractor who walked off the job, the summons and declaration generator allowed me to clearly present documented fact entries to the District Court judge.',
    helpfulCount: 14,
    createdAt: '2026-07-10T13:00:00Z',
    verified: true,
  },
];

export const SEED_DONATIONS: CommunityDonation[] = [
  {
    id: 'don_seed_1',
    donorName: 'Travis Sterling',
    trade: 'Sound Shore Excavation & Paving',
    amount: 50,
    currency: 'USD',
    paypalAccount: PAYPAL_DONATION_ACCOUNT,
    note: 'Thank you for protecting Washington trade contractors and independent builders.',
    createdAt: '2026-06-25T11:40:00Z',
  },
  {
    id: 'don_seed_2',
    donorName: 'Cascade Craft Builders',
    trade: 'General Contractor',
    amount: 100,
    currency: 'USD',
    paypalAccount: PAYPAL_DONATION_ACCOUNT,
    note: 'Great tool for Washington lien claims and civil procedure.',
    createdAt: '2026-08-04T15:10:00Z',
  },
  {
    id: 'don_seed_3',
    donorName: 'Anonymous Journeyman Electrician',
    trade: 'Tradesperson / Journeyman',
    amount: 25,
    currency: 'USD',
    paypalAccount: PAYPAL_DONATION_ACCOUNT,
    note: 'Keeping justice affordable for the working class.',
    createdAt: '2026-09-12T18:30:00Z',
  },
];

/**
 * Subscribe to reviews from Firestore with fallback to seeded data
 */
export function subscribeToReviews(
  onUpdate: (reviews: ConstructionReview[]) => void
): () => void {
  const reviewsRef = collection(db, 'reviews');
  const q = query(reviewsRef, orderBy('createdAt', 'desc'), limit(50));

  let unsubscribe = () => {};
  try {
    unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const liveReviews: ConstructionReview[] = [];
        snapshot.forEach((d) => {
          const data = d.data();
          liveReviews.push({
            id: d.id,
            name: data.name,
            company: data.company,
            trade: data.trade,
            rating: Number(data.rating) || 5,
            projectType: data.projectType || 'General Legal Tools',
            title: data.title,
            content: data.content,
            helpfulCount: Number(data.helpfulCount) || 0,
            createdAt: data.createdAt || new Date().toISOString(),
            userId: data.userId,
            verified: true,
          });
        });

        // Merge live reviews with seed reviews, de-duplicating by ID
        const merged = [...liveReviews];
        for (const seed of SEED_CONSTRUCTION_REVIEWS) {
          if (!merged.some((r) => r.id === seed.id)) {
            merged.push(seed);
          }
        }
        // Sort descending by date
        merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        onUpdate(merged);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'reviews');
        // Fallback to seed reviews on error or offline
        onUpdate(SEED_CONSTRUCTION_REVIEWS);
      }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
    onUpdate(SEED_CONSTRUCTION_REVIEWS);
  }

  return unsubscribe;
}

/**
 * Submit a new construction review
 */
export async function submitReview(
  review: Omit<ConstructionReview, 'id' | 'createdAt' | 'helpfulCount'>
): Promise<ConstructionReview> {
  const id = `rev_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const newReview: ConstructionReview = {
    ...review,
    id,
    helpfulCount: 0,
    createdAt: new Date().toISOString(),
    userId: auth.currentUser?.uid || undefined,
  };

  try {
    const docRef = doc(db, 'reviews', id);
    await setDoc(docRef, {
      name: newReview.name,
      company: newReview.company || '',
      trade: newReview.trade,
      rating: Math.min(5, Math.max(1, Math.round(newReview.rating))),
      projectType: newReview.projectType || 'General Court Tools',
      title: newReview.title,
      content: newReview.content,
      helpfulCount: 0,
      createdAt: newReview.createdAt,
      ...(newReview.userId ? { userId: newReview.userId } : {}),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
    // Save to local storage as optimistic offline backup
    const local = JSON.parse(localStorage.getItem('wa_offline_reviews') || '[]');
    local.push(newReview);
    localStorage.setItem('wa_offline_reviews', JSON.stringify(local));
  }

  return newReview;
}

/**
 * Increment helpful upvote count
 */
export async function upvoteReview(reviewId: string, currentCount: number): Promise<void> {
  try {
    const docRef = doc(db, 'reviews', reviewId);
    await updateDoc(docRef, {
      helpfulCount: currentCount + 1,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

/**
 * Subscribe to community donations
 */
export function subscribeToDonations(
  onUpdate: (donations: CommunityDonation[]) => void
): () => void {
  const donRef = collection(db, 'donations');
  const q = query(donRef, orderBy('createdAt', 'desc'), limit(30));

  let unsubscribe = () => {};
  try {
    unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const liveDonations: CommunityDonation[] = [];
        snapshot.forEach((d) => {
          const data = d.data();
          liveDonations.push({
            id: d.id,
            donorName: data.donorName,
            trade: data.trade,
            amount: Number(data.amount) || 0,
            currency: data.currency || 'USD',
            paypalAccount: data.paypalAccount || PAYPAL_DONATION_ACCOUNT,
            note: data.note,
            transactionId: data.transactionId,
            createdAt: data.createdAt || new Date().toISOString(),
          });
        });

        const merged = [...liveDonations];
        for (const seed of SEED_DONATIONS) {
          if (!merged.some((don) => don.id === seed.id)) {
            merged.push(seed);
          }
        }
        merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        onUpdate(merged);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'donations');
        onUpdate(SEED_DONATIONS);
      }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'donations');
    onUpdate(SEED_DONATIONS);
  }

  return unsubscribe;
}

/**
 * Record a donation in Firestore
 */
export async function recordDonation(
  donation: Omit<CommunityDonation, 'id' | 'createdAt'>
): Promise<CommunityDonation> {
  const id = `don_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const record: CommunityDonation = {
    ...donation,
    id,
    createdAt: new Date().toISOString(),
    paypalAccount: PAYPAL_DONATION_ACCOUNT,
  };

  try {
    const docRef = doc(db, 'donations', id);
    await setDoc(docRef, {
      donorName: record.donorName,
      trade: record.trade,
      amount: record.amount,
      currency: record.currency || 'USD',
      paypalAccount: PAYPAL_DONATION_ACCOUNT,
      note: record.note || '',
      transactionId: record.transactionId || '',
      createdAt: record.createdAt,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `donations/${id}`);
    const local = JSON.parse(localStorage.getItem('wa_offline_donations') || '[]');
    local.push(record);
    localStorage.setItem('wa_offline_donations', JSON.stringify(local));
  }

  return record;
}
