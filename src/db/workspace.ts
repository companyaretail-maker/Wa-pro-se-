import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users, workspaceSnapshots } from './schema.ts';
import { getOrCreateUser } from './users.ts';

export async function getUserWorkspaceSnapshot(uid: string) {
  try {
    const rows = await db
      .select({
        id: workspaceSnapshots.id,
        activeJurisdictionId: workspaceSnapshots.activeJurisdictionId,
        workspaceData: workspaceSnapshots.workspaceData,
        updatedAt: workspaceSnapshots.updatedAt,
      })
      .from(workspaceSnapshots)
      .innerJoin(users, eq(workspaceSnapshots.userId, users.id))
      .where(eq(users.uid, uid))
      .limit(1);

    return rows[0] || null;
  } catch (error) {
    console.error('Database query failed in getUserWorkspaceSnapshot:', error);
    throw new Error('Failed to load workspace data. Please try again later.', { cause: error });
  }
}

export async function saveUserWorkspaceSnapshot(
  uid: string,
  email: string,
  displayName: string | null | undefined,
  activeJurisdictionId: string | null | undefined,
  workspaceData: Record<string, unknown>
) {
  try {
    const user = await getOrCreateUser(uid, email, displayName);
    const result = await db
      .insert(workspaceSnapshots)
      .values({
        userId: user.id,
        activeJurisdictionId: activeJurisdictionId || null,
        workspaceData,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: workspaceSnapshots.userId,
        set: {
          activeJurisdictionId: activeJurisdictionId || null,
          workspaceData,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in saveUserWorkspaceSnapshot:', error);
    throw new Error('Failed to save workspace data. Please try again later.', { cause: error });
  }
}
