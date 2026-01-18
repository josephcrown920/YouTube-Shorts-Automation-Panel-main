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

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertShortSchema = createInsertSchema(shorts).omit({ id: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Short = typeof shorts.$inferSelect;
export type InsertShort = z.infer<typeof insertShortSchema>;
