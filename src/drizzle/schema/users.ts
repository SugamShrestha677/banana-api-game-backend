// backend/src/db/schema/users.ts
import { pgTable, integer, uuid, varchar, boolean, timestamp, pgEnum } from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['user', 'admin']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  username: varchar('username', { length: 32 }).notNull().unique(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  // Google OAuth accounts will not have a password
  passwordHash: varchar('password_hash', { length: 255 }),
  googleId: varchar('google_id', { length: 255 }).unique(),
  role: userRoleEnum('role').default('user').notNull(),
  highScore: integer("high_score").notNull().default(0),
  emailVerified: boolean('email_verified').default(false).notNull(),
  avatarUrl: varchar('avatar_url', { length: 512 }),
  // ─── Admin ban system ───────────────────────────────
  banned: boolean('banned').default(false).notNull(),
  bannedAt: timestamp('banned_at', { withTimezone: true }),
  bannedReason: varchar('banned_reason', { length: 255 }),
  
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
