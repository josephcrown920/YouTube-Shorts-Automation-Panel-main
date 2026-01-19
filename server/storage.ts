import { Short, InsertShort, User, InsertUser, SchedulerSettings } from "@shared/schema";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Shorts
  getShorts(): Promise<Short[]>;
  getShort(id: number): Promise<Short | undefined>;
  createShort(short: InsertShort): Promise<Short>;
  updateShortStatus(id: number, status: string, youtubeId?: string): Promise<Short>;

  // Scheduler
  getSchedulerSettings(): Promise<SchedulerSettings | null>;
  updateSchedulerSettings(settings: Partial<SchedulerSettings>): Promise<SchedulerSettings>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private shorts: Map<number, Short>;
  private schedulerSettings: SchedulerSettings | null;
  private currentIds: { [key: string]: number };

  constructor() {
    this.users = new Map();
    this.shorts = new Map();
    this.schedulerSettings = null;
    this.currentIds = { users: 1, shorts: 1 };
    this.seed();
  }

  private seed() {
    this.createShort({
      filename: "sample_performance.mp4",
      title: "OTM Records - NBA Josh Live",
      description: "Behind the scenes of the latest hit production.",
      status: "uploaded",
      youtubeId: "dQw4w9WgXcQ",
      views: 1250,
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((u) => u.username === username);
  }

  async createUser(user: InsertUser): Promise<User> {
    const id = this.currentIds.users++;
    const newUser = { ...user, id };
    this.users.set(id, newUser);
    return newUser;
  }

  async getShorts(): Promise<Short[]> {
    return Array.from(this.shorts.values());
  }

  async getShort(id: number): Promise<Short | undefined> {
    return this.shorts.get(id);
  }

  async createShort(short: InsertShort): Promise<Short> {
    const id = this.currentIds.shorts++;
    const newShort = { 
      ...short, 
      id, 
      views: short.views ?? 0, 
      uploadTime: new Date(),
      status: short.status ?? "pending"
    };
    this.shorts.set(id, newShort as Short);
    return newShort as Short;
  }

  async updateShortStatus(id: number, status: string, youtubeId?: string): Promise<Short> {
    const short = this.shorts.get(id);
    if (!short) throw new Error("Short not found");
    const updated = { ...short, status, youtubeId: youtubeId ?? short.youtubeId };
    this.shorts.set(id, updated);
    return updated;
  }

  async getSchedulerSettings(): Promise<SchedulerSettings | null> {
    return this.schedulerSettings;
  }

  async updateSchedulerSettings(settings: Partial<SchedulerSettings>): Promise<SchedulerSettings> {
    if (!this.schedulerSettings) {
      this.schedulerSettings = {
        id: 1,
        postsPerDay: settings.postsPerDay ?? 3,
        postTimeHour: settings.postTimeHour ?? 12,
        cooldownDays: settings.cooldownDays ?? 30,
        isEnabled: settings.isEnabled ?? false,
        lastRunAt: null
      };
    } else {
      this.schedulerSettings = { ...this.schedulerSettings, ...settings };
    }
    return this.schedulerSettings;
  }
}

export const storage = new MemStorage();
