import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp, boolean } from 'drizzle-orm/pg-core';

// Define the 'users' table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// Define the 'verifications' table
export const verifications = pgTable('verifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' }), // Nullable for guest scans
  contentType: text('content_type').notNull(), // 'news', 'image', 'video'
  title: text('title').notNull(),
  content: text('content'), // Stores analyzed news text or image description
  mediaUrl: text('media_url'), // Stores base64 or placeholder URLs for visualization
  score: integer('score').notNull(), // Credibility score from 0 (Fake) to 100 (Genuine)
  status: text('status').notNull(), // 'genuine' | 'suspicious' | 'manipulated' | 'fake'
  explanation: text('explanation').notNull(), // AI-generated markdown explanation
  analysisDetails: text('analysis_details'), // Extra JSON-encoded metrics (e.g. AI face boxes, NLP attributes)
  createdAt: timestamp('created_at').defaultNow(),
});

// Define the 'feedback' table
export const feedback = pgTable('feedback', {
  id: serial('id').primaryKey(),
  verificationId: integer('verification_id')
    .references(() => verifications.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' }), // Nullable for guests
  isCorrect: boolean('is_correct').notNull(),
  userNotes: text('user_notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Define relations for 'users'
export const usersRelations = relations(users, ({ many }) => ({
  verifications: many(verifications),
  feedback: many(feedback),
}));

// Define relations for 'verifications'
export const verificationsRelations = relations(verifications, ({ one, many }) => ({
  user: one(users, {
    fields: [verifications.userId],
    references: [users.id],
  }),
  feedbacks: many(feedback),
}));

// Define relations for 'feedback'
export const feedbackRelations = relations(feedback, ({ one }) => ({
  verification: one(verifications, {
    fields: [feedback.verificationId],
    references: [verifications.id],
  }),
  user: one(users, {
    fields: [feedback.userId],
    references: [users.id],
  }),
}));
