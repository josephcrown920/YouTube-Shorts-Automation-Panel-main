import { Short, InsertShort, SchedulerSettings } from "@shared/schema";
import { shorts, schedulerSettings } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  getShorts(): Promise<Short[]>;
  getShort(id: number): Promise<Short | undefined>;
  createShort(short: InsertShort): Promise<Short>;
  updateShortStatus(id: number, status: string, youtubeId?: string): Promise<Short>;
  getSchedulerSettings(): Promise<SchedulerSettings | null>;
  updateSchedulerSettings(settings: Partial<SchedulerSettings>): Promise<SchedulerSettings>;
}

export class DatabaseStorage implements IStorage {
  async getShorts(): Promise<Short[]> {
    return await db.select().from(shorts);
  }

  async getShort(id: number): Promise<Short | undefined> {
    const [short] = await db.select().from(shorts).where(eq(shorts.id, id));
    return short || undefined;
  }

  async createShort(short: InsertShort): Promise<Short> {
    const [newShort] = await db.insert(shorts).values(short).returning();
    return newShort;
  }

  async updateShortStatus(id: number, status: string, youtubeId?: string): Promise<Short> {
    const updateData: any = { status };
    if (youtubeId) updateData.youtubeId = youtubeId;
    const [updated] = await db.update(shorts).set(updateData).where(eq(shorts.id, id)).returning();
    if (!updated) throw new Error("Short not found");
    return updated;
  }

  async getSchedulerSettings(): Promise<SchedulerSettings | null> {
    const [settings] = await db.select().from(schedulerSettings).limit(1);
    return settings || null;
  }

  async updateSchedulerSettings(settings: Partial<SchedulerSettings>): Promise<SchedulerSettings> {
    const existing = await this.getSchedulerSettings();
    if (!existing) {
      const [created] = await db.insert(schedulerSettings).values({
        postsPerDay: settings.postsPerDay ?? 3,
        postTimeHour: settings.postTimeHour ?? 12,
        cooldownDays: settings.cooldownDays ?? 30,
        isEnabled: settings.isEnabled ?? false,
      }).returning();
      return created;
    }
    const [updated] = await db.update(schedulerSettings).set(settings).where(eq(schedulerSettings.id, existing.id)).returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
