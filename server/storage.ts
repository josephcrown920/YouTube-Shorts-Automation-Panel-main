import { Short, InsertShort, SchedulerSettings, PitchTarget, InsertPitchTarget, PitchSchedulerSettings, PitchHistory, InsertPitchHistory } from "@shared/schema";
import { shorts, schedulerSettings, pitchTargets, pitchSchedulerSettings, pitchHistory } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  getShorts(): Promise<Short[]>;
  getShort(id: number): Promise<Short | undefined>;
  createShort(short: InsertShort): Promise<Short>;
  updateShortStatus(id: number, status: string, youtubeId?: string): Promise<Short>;
  getSchedulerSettings(): Promise<SchedulerSettings | null>;
  updateSchedulerSettings(settings: Partial<SchedulerSettings>): Promise<SchedulerSettings>;
  getPitchTargets(): Promise<PitchTarget[]>;
  getPitchTarget(id: number): Promise<PitchTarget | undefined>;
  createPitchTarget(target: InsertPitchTarget): Promise<PitchTarget>;
  updatePitchTarget(id: number, updates: Partial<PitchTarget>): Promise<PitchTarget>;
  deletePitchTarget(id: number): Promise<void>;
  getPitchSchedulerSettings(): Promise<PitchSchedulerSettings | null>;
  updatePitchSchedulerSettings(settings: Partial<PitchSchedulerSettings>): Promise<PitchSchedulerSettings>;
  getPitchHistory(targetId: number): Promise<PitchHistory[]>;
  addPitchHistory(entry: InsertPitchHistory): Promise<PitchHistory>;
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

  async getPitchTargets(): Promise<PitchTarget[]> {
    return await db.select().from(pitchTargets).orderBy(pitchTargets.createdAt);
  }

  async getPitchTarget(id: number): Promise<PitchTarget | undefined> {
    const [target] = await db.select().from(pitchTargets).where(eq(pitchTargets.id, id));
    return target || undefined;
  }

  async createPitchTarget(target: InsertPitchTarget): Promise<PitchTarget> {
    const [created] = await db.insert(pitchTargets).values(target).returning();
    return created;
  }

  async updatePitchTarget(id: number, updates: Partial<PitchTarget>): Promise<PitchTarget> {
    const [updated] = await db.update(pitchTargets).set(updates).where(eq(pitchTargets.id, id)).returning();
    if (!updated) throw new Error("Pitch target not found");
    return updated;
  }

  async deletePitchTarget(id: number): Promise<void> {
    await db.delete(pitchTargets).where(eq(pitchTargets.id, id));
  }

  async getPitchSchedulerSettings(): Promise<PitchSchedulerSettings | null> {
    const [settings] = await db.select().from(pitchSchedulerSettings).limit(1);
    return settings || null;
  }

  async updatePitchSchedulerSettings(settings: Partial<PitchSchedulerSettings>): Promise<PitchSchedulerSettings> {
    const existing = await this.getPitchSchedulerSettings();
    if (!existing) {
      const [created] = await db.insert(pitchSchedulerSettings).values({
        pitchesPerDay: settings.pitchesPerDay ?? 5,
        followUpIntervalDays: settings.followUpIntervalDays ?? 7,
        dailyPitchCount: settings.dailyPitchCount ?? 0,
        lastPitchDate: settings.lastPitchDate ?? null,
      }).returning();
      return created;
    }
    const [updated] = await db.update(pitchSchedulerSettings).set(settings).where(eq(pitchSchedulerSettings.id, existing.id)).returning();
    return updated;
  }

  async getPitchHistory(targetId: number): Promise<PitchHistory[]> {
    return await db.select().from(pitchHistory).where(eq(pitchHistory.pitchTargetId, targetId)).orderBy(pitchHistory.createdAt);
  }

  async addPitchHistory(entry: InsertPitchHistory): Promise<PitchHistory> {
    const [created] = await db.insert(pitchHistory).values(entry).returning();
    return created;
  }
}

export const storage = new DatabaseStorage();
