import { pgTable, text, serial, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const songs = pgTable("songs", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  artist: text("artist").notNull(),
  albumArt: text("album_art").notNull(),
  releaseDate: text("release_date").notNull(),
  streamCount: integer("stream_count").default(0),
  audioUrl: text("audio_url").notNull(),
  isUpcoming: boolean("is_upcoming").default(false),
  dspLink: text("dsp_link"),
});

export const nfts = pgTable("nfts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url").notNull(),
  price: text("price").notNull(),
  edition: text("edition").notNull(),
  dropDate: text("drop_date"),
});

export const merchandise = pgTable("merchandise", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: text("price").notNull(),
  imageUrl: text("image_url").notNull(),
  category: text("category").notNull(),
});

export const btsContent = pgTable("bts_content", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  url: text("url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
});

export const perks = pgTable("perks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  tier: text("tier").notNull(),
  icon: text("icon").notNull(),
});

export const pitches = pgTable("pitches", {
  id: serial("id").primaryKey(),
  targetName: text("target_name").notNull(),
  targetType: text("target_type").notNull(), // Radio, Playlist, Label, Venue
  content: text("content").notNull(),
  status: text("status").default("draft"),
  createdAt: text("created_at").notNull(),
});

export const insertSongSchema = createInsertSchema(songs).omit({ id: true });
export const insertNftSchema = createInsertSchema(nfts).omit({ id: true });
export const insertMerchandiseSchema = createInsertSchema(merchandise).omit({ id: true });
export const insertBtsSchema = createInsertSchema(btsContent).omit({ id: true });
export const insertPerkSchema = createInsertSchema(perks).omit({ id: true });
export const insertPitchSchema = createInsertSchema(pitches).omit({ id: true });

export type Song = typeof songs.$inferSelect;
export type InsertSong = z.infer<typeof insertSongSchema>;
export type Nft = typeof nfts.$inferSelect;
export type InsertNft = z.infer<typeof insertNftSchema>;
export type Merchandise = typeof merchandise.$inferSelect;
export type InsertMerchandise = z.infer<typeof insertMerchandiseSchema>;
export type BtsContent = typeof btsContent.$inferSelect;
export type InsertBts = z.infer<typeof insertBtsSchema>;
export type Perk = typeof perks.$inferSelect;
export type InsertPerk = z.infer<typeof insertPerkSchema>;
export type Pitch = typeof pitches.$inferSelect;
export type InsertPitch = z.infer<typeof insertPitchSchema>;
