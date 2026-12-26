import { db } from './index.ts';
import { users, contracts, licenses } from './schema.ts';
import { eq, and, desc } from 'drizzle-orm';

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export async function getUserContracts(uid: string, email: string) {
  try {
    const user = await getOrCreateUser(uid, email);
    const rows = await db
      .select()
      .from(contracts)
      .where(eq(contracts.userId, user.id))
      .orderBy(desc(contracts.id));
    return rows;
  } catch (error) {
    console.error('Database query failed in getUserContracts:', error);
    throw new Error('Failed to load contracts.', { cause: error });
  }
}

export interface UpsertContractInput {
  docId: string;
  title: string;
  counterparty: string;
  stage: string;
  jurisdiction: string;
  effectiveDate: string;
  reviewDeadline: string;
  category: string;
  content: string;
  lastModified: string;
}

export async function saveUserContract(uid: string, email: string, data: UpsertContractInput) {
  try {
    const user = await getOrCreateUser(uid, email);
    const existing = await db
      .select()
      .from(contracts)
      .where(and(eq(contracts.userId, user.id), eq(contracts.docId, data.docId)));

    if (existing.length > 0) {
      const updated = await db
        .update(contracts)
        .set({
          title: data.title,
          counterparty: data.counterparty,
          stage: data.stage,
          jurisdiction: data.jurisdiction,
          effectiveDate: data.effectiveDate,
          reviewDeadline: data.reviewDeadline,
          category: data.category,
          content: data.content,
          lastModified: data.lastModified,
        })
        .where(eq(contracts.id, existing[0].id))
        .returning();
      return updated[0];
    } else {
      const inserted = await db
        .insert(contracts)
        .values({
          userId: user.id,
          docId: data.docId,
          title: data.title,
          counterparty: data.counterparty,
          stage: data.stage,
          jurisdiction: data.jurisdiction,
          effectiveDate: data.effectiveDate,
          reviewDeadline: data.reviewDeadline,
          category: data.category,
          content: data.content,
          lastModified: data.lastModified,
        })
        .returning();
      return inserted[0];
    }
  } catch (error) {
    console.error('Database query failed in saveUserContract:', error);
    throw new Error('Failed to save contract.', { cause: error });
  }
}

export async function deleteUserContract(uid: string, email: string, docId: string) {
  try {
    const user = await getOrCreateUser(uid, email);
    await db
      .delete(contracts)
      .where(and(eq(contracts.userId, user.id), eq(contracts.docId, docId)));
    return { deleted: true };
  } catch (error) {
    console.error('Database query failed in deleteUserContract:', error);
    throw new Error('Failed to delete contract.', { cause: error });
  }
}

export interface CreateLicenseInput {
  orderId: string;
  planId: string;
  planName: string;
  customerType: string;
  organizationName: string;
  billingCycle: string;
  seats: number;
  promoCode: string;
  amountCents: number;
  licenseKey: string;
  platforms: string;
  status: string;
}

export async function getUserLicenses(uid: string, email: string) {
  try {
    const user = await getOrCreateUser(uid, email);
    const rows = await db
      .select()
      .from(licenses)
      .where(eq(licenses.userId, user.id))
      .orderBy(desc(licenses.id));
    return rows;
  } catch (error) {
    console.error('Database query failed in getUserLicenses:', error);
    throw new Error('Failed to load licenses.', { cause: error });
  }
}

export async function createUserLicense(uid: string, email: string, data: CreateLicenseInput) {
  try {
    const user = await getOrCreateUser(uid, email);
    const inserted = await db
      .insert(licenses)
      .values({
        userId: user.id,
        orderId: data.orderId,
        planId: data.planId,
        planName: data.planName,
        customerType: data.customerType,
        organizationName: data.organizationName,
        billingCycle: data.billingCycle,
        seats: data.seats,
        PromoCode: data.promoCode,
        amountCents: data.amountCents,
        licenseKey: data.licenseKey,
        platforms: data.platforms,
        status: data.status,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database query failed in createUserLicense:', error);
    throw new Error('Failed to create license order.', { cause: error });
  }
}
