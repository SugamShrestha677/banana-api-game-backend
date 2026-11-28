import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from '../drizzle/db';
import { users } from '../drizzle/schema/users';
import { games, answers } from '../drizzle/schema/game';
import { refreshTokens } from '../drizzle/schema/auth';

type ListOptions = {
  search?: string;
  limit?: number;
  offset?: number;
};

export class AdminService {
  /**
   * Paginated list of users with optional search.
   * Excludes password_hash and other sensitive fields from the response.
   */
  static async listUsers({ search = '', limit = 20, offset = 0 }: ListOptions) {
    const term = `%${search.trim()}%`;
    const where = search.trim()
      ? or(ilike(users.username, term), ilike(users.email, term))
      : undefined;

    const rows = await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        role: users.role,
        highScore: users.highScore,
        banned: users.banned,
        bannedAt: users.bannedAt,
        bannedReason: users.bannedReason,
        avatarUrl: users.avatarUrl,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(where)
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ count }] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(users)
      .where(where);

    return { users: rows, total: Number(count) };
  }

  /**
   * Aggregate stats for the admin dashboard header.
   */
  static async getStats() {
    const [{ totalUsers }] = await db
      .select({ totalUsers: sql<number>`COUNT(*)` })
      .from(users);

    const [{ totalGames }] = await db
      .select({ totalGames: sql<number>`COUNT(*)` })
      .from(games);

    const [{ totalAnswers }] = await db
      .select({ totalAnswers: sql<number>`COUNT(*)` })
      .from(answers);

    const [{ totalBanned }] = await db
      .select({ totalBanned: sql<number>`COUNT(*)` })
      .from(users)
      .where(eq(users.banned, true));

    return {
      totalUsers: Number(totalUsers),
      totalGames: Number(totalGames),
      totalAnswers: Number(totalAnswers),
      totalBanned: Number(totalBanned),
    };
  }

  /**
   * Ban or unban a user. Banning also revokes all their refresh tokens
   * so any active sessions are terminated on their next API call.
   *
   * An admin cannot ban themselves — prevents accidental lock-out.
   */
  static async setBanned(
    targetUserId: string,
    adminUserId: string,
    banned: boolean,
    reason?: string
  ) {
    if (targetUserId === adminUserId) {
      throw new Error('You cannot ban or unban yourself');
    }

    const target = await db.query.users.findFirst({
      where: eq(users.id, targetUserId),
      columns: { id: true, role: true },
    });
    if (!target) throw new Error('User not found');

    // Protect the last admin — banning the only remaining admin locks everyone out
    if (banned && target.role === 'admin') {
      const [{ adminCount }] = await db
        .select({ adminCount: sql<number>`COUNT(*)` })
        .from(users)
        .where(and(eq(users.role, 'admin'), eq(users.banned, false)));

      if (Number(adminCount) <= 1) {
        throw new Error('Cannot ban the only active admin');
      }
    }

    await db
      .update(users)
      .set({
        banned,
        bannedAt: banned ? new Date() : null,
        bannedReason: banned ? (reason ?? null) : null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, targetUserId));

    // Revoke all refresh tokens when banning — kills every active session
    if (banned) {
      await db
        .update(refreshTokens)
        .set({ revoked: true })
        .where(eq(refreshTokens.userId, targetUserId));
    }

    return { message: banned ? 'User banned' : 'User unbanned' };
  }

  /**
   * Promote or demote a user. Revokes their refresh tokens so the role
   * change is enforced immediately on the next /auth/refresh call
   * (otherwise their 15-minute access token would still carry the old role).
   */
  static async setRole(
    targetUserId: string,
    adminUserId: string,
    role: 'user' | 'admin'
  ) {
    if (targetUserId === adminUserId) {
      throw new Error('You cannot change your own role');
    }

    const target = await db.query.users.findFirst({
      where: eq(users.id, targetUserId),
      columns: { id: true, role: true },
    });
    if (!target) throw new Error('User not found');

    // Prevent demoting the last admin
    if (target.role === 'admin' && role === 'user') {
      const [{ adminCount }] = await db
        .select({ adminCount: sql<number>`COUNT(*)` })
        .from(users)
        .where(eq(users.role, 'admin'));

      if (Number(adminCount) <= 1) {
        throw new Error('Cannot demote the only remaining admin');
      }
    }

    await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, targetUserId));

    // Force re-login so the new role takes effect
    await db
      .update(refreshTokens)
      .set({ revoked: true })
      .where(eq(refreshTokens.userId, targetUserId));

    return { message: `Role updated to ${role}` };
  }

  /**
   * Delete a user. Cascading FKs handle cleanup:
   *   games, answers, refresh_tokens, user_achievements → all removed via ON DELETE CASCADE.
   */
  static async deleteUser(targetUserId: string, adminUserId: string) {
    if (targetUserId === adminUserId) {
      throw new Error('You cannot delete your own account');
    }

    const target = await db.query.users.findFirst({
      where: eq(users.id, targetUserId),
      columns: { id: true, role: true },
    });
    if (!target) throw new Error('User not found');

    // Prevent deleting the last admin
    if (target.role === 'admin') {
      const [{ adminCount }] = await db
        .select({ adminCount: sql<number>`COUNT(*)` })
        .from(users)
        .where(eq(users.role, 'admin'));

      if (Number(adminCount) <= 1) {
        throw new Error('Cannot delete the only remaining admin');
      }
    }

    await db.delete(users).where(eq(users.id, targetUserId));
    return { message: 'User deleted' };
  }
}
