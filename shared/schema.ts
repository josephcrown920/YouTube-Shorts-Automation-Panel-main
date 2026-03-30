import { pgTable, text, serial, integer, boolean, timestamp, index, unique } from "drizzle-orm/pg-core";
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
  userId: text("user_id").notNull().default(""),
  channelName: text("channel_name").default(""),
  niche: text("niche").default(""),
  tone: text("tone").default("energetic"),
  targetAudience: text("target_audience").default("18-35"),
  keywords: text("keywords").default(""),
  sampleTitles: text("sample_titles").default(""),
  uploadPrivacy: text("upload_privacy").default("private"),
}, (table) => [
  index("idx_channel_branding_user_id").on(table.userId),
  unique("uq_channel_branding_user_id").on(table.userId),
]);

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

export const crossPostSettings = pgTable("cross_post_settings", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  platform: text("platform").notNull(),
  enabled: boolean("enabled").default(false),
  autoPost: boolean("auto_post").default(false),
  customCaption: boolean("custom_caption").default(false),
  captionTemplate: text("caption_template").default(""),
});

export const crossPostLog = pgTable("cross_post_log", {
  id: serial("id").primaryKey(),
  shortId: integer("short_id"),
  filename: text("filename").notNull(),
  platform: text("platform").notNull(),
  status: text("status").notNull().default("pending"),
  platformPostId: text("platform_post_id"),
  platformUrl: text("platform_url"),
  errorMessage: text("error_message"),
  postedAt: timestamp("posted_at").defaultNow(),
}, (table) => [
  index("idx_cross_post_log_short_id").on(table.shortId),
]);

export const insertPlatformConnectionSchema = createInsertSchema(platformConnections).omit({ id: true });
export type PlatformConnection = typeof platformConnections.$inferSelect;
export type InsertPlatformConnection = z.infer<typeof insertPlatformConnectionSchema>;

export const insertCrossPostSettingsSchema = createInsertSchema(crossPostSettings).omit({ id: true });
export type CrossPostSettings = typeof crossPostSettings.$inferSelect;
export type InsertCrossPostSettings = z.infer<typeof insertCrossPostSettingsSchema>;

export const insertCrossPostLogSchema = createInsertSchema(crossPostLog).omit({ id: true });
export type CrossPostLog = typeof crossPostLog.$inferSelect;
export type InsertCrossPostLog = z.infer<typeof insertCrossPostLogSchema>;

export const affiliateEmailCaptures = pgTable("affiliate_email_captures", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  capturedAt: timestamp("captured_at").defaultNow(),
});

export const insertAffiliateEmailCaptureSchema = createInsertSchema(affiliateEmailCaptures).omit({ id: true, capturedAt: true });
export type AffiliateEmailCapture = typeof affiliateEmailCaptures.$inferSelect;
export type InsertAffiliateEmailCapture = z.infer<typeof insertAffiliateEmailCaptureSchema>;

export const affiliateProducts = pgTable("affiliate_products", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  trackingCode: text("tracking_code").notNull().unique(),
  platform: text("platform").notNull().default("custom"),
  commission: text("commission").default(""),
  description: text("description").default(""),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const affiliateClicks = pgTable("affiliate_clicks", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  clickedAt: timestamp("clicked_at").defaultNow(),
});

export const insertAffiliateProductSchema = createInsertSchema(affiliateProducts).omit({ id: true, createdAt: true });
export type AffiliateProduct = typeof affiliateProducts.$inferSelect;
export type InsertAffiliateProduct = z.infer<typeof insertAffiliateProductSchema>;

export const insertAffiliateClickSchema = createInsertSchema(affiliateClicks).omit({ id: true, clickedAt: true });
export type AffiliateClick = typeof affiliateClicks.$inferSelect;
export type InsertAffiliateClick = z.infer<typeof insertAffiliateClickSchema>;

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
