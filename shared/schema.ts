import { pgTable, text, serial, integer, boolean, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const shorts = pgTable("shorts", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  youtubeId: text("youtube_id"),
  title: text("title").notNull(),
  description: text("description"),
  views: integer("views").default(0),
  uploadTime: timestamp("upload_time").defaultNow(),
  status: text("status").notNull().default("pending"),
});

export const videoVault = pgTable("video_vault", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull().unique(),
  addedAt: timestamp("added_at").defaultNow(),
  lastPostedAt: timestamp("last_posted_at"),
  postCount: integer("post_count").default(0),
  status: text("status").notNull().default("ready"),
});

export const schedulerSettings = pgTable("scheduler_settings", {
  id: serial("id").primaryKey(),
  postsPerDay: integer("posts_per_day").default(6),
  postTimeHour: integer("post_time_hour").default(12),
  intervalMinutes: integer("interval_minutes").default(20),
  cooldownDays: integer("cooldown_days").default(30),
  isEnabled: boolean("is_enabled").default(false),
  lastRunAt: timestamp("last_run_at"),
});

export const channelBranding = pgTable("channel_branding", {
  id: serial("id").primaryKey(),
  channelName: text("channel_name").default(""),
  niche: text("niche").default(""),
  tone: text("tone").default("energetic"),
  targetAudience: text("target_audience").default("18-35"),
  keywords: text("keywords").default(""),
  sampleTitles: text("sample_titles").default(""),
  uploadPrivacy: text("upload_privacy").default("private"),
});

export const platformConnections = pgTable("platform_connections", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  platform: text("platform").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  expiresAt: timestamp("expires_at"),
  platformUserId: text("platform_user_id"),
  platformUsername: text("platform_username"),
  connected: boolean("connected").default(false),
  connectedAt: timestamp("connected_at"),
}, (table) => [
  index("idx_platform_connections_user_id").on(table.userId),
]);

export const insertPlatformConnectionSchema = createInsertSchema(platformConnections).omit({ id: true });
export type PlatformConnection = typeof platformConnections.$inferSelect;
export type InsertPlatformConnection = z.infer<typeof insertPlatformConnectionSchema>;

export const insertShortSchema = createInsertSchema(shorts).omit({ id: true });
export const insertVideoVaultSchema = createInsertSchema(videoVault).omit({ id: true });
export const insertSchedulerSettingsSchema = createInsertSchema(schedulerSettings).omit({ id: true });
export const insertChannelBrandingSchema = createInsertSchema(channelBranding).omit({ id: true });

export type Short = typeof shorts.$inferSelect;
export type InsertShort = z.infer<typeof insertShortSchema>;
export type VideoVault = typeof videoVault.$inferSelect;
export type InsertVideoVault = z.infer<typeof insertVideoVaultSchema>;
export type SchedulerSettings = typeof schedulerSettings.$inferSelect;
export type InsertSchedulerSettings = z.infer<typeof insertSchedulerSettingsSchema>;
export type ChannelBranding = typeof channelBranding.$inferSelect;
export type InsertChannelBranding = z.infer<typeof insertChannelBrandingSchema>;
