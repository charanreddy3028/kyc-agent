import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, json, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const sessions = pgTable("sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  learnerId: text("learner_id").notNull(),
  learnerName: text("learner_name").notNull(),
  status: text("status").notNull().default("active"), // active, escalated, ended
  createdAt: timestamp("created_at").defaultNow(),
  endedAt: timestamp("ended_at"),
  contextCaptures: json("context_captures").default("[]"),
  questionCount: text("question_count").default("0"),
});

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull().references(() => sessions.id),
  type: text("type").notNull(), // user, agent, system
  content: text("content").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
  isVoice: boolean("is_voice").default(false),
});

export const contextCaptures = pgTable("context_captures", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull().references(() => sessions.id),
  screenshot: text("screenshot"), // base64 encoded screenshot
  timestamp: timestamp("timestamp").defaultNow(),
  triggerReason: text("trigger_reason").notNull(), // user_question, periodic, escalation
});

export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  timestamp: true,
});

export const insertContextCaptureSchema = createInsertSchema(contextCaptures).omit({
  id: true,
  timestamp: true,
});

export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessions.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertContextCapture = z.infer<typeof insertContextCaptureSchema>;
export type ContextCapture = typeof contextCaptures.$inferSelect;
