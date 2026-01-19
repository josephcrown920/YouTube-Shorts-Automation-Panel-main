import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const shorts = pgTable("shorts", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  youtubeId: text("youtube_id"),
  title: text("title").notNull(),
  description: text("description"),
  views: integer("views").default(0),
  uploadTime: timestamp("upload_time").defaultNow(),
  status: text("status").notNull().default("pending"), // pending, processing, uploaded, failed
});

export const videoVault = pgTable("video_vault", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull().unique(),
  addedAt: timestamp("added_at").defaultNow(),
  lastPostedAt: timestamp("last_posted_at"),
  postCount: integer("post_count").default(0),
  status: text("status").notNull().default("ready"), // ready, processing, cooldown
});

export const schedulerSettings = pgTable("scheduler_settings", {
  id: serial("id").primaryKey(),
  postsPerDay: integer("posts_per_day").default(6),
  postTimeHour: integer("post_time_hour").default(12), // 24-hour format
  intervalMinutes: integer("interval_minutes").default(60), // minutes between posts
  cooldownDays: integer("cooldown_days").default(30),
  isEnabled: boolean("is_enabled").default(false),
  lastRunAt: timestamp("last_run_at"),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertShortSchema = createInsertSchema(shorts).omit({ id: true });
export const insertVideoVaultSchema = createInsertSchema(videoVault).omit({ id: true });
export const insertSchedulerSettingsSchema = createInsertSchema(schedulerSettings).omit({ id: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Short = typeof shorts.$inferSelect;
export type InsertShort = z.infer<typeof insertShortSchema>;
export type VideoVault = typeof videoVault.$inferSelect;
export type InsertVideoVault = z.infer<typeof insertVideoVaultSchema>;
export type SchedulerSettings = typeof schedulerSettings.$inferSelect;
export type InsertSchedulerSettings = z.infer<typeof insertSchedulerSettingsSchema>;
