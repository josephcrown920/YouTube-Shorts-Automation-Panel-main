import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { getShortsData } from "./shorts";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { registerStripeRoutes } from "./stripe";
import { db } from "./db";
import { users, shorts, videoVault, schedulerSettings, channelBranding, platformConnections } from "@shared/schema";
import { eq } from "drizzle-orm";
import path from "path";
import fs from "fs";
import multer from "multer";
import { spawn, ChildProcess } from "child_process";
import { timingSafeEqual } from "node:crypto";

let automationProcess: ChildProcess | null = null;
let automationStatus: "stopped" | "running" | "error" = "stopped";
let automationLogs: string[] = [];
let automationStopRequested = false;
let schedulerProcess: ChildProcess | null = null;
let schedulerStatus: "stopped" | "running" | "error" = "stopped";

function youtubeTokenPath() {
  return process.env.YOUTUBE_TOKEN_FILE || path.resolve(process.cwd(), "automation/token.json");
}

function startAutomationWorker() {
  if (automationProcess && !automationProcess.killed) return;
  automationStopRequested = false;
  automationLogs.push("Starting YouTube upload worker...");
  const child = spawn("python3", ["-u", "automation/youtube_automation.py"], {
    cwd: process.cwd(),
    env: { ...process.env, YOUTUBE_TOKEN_FILE: youtubeTokenPath(), PYTHONUNBUFFERED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  automationProcess = child;
  automationStatus = "running";
  child.stdout?.on("data", data => automationLogs.push(...data.toString().split("\n").filter(Boolean)));
  child.stderr?.on("data", data => automationLogs.push(...data.toString().split("\n").filter(Boolean).map((line: string) => "[ERROR] " + line)));
  child.on("error", error => {
    automationStatus = "error";
    automationLogs.push("[ERROR] Worker failed to start: " + error.message);
  });
  child.on("close", code => {
    if (automationProcess === child) automationProcess = null;
    const wasStopped = automationStopRequested;
    automationStopRequested = false;
    automationStatus = wasStopped || code === 0 ? "stopped" : "error";
    automationLogs.push("Upload worker exited with code " + code);
    if (!wasStopped && schedulerStatus === "running" && fs.existsSync(youtubeTokenPath())) {
      setTimeout(() => {
        if (schedulerStatus === "running" && !automationProcess) startAutomationWorker();
      }, 5000);
    }
  });
}

function startSchedulerDaemon() {
  if (schedulerProcess && !schedulerProcess.killed) return;
  const child = spawn("python3", ["-u", "automation/scheduler.py", "daemon"], {
    cwd: process.cwd(),
    env: { ...process.env, PYTHONUNBUFFERED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  schedulerProcess = child;
  schedulerStatus = "running";
  child.stdout?.on("data", data => console.log("[Scheduler] " + data.toString()));
  child.stderr?.on("data", data => console.error("[Scheduler Error] " + data.toString()));
  child.on("error", error => {
    schedulerStatus = "error";
    console.error("Scheduler failed to start:", error);
  });
  child.on("error", error => {
    schedulerStatus = "error";
    console.error("Scheduler failed:", error);
  });
  child.on("close", code => {
    if (schedulerProcess === child) schedulerProcess = null;
    const wasStopped = schedulerStatus === "stopped";
    if (!wasStopped) schedulerStatus = code === 0 ? "stopped" : "error";
    console.log("Scheduler exited with code", code);
    if (!wasStopped && code !== 0) {
      setTimeout(async () => {
        try {
          const saved = await db.select().from(schedulerSettings).limit(1);
          if (saved[0]?.isEnabled && fs.existsSync(youtubeTokenPath()) && !schedulerProcess) startSchedulerDaemon();
        } catch (error) {
          console.error("Could not restart scheduler:", error);
        }
      }, 5000);
    }
  });
}

function stopSchedulerDaemon() {
  schedulerStatus = "stopped";
  if (schedulerProcess && !schedulerProcess.killed) schedulerProcess.kill("SIGTERM");
}
interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req: Request, _file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
      const uploadDir = path.resolve(process.cwd(), "Raw_Videos");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: (_req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
      cb(null, `${Date.now()}-${file.originalname}`);
    }
  })
});

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);
  registerStripeRoutes(app);

  // Resume scheduled workers after a restart when scheduling was explicitly enabled.
  try {
    const saved = await db.select().from(schedulerSettings).limit(1);
    if (saved[0]?.isEnabled && fs.existsSync(youtubeTokenPath())) {
      startSchedulerDaemon();
      startAutomationWorker();
    }
  } catch (error) {
    console.error("Could not resume scheduled Shorts workers:", error);
  }

  // Private, read-only status surface for Aurora Dot. Publishing controls are intentionally excluded.
  app.get("/api/dot/status", async (req, res) => {
    const expected = process.env.DOT_INTEGRATION_TOKEN || "";
    const authorization = req.headers.authorization || "";
    const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const a = Buffer.from(supplied);
    const b = Buffer.from(expected);
    if (!expected || a.length !== b.length || !timingSafeEqual(a, b)) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    try {
      const saved = await db.select().from(schedulerSettings).limit(1);
      const rawVideosDir = path.resolve(process.cwd(), "Raw_Videos");
      const queueCount = fs.existsSync(rawVideosDir)
        ? fs.readdirSync(rawVideosDir).filter(name => /\\.(mp4|mov|avi|mkv)$/i.test(name) && fs.statSync(path.join(rawVideosDir, name)).isFile() && fs.statSync(path.join(rawVideosDir, name)).size > 0).length
        : 0;
      return res.json({
        service: "youtube-shorts-automation",
        connected: true,
        youtubeTokenConfigured: fs.existsSync(youtubeTokenPath()),
        automationStatus,
        schedulerStatus,
        schedulerEnabled: Boolean(saved[0]?.isEnabled),
        queueCount,
        checkedAt: new Date().toISOString(),
      });
    } catch {
      return res.status(503).json({ error: "Shorts status is temporarily unavailable." });
    }
  });

  // Mobile Upload Endpoint
  app.post("/api/upload", upload.single("video"), (req: MulterRequest, res: Response) => {
    if (!req.file) {
      return res.status(400).json({ message: "No video file provided" });
    }
    console.log(`[Upload] Received video from mobile: ${req.file.filename}`);
    res.json({ 
      message: "Video uploaded successfully to Raw_Videos", 
      filename: req.file.filename 
    });
  });

  app.get("/api/shorts", async (_req, res) => {
    try {
      const csvRecords = getShortsData();
      for (const item of csvRecords) {
        if (!item.youtube_id) continue;
        const [existing] = await db.select().from(shorts).where(eq(shorts.youtubeId, item.youtube_id)).limit(1);
        if (existing) {
          await db.update(shorts).set({
            title: item.title || existing.title,
            views: item.views || 0,
            status: "uploaded",
          }).where(eq(shorts.id, existing.id));
        } else {
          await storage.createShort({
            filename: item.filename,
            youtubeId: item.youtube_id,
            title: item.title || "Untitled",
            views: item.views || 0,
            uploadTime: item.upload_time ? new Date(item.upload_time) : new Date(),
            status: "uploaded",
          });
        }
      }
      const records = await storage.getShorts();
      const metricsById = new Map(csvRecords.map(item => [item.youtube_id, item]));
      res.json(records.map(record => {
        const metrics = metricsById.get(record.youtubeId || "");
        return {
          ...record,
          views: record.views ?? metrics?.views ?? 0,
          likes: metrics?.likes ?? 0,
          comments: metrics?.comments ?? 0,
        };
      }));
    } catch (error) {
      console.error("Failed to load Shorts history:", error);
      res.status(500).json({ message: "Failed to load Shorts history" });
    }
  });

  // Get video queue (pending files in Raw_Videos)
  app.get("/api/queue", (_req, res) => {
    const rawVideosDir = path.resolve(process.cwd(), "Raw_Videos");
    try {
      const files = fs.readdirSync(rawVideosDir)
        .filter(f => /\.(mp4|mov|avi|mkv)$/i.test(f))
        .map(filename => {
          const filePath = path.join(rawVideosDir, filename);
          const stats = fs.statSync(filePath);
          return {
            filename,
            size: stats.size,
            createdAt: stats.birthtime,
            status: stats.size === 0 ? "invalid" : "pending"
          };
        })
        .filter(f => f.size > 0); // Exclude empty files
      res.json(files);
    } catch (error) {
      res.json([]);
    }
  });

  // Get automation status
  app.get("/api/automation/status", (_req, res) => {
    res.json({
      status: automationStatus,
      schedulerStatus,
      logs: automationLogs.slice(-50),
      pid: automationProcess?.pid || null,
      schedulerPid: schedulerProcess?.pid || null
    });
  });

  // Start automation
  app.post("/api/automation/start", (_req, res) => {
    if (automationProcess && automationStatus === "running") {
      return res.status(400).json({ message: "Automation is already running" });
    }
    if (!fs.existsSync(youtubeTokenPath())) {
      return res.status(400).json({ message: "Connect YouTube before starting the upload worker." });
    }
    try {
      startAutomationWorker();
      res.json({ message: "Automation started", pid: automationProcess?.pid || null });
    } catch (error) {
      automationStatus = "error";
      res.status(500).json({ message: "Failed to start automation" });
    }
  });

  app.post("/api/ai/preview", async (req, res) => {
    const { filename } = req.body;
    const videoName = filename || "sample_video.mp4";
    
    try {
      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI();
      
      const brandingRows = await db.select().from(channelBranding).limit(1);
      const branding = brandingRows[0];
      
      let brandingContext = "";
      if (branding) {
        const parts = [];
        if (branding.channelName) parts.push(`Channel: "${branding.channelName}"`);
        if (branding.niche) parts.push(`Niche: ${branding.niche}`);
        if (branding.tone) parts.push(`Tone: ${branding.tone}`);
        if (branding.targetAudience) parts.push(`Target audience: ${branding.targetAudience}`);
        if (branding.keywords) parts.push(`Brand keywords: ${branding.keywords}`);
        if (branding.sampleTitles) parts.push(`Example titles the channel uses for reference:\n${branding.sampleTitles}`);
        if (parts.length > 0) {
          brandingContext = `\n\nChannel Branding (match this style closely):\n${parts.join("\n")}`;
        }
      }
      
      const prompt = `You are an elite YouTube Shorts SEO strategist and viral content expert with deep knowledge of the YouTube algorithm. Your goal is to MAXIMIZE views, impressions, and click-through rate (CTR).

The video file is named: "${videoName}"${brandingContext}

TITLE RULES (critical for CTR and impressions):
- Start with a POWER HOOK: "Wait for it...", "Nobody expected this", "This changes everything", "POV:", "When you..."
- Use CURIOSITY GAPS that force clicks: partial reveals, cliffhangers, shocking statements
- Include 1-2 HIGH-VOLUME search keywords naturally (think what millions of people search for)
- Use CAPS strategically on 1-2 words for emphasis (e.g., "This is INSANE")
- Keep under 50 characters for mobile optimization (shorter = higher CTR)
- Never use clickbait that doesn't deliver — YouTube penalizes misleading titles
- Use numbers when possible ("3 seconds in...", "Watch until 0:45")

DESCRIPTION RULES (critical for SEO discoverability):
- First line: Compelling hook that expands on the title (this shows in search results)
- Second line: Include 3-5 relevant LONG-TAIL keywords naturally in a sentence
- Third line: Strong call to action ("Follow for more", "Save this for later")
- Include 8-12 strategic hashtags organized by reach:
  * 3-4 MEGA hashtags (1M+ posts): #shorts #viral #trending #fyp
  * 3-4 NICHE hashtags specific to the content category
  * 2-4 MICRO hashtags (under 100K posts) for targeted discovery
- Add the most important searchable keyword phrase as the very last line

Respond in this exact JSON format:
{
  "title": "Your viral title here (max 50 chars, power hook + curiosity gap)",
  "description": "Full SEO-optimized description with hashtag strategy (max 500 chars)"
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });
      
      const content = response.choices[0]?.message?.content || '{}';
      const result = JSON.parse(content);
      
      res.json({
        success: true,
        filename: videoName,
        title: result.title || "Epic Moment You Can't Miss!",
        description: result.description || "Watch until the end! #shorts #viral #fyp"
      });
    } catch (error: any) {
      // Return demo content if API fails
      res.json({
        success: true,
        filename: videoName,
        title: "Unbelievable Transformation in 60 Seconds!",
        description: "You won't believe what happens next! This is absolutely incredible. Watch until the end for the best part! #shorts #viral #fyp #trending #mustwatch",
        demo: true
      });
    }
  });

  // Stop automation
  app.post("/api/automation/stop", async (_req, res) => {
    try {
      stopSchedulerDaemon();
      await db.update(schedulerSettings).set({ isEnabled: false });
      automationStopRequested = true;
      if (automationProcess && !automationProcess.killed) automationProcess.kill("SIGTERM");
      automationStatus = "stopped";
      automationLogs.push("Automation and scheduler stopped by user");
      res.json({ message: "Automation and scheduler stopped" });
    } catch (error) {
      res.status(500).json({ message: "Failed to stop automation" });
    }
  });

  // Sync CSV to database
  app.post("/api/sync", async (_req, res) => {
    const csvPath = path.resolve(process.cwd(), "AI_Processed/Metadata_CSV/shorts_data.csv");
    try {
      if (!fs.existsSync(csvPath)) {
        return res.json({ message: "No CSV file found", synced: 0 });
      }

      let synced = 0;
      for (const item of getShortsData()) {
        if (!item.youtube_id) continue;
        const [existing] = await db.select().from(shorts).where(eq(shorts.youtubeId, item.youtube_id)).limit(1);
        if (existing) {
          await db.update(shorts).set({
            title: item.title || existing.title,
            views: item.views || 0,
            status: "uploaded",
          }).where(eq(shorts.id, existing.id));
        } else {
          await storage.createShort({
            filename: item.filename,
            youtubeId: item.youtube_id,
            title: item.title || "Untitled",
            views: item.views || 0,
            uploadTime: item.upload_time ? new Date(item.upload_time) : new Date(),
            status: "uploaded",
          });
          synced++;
        }
      }
      res.json({ message: `Synced ${synced} new Shorts from CSV`, synced });
    } catch (error) {
      res.status(500).json({ message: "Failed to sync CSV" });
    }
  });

  app.post("/api/contact", isAuthenticated, async (req: any, res: Response) => {
    const { subject, message } = req.body;
    if (!subject || !message) {
      return res.status(400).json({ message: "Subject and message are required" });
    }
    const userId = req.user.claims.sub;
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    console.log(`[Contact] From: ${user?.email || userId} | Subject: ${subject} | Message: ${message}`);
    res.json({ success: true });
  });

  app.post("/api/ai/chat", async (req, res) => {
    const { message, history } = req.body;
    if (!message) return res.status(400).json({ message: "Message is required" });

    try {
      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI();

      const systemPrompt = `You are the AI assistant for "NBA's YouTube Shorts Automation" - a SaaS platform that helps users automate YouTube Shorts uploads with AI-generated titles, descriptions, and scheduling.

Your role:
- Help users understand how to use the platform
- Answer questions about features: video uploading, AI captions, scheduling, analytics, subscription plans
- Provide moderation and content guidance for YouTube Shorts
- Troubleshoot common issues
- Be friendly, concise, and helpful
- Keep answers short (2-4 sentences max unless they need detailed steps)

Key platform features:
- Upload videos to Raw_Videos folder for automatic processing
- AI generates SEO-optimized titles and descriptions
- Videos are trimmed to 60 seconds for Shorts format
- Scheduling system with cooldown management
- Video Vault for storing and rotating content
- YouTube Analytics dashboard
- $5/month subscription with 30-minute free trial
- Contact support via the Contact Us page

If users ask about something unrelated to the platform, politely redirect them to platform-related topics.`;

      const chatHistory = (history || []).slice(-10).map((m: { role: string; content: string }) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          ...chatHistory,
          { role: "user", content: message },
        ],
        max_tokens: 300,
      });

      const reply = response.choices[0]?.message?.content || "I'm not sure how to help with that. Could you rephrase?";
      res.json({ reply });
    } catch (error: any) {
      console.error("AI chat error:", error);
      res.json({
        reply: "I'm having trouble connecting right now. You can reach us directly via the Contact Us page or email josephcrown920@gmail.com."
      });
    }
  });

  app.post("/api/greeting", isAuthenticated, async (req: any, res: Response) => {
    const user = req.user;
    const userName = user?.firstName || user?.email?.split("@")[0] || req.body.userName;
    const isReturning = req.body.isReturning;
    try {
      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI();

      const prompt = isReturning
        ? `Generate a short, warm, personalized welcome-back greeting for a returning user named "${userName || "there"}" on "NBA's YouTube Shorts Automation" platform. Reference their continued content creation journey. Keep it to 1-2 sentences, be energetic and motivating. Don't use emojis.`
        : `Generate a short, exciting welcome greeting for a brand new user named "${userName || "there"}" who just joined "NBA's YouTube Shorts Automation" platform. Make them feel excited about automating their YouTube Shorts. Keep it to 1-2 sentences, be energetic and encouraging. Don't use emojis.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are a friendly, energetic assistant for a YouTube Shorts automation platform. Keep greetings concise, warm, and motivating. Never use emojis." },
          { role: "user", content: prompt },
        ],
        max_tokens: 100,
      });

      const greeting = response.choices[0]?.message?.content || (isReturning
        ? `Welcome back, ${userName || "there"}! Ready to create more amazing Shorts?`
        : `Welcome to NBA's YouTube Shorts Automation, ${userName || "there"}! Let's start creating viral content.`);

      res.json({ greeting });
    } catch (error: any) {
      console.error("Greeting AI error:", error);
      const fallback = isReturning
        ? `Welcome back, ${userName || "there"}! Great to see you again.`
        : `Welcome to NBA's YouTube Shorts Automation, ${userName || "there"}! Let's get started.`;
      res.json({ greeting: fallback });
    }
  });

  // Dashboard stats
  app.get("/api/stats", async (_req, res) => {
    const shorts = await storage.getShorts();
    const rawVideosDir = path.resolve(process.cwd(), "Raw_Videos");
    
    let pendingCount = 0;
    try {
      const files = fs.readdirSync(rawVideosDir)
        .filter(f => /\.(mp4|mov|avi|mkv)$/i.test(f));
      for (const file of files) {
        const stats = fs.statSync(path.join(rawVideosDir, file));
        if (stats.size > 0) pendingCount++;
      }
    } catch (e) {}

    const uploaded = shorts.filter(s => s.status === "uploaded").length;
    const failed = shorts.filter(s => s.status === "failed").length;
    const totalViews = shorts.reduce((sum, s) => sum + (s.views || 0), 0);

    res.json({
      pending: pendingCount,
      uploaded,
      failed,
      totalViews,
      automationStatus
    });
  });

  // Video Vault endpoints - syncs filesystem with database for cooldown tracking
  app.get("/api/vault", async (_req, res) => {
    const vaultDir = path.resolve(process.cwd(), "Video_Vault");
    try {
      if (!fs.existsSync(vaultDir)) {
        fs.mkdirSync(vaultDir, { recursive: true });
      }
      
      const files = fs.readdirSync(vaultDir)
        .filter(f => /\.(mp4|mov|avi|mkv)$/i.test(f))
        .map(filename => {
          const filePath = path.join(vaultDir, filename);
          const stats = fs.statSync(filePath);
          return {
            filename,
            size: stats.size,
            addedAt: stats.birthtime
          };
        })
        .filter(f => f.size > 0);
      
      // Sync files to database for scheduler tracking
      try {
        for (const file of files) {
          await db.insert(videoVault)
            .values({ filename: file.filename, status: "ready" })
            .onConflictDoNothing();
        }
      } catch (dbError) {
        console.error("Failed to sync vault to DB:", dbError);
      }
      
      res.json(files);
    } catch (error) {
      res.json([]);
    }
  });

  // Upload to vault
  const vaultUpload = multer({
    storage: multer.diskStorage({
      destination: (_req: Request, _file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
        const vaultDir = path.resolve(process.cwd(), "Video_Vault");
        if (!fs.existsSync(vaultDir)) {
          fs.mkdirSync(vaultDir, { recursive: true });
        }
        cb(null, vaultDir);
      },
      filename: (_req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
        cb(null, `${Date.now()}-${file.originalname}`);
      }
    })
  });

  app.post("/api/vault/upload", vaultUpload.single("video"), (req: MulterRequest, res: Response) => {
    if (!req.file) {
      return res.status(400).json({ message: "No video file provided" });
    }
    console.log(`[Vault] Added video to vault: ${req.file.filename}`);
    res.json({ 
      message: "Video added to vault", 
      filename: req.file.filename 
    });
  });

  app.delete("/api/vault/:filename", (req, res) => {
    const { filename } = req.params;
    const vaultDir = path.resolve(process.cwd(), "Video_Vault");
    const filePath = path.join(vaultDir, filename);
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        res.json({ success: true, message: "Video removed from vault" });
      } else {
        res.status(404).json({ message: "File not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to delete file" });
    }
  });

  app.post("/api/vault/send-to-queue/:filename", (req, res) => {
    const { filename } = req.params;
    const vaultDir = path.resolve(process.cwd(), "Video_Vault");
    const rawDir = path.resolve(process.cwd(), "Raw_Videos");
    const src = path.join(vaultDir, filename);
    const dest = path.join(rawDir, filename);
    try {
      if (!fs.existsSync(src)) {
        return res.status(404).json({ message: "File not found in vault" });
      }
      if (!fs.existsSync(rawDir)) fs.mkdirSync(rawDir, { recursive: true });
      fs.copyFileSync(src, dest);
      res.json({ success: true, message: "Video sent to automation queue" });
    } catch (error) {
      res.status(500).json({ message: "Failed to send video to queue" });
    }
  });

  // Scheduler settings - uses database directly for Python scheduler compatibility
  app.get("/api/scheduler/settings", async (_req, res) => {
    try {
      const settings = await db.select().from(schedulerSettings).limit(1);
      
      if (settings.length === 0) {
        // Create default settings if none exist
        const defaults = {
          postsPerDay: 3,
          postTimeHour: 12,
          intervalMinutes: 20,
          cooldownDays: 30,
          isEnabled: false
        };
        await db.insert(schedulerSettings).values(defaults);
        res.json(defaults);
      } else {
        res.json(settings[0]);
      }
    } catch (error) {
      res.json({
        postsPerDay: 3,
        postTimeHour: 12,
        intervalMinutes: 20,
        cooldownDays: 30,
        isEnabled: false
      });
    }
  });

  app.post("/api/scheduler/settings", async (req, res) => {
    try {
      const { postsPerDay, postTimeHour, intervalMinutes, cooldownDays, isEnabled } = req.body;
      const enabled = isEnabled === true;
      if (enabled && !fs.existsSync(youtubeTokenPath())) {
        return res.status(400).json({ message: "Connect YouTube before enabling automatic posting." });
      }
      const values = {
        postsPerDay: Math.max(1, Math.min(50, Number(postsPerDay ?? 3))),
        postTimeHour: Math.max(0, Math.min(23, Number(postTimeHour ?? 12))),
        intervalMinutes: Math.max(20, Math.min(1440, Number(intervalMinutes ?? 20))),
        cooldownDays: Math.max(1, Math.min(365, Number(cooldownDays ?? 30))),
        isEnabled: enabled,
      };
      const existing = await db.select().from(schedulerSettings).limit(1);
      if (existing.length === 0) {
        await db.insert(schedulerSettings).values(values);
      } else {
        await db.update(schedulerSettings).set(values).where(eq(schedulerSettings.id, existing[0].id));
      }
      if (enabled) {
        startSchedulerDaemon();
        startAutomationWorker();
      } else {
        stopSchedulerDaemon();
      }
      res.json({ message: "Settings updated", schedulerStatus: enabled ? "running" : "stopped" });
    } catch (error) {
      console.error("Failed to update scheduler settings:", error);
      res.status(500).json({ message: "Failed to update settings" });
    }
  });

  app.post("/api/analytics/suggestions", async (_req, res) => {
    try {
      const shorts = await storage.getShorts();
      const uploaded = shorts.filter(s => s.status === "uploaded");
      const totalViews = uploaded.reduce((sum, s) => sum + (s.views || 0), 0);
      const totalVideos = uploaded.length;
      const avgViews = totalVideos > 0 ? Math.round(totalViews / totalVideos) : 0;

      const topVideos = [...uploaded].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);
      const lowVideos = [...uploaded].sort((a, b) => (a.views || 0) - (b.views || 0)).slice(0, 5);

      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI();

      const prompt = `You are a YouTube Shorts growth strategist. Analyze this channel's performance data and give 5 specific, actionable content improvement tips.

Channel Stats:
- Total videos: ${totalVideos}
- Total views: ${totalViews.toLocaleString()}
- Average views per video: ${avgViews.toLocaleString()}

Top performing videos:
${topVideos.map(v => `- "${v.title}" (${(v.views || 0).toLocaleString()} views)`).join("\n") || "No data yet"}

Lowest performing videos:
${lowVideos.map(v => `- "${v.title}" (${(v.views || 0).toLocaleString()} views)`).join("\n") || "No data yet"}

Give exactly 5 tips. Each tip should be a JSON object with "title" (short 3-6 word headline) and "detail" (1-2 sentence actionable advice). Return a JSON array.
Format: [{"title":"...","detail":"..."},...]`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        max_tokens: 500,
      });

      const content = response.choices[0]?.message?.content || "{}";
      const parsed = JSON.parse(content);
      const tips = Array.isArray(parsed) ? parsed : parsed.tips || parsed.suggestions || [];

      res.json({ tips });
    } catch (error: any) {
      console.error("Suggestions error:", error);
      res.json({
        tips: [
          { title: "Upload Consistently", detail: "Post at least 1-3 Shorts daily to build momentum with the YouTube algorithm." },
          { title: "Hook in First 2 Seconds", detail: "Start with a bold visual or question to stop viewers from scrolling past." },
          { title: "Use Trending Audio", detail: "Check YouTube's trending page for popular sounds and music to boost discoverability." },
          { title: "Optimize Your Titles", detail: "Keep titles under 40 characters with power words like 'Insane', 'Secret', or 'Must See'." },
          { title: "Engage With Comments", detail: "Reply to comments within the first hour to signal engagement to the algorithm." },
        ]
      });
    }
  });

  app.get("/api/youtube/status", (_req, res) => {
    const tokenPath = youtubeTokenPath();
    const hasToken = fs.existsSync(tokenPath);
    const hasClientSecrets = !!process.env.GOOGLE_CREDENTIALS_JSON;
    
    let channelInfo = null;
    if (hasToken) {
      try {
        const creds = JSON.parse(fs.readFileSync(tokenPath, "utf-8"));
        channelInfo = {
          connected: true,
          expiresAt: creds.expiry || null
        };
      } catch (e) {
        channelInfo = { connected: false, expiresAt: null };
      }
    }
    
    res.json({
      connected: hasToken,
      hasClientSecrets,
      channelInfo
    });
  });

  app.post("/api/youtube/connect", (req, res) => {
    try {
      const secretData = process.env.GOOGLE_CREDENTIALS_JSON;
      if (!secretData) {
        return res.status(400).json({ message: "GOOGLE_CREDENTIALS_JSON not set" });
      }

      const credentials = JSON.parse(secretData);
      const clientId = credentials.installed?.client_id || credentials.web?.client_id;
      const redirectUri = credentials.installed?.redirect_uris?.[0] || credentials.web?.redirect_uris?.[0] || "urn:ietf:wg:oauth:2.0:oob";

      const scopes = [
        "https://www.googleapis.com/auth/youtube.upload",
        "https://www.googleapis.com/auth/youtube.force-ssl",
        "https://www.googleapis.com/auth/youtube.readonly"
      ];

      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${encodeURIComponent(clientId)}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&response_type=code` +
        `&scope=${encodeURIComponent(scopes.join(" "))}` +
        `&access_type=offline` +
        `&prompt=consent`;

      res.json({ authUrl, redirectUri });
    } catch (error: any) {
      console.error("YouTube connect error:", error);
      res.status(500).json({ message: "Failed to generate auth URL" });
    }
  });

  app.post("/api/youtube/callback", async (req, res) => {
    try {
      const { code } = req.body;
      if (!code) return res.status(400).json({ message: "Authorization code required" });

      const secretData = process.env.GOOGLE_CREDENTIALS_JSON;
      if (!secretData) return res.status(400).json({ message: "GOOGLE_CREDENTIALS_JSON not set" });

      const credentials = JSON.parse(secretData);
      const clientId = credentials.installed?.client_id || credentials.web?.client_id;
      const clientSecret = credentials.installed?.client_secret || credentials.web?.client_secret;
      const redirectUri = credentials.installed?.redirect_uris?.[0] || credentials.web?.redirect_uris?.[0] || "urn:ietf:wg:oauth:2.0:oob";

      const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });

      const tokenData = await tokenResponse.json();
      if (tokenData.error) {
        return res.status(400).json({ message: `OAuth error: ${tokenData.error_description || tokenData.error}` });
      }

      const tokenPath = youtubeTokenPath();
      const tokenContent = {
        token: tokenData.access_token,
        refresh_token: tokenData.refresh_token,
        token_uri: "https://oauth2.googleapis.com/token",
        client_id: clientId,
        client_secret: clientSecret,
        scopes: [
          "https://www.googleapis.com/auth/youtube.upload",
          "https://www.googleapis.com/auth/youtube.force-ssl",
          "https://www.googleapis.com/auth/youtube.readonly"
        ],
        expiry: new Date(Date.now() + (tokenData.expires_in * 1000)).toISOString(),
      };

      fs.mkdirSync(path.dirname(tokenPath), { recursive: true });
      fs.writeFileSync(tokenPath, JSON.stringify(tokenContent, null, 2), { mode: 0o600 });

      const schedulerSettingsRows = await db.select().from(schedulerSettings).limit(1);
      if (automationProcess && !automationProcess.killed) {
        const previousWorker = automationProcess;
        automationStopRequested = true;
        previousWorker.once("close", () => {
          automationStopRequested = false;
          startAutomationWorker();
        });
        previousWorker.kill("SIGTERM");
      } else if (schedulerSettingsRows[0]?.isEnabled) {
        startAutomationWorker();
      }
      res.json({ success: true, message: "YouTube account connected successfully" });
    } catch (error: any) {
      console.error("YouTube callback error:", error);
      res.status(500).json({ message: "Failed to exchange authorization code" });
    }
  });

  app.post("/api/youtube/disconnect", async (_req, res) => {
    const tokenPath = youtubeTokenPath();
    if (fs.existsSync(tokenPath)) fs.unlinkSync(tokenPath);
    stopSchedulerDaemon();
    await db.update(schedulerSettings).set({ isEnabled: false });
    automationStopRequested = true;
    if (automationProcess && !automationProcess.killed) automationProcess.kill("SIGTERM");
    res.json({ success: true, message: "YouTube account disconnected and workers stopped" });
  });

  // YouTube Analytics - fetch from database
  app.get("/api/youtube/analytics", async (_req, res) => {
    try {
      const shorts = await storage.getShorts();
      const uploaded = shorts.filter(s => s.status === "uploaded");
      
      const totalViews = uploaded.reduce((sum, s) => sum + (s.views || 0), 0);
      const totalVideos = uploaded.length;
      
      // Group by date for chart
      const viewsByDate: Record<string, number> = {};
      uploaded.forEach(s => {
        if (s.uploadTime) {
          const date = new Date(s.uploadTime).toLocaleDateString();
          viewsByDate[date] = (viewsByDate[date] || 0) + (s.views || 0);
        }
      });
      
      res.json({
        totalViews,
        totalVideos,
        averageViews: totalVideos > 0 ? Math.round(totalViews / totalVideos) : 0,
        viewsByDate: Object.entries(viewsByDate).map(([date, views]) => ({ date, views })),
        recentUploads: uploaded.slice(-10).reverse()
      });
    } catch (error) {
      res.json({ totalViews: 0, totalVideos: 0, averageViews: 0, viewsByDate: [], recentUploads: [] });
    }
  });

  // Run scheduler manually
  app.get("/api/scheduler/status", (_req, res) => {
    res.json({ status: schedulerStatus, pid: schedulerProcess?.pid || null });
  });

  app.post("/api/scheduler/run", (_req, res) => {
    const schedulerProcess = spawn("python3", ["-u", "automation/scheduler.py", "post"], {
      cwd: process.cwd(),
      env: { ...process.env, PYTHONUNBUFFERED: "1" }
    });
    
    let output = "";
    schedulerProcess.stdout?.on("data", (data) => {
      output += data.toString();
    });
    schedulerProcess.stderr?.on("data", (data) => {
      output += data.toString();
    });
    
    schedulerProcess.on("close", (code) => {
      res.json({ message: "Scheduler run complete", output, exitCode: code });
    });
  });

  app.get("/api/branding", async (_req, res) => {
    try {
      const rows = await db.select().from(channelBranding).limit(1);
      if (rows.length === 0) {
        const [newRow] = await db.insert(channelBranding).values({}).returning();
        return res.json(newRow);
      }
      res.json(rows[0]);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch branding" });
    }
  });

  app.put("/api/branding", async (req, res) => {
    try {
      const { channelName, niche, tone, targetAudience, keywords, sampleTitles, uploadPrivacy } = req.body;
      const rows = await db.select().from(channelBranding).limit(1);
      if (rows.length === 0) {
        const [newRow] = await db.insert(channelBranding).values({
          channelName, niche, tone, targetAudience, keywords, sampleTitles, uploadPrivacy
        }).returning();
        return res.json(newRow);
      }
      const [updated] = await db.update(channelBranding)
        .set({ channelName, niche, tone, targetAudience, keywords, sampleTitles, uploadPrivacy })
        .where(eq(channelBranding.id, rows[0].id))
        .returning();
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update branding" });
    }
  });

  app.get("/api/platforms", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const connections = await db.select({
        id: platformConnections.id,
        platform: platformConnections.platform,
        platformUsername: platformConnections.platformUsername,
        connected: platformConnections.connected,
        connectedAt: platformConnections.connectedAt,
      }).from(platformConnections).where(eq(platformConnections.userId, userId));
      res.json(connections);
    } catch (error) {
      res.json([]);
    }
  });

  app.post("/api/platforms/connect", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      const adminEmails = (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map(e => e.trim());
      const isOwner = user?.email ? adminEmails.includes(user.email.toLowerCase()) : false;
      if (!isOwner && user?.storiesAddon !== true && user?.storiesAddonStatus !== "active") {
        return res.status(403).json({ message: "Stories add-on required" });
      }

      const { platform, accessToken, platformUsername } = req.body;
      if (!platform || !accessToken) {
        return res.status(400).json({ message: "Platform and access token are required" });
      }

      const validPlatforms = ["instagram", "tiktok", "snapchat", "facebook"];
      if (!validPlatforms.includes(platform)) {
        return res.status(400).json({ message: "Invalid platform" });
      }

      const existing = await db.select().from(platformConnections)
        .where(eq(platformConnections.userId, userId))
        .then(rows => rows.filter(r => r.platform === platform));

      if (existing.length > 0) {
        const [updated] = await db.update(platformConnections)
          .set({
            accessToken,
            platformUsername: platformUsername || null,
            connected: true,
            connectedAt: new Date(),
          })
          .where(eq(platformConnections.id, existing[0].id))
          .returning();
        return res.json({ id: updated.id, platform: updated.platform, platformUsername: updated.platformUsername, connected: updated.connected, connectedAt: updated.connectedAt });
      }

      const [connection] = await db.insert(platformConnections).values({
        userId,
        platform,
        accessToken,
        platformUsername: platformUsername || null,
        connected: true,
        connectedAt: new Date(),
      }).returning();

      res.json({ id: connection.id, platform: connection.platform, platformUsername: connection.platformUsername, connected: connection.connected, connectedAt: connection.connectedAt });
    } catch (error) {
      console.error("Platform connect error:", error);
      res.status(500).json({ message: "Failed to connect platform" });
    }
  });

  app.post("/api/platforms/disconnect", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const { platform } = req.body;
      if (!platform) return res.status(400).json({ message: "Platform is required" });

      const existing = await db.select().from(platformConnections)
        .where(eq(platformConnections.userId, userId))
        .then(rows => rows.filter(r => r.platform === platform));

      if (existing.length > 0) {
        await db.update(platformConnections)
          .set({ connected: false, accessToken: null })
          .where(eq(platformConnections.id, existing[0].id));
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Platform disconnect error:", error);
      res.status(500).json({ message: "Failed to disconnect platform" });
    }
  });

  return httpServer;
}
