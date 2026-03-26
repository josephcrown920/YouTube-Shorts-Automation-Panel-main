import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { registerStripeRoutes } from "./stripe";
import { db } from "./db";
import { users, videoVault, schedulerSettings, channelBranding, platformConnections } from "@shared/schema";
import { eq } from "drizzle-orm";
import path from "path";
import fs from "fs";
import fsPromises from "fs/promises";
import crypto from "crypto";
import multer from "multer";
import { spawn, ChildProcess } from "child_process";
import OpenAI from "openai";
import { z } from "zod";
import { PRIMARY_MODEL, FAST_MODEL } from "./config/ai";
export { isAdminMiddleware } from "./middleware/isAdmin";

const MAX_VIDEO_SIZE_BYTES = 500 * 1024 * 1024;

const ALLOWED_VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/x-msvideo",
  "video/x-matroska",
  "video/webm",
  "video/x-flv",
  "video/x-ms-wmv",
];

function videoFileFilter(_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) {
  if (!ALLOWED_VIDEO_MIME_TYPES.includes(file.mimetype)) {
    return cb(new Error("Invalid file type. Only video files are allowed."));
  }
  cb(null, true);
}

const openaiClient = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

function sanitizeFilename(filename: string): string | null {
  const base = path.basename(filename);
  if (base !== filename || filename.includes("..") || /[\/\\]/.test(filename)) {
    return null;
  }
  return base;
}

async function computeFileHash(filePath: string): Promise<string> {
  const hash = crypto.createHash("sha256");
  const stream = fs.createReadStream(filePath);
  return new Promise((resolve, reject) => {
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });
}

async function checkDuplicateHash(contentHash: string): Promise<boolean> {
  const existing = await db.select({ id: videoVault.id })
    .from(videoVault)
    .where(eq(videoVault.contentHash, contentHash))
    .limit(1);
  return existing.length > 0;
}

let automationProcess: ChildProcess | null = null;
let automationStatus: "stopped" | "running" | "error" = "stopped";
let automationLogs: string[] = [];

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
  }),
  fileFilter: videoFileFilter,
  limits: { fileSize: MAX_VIDEO_SIZE_BYTES },
});

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);
  registerStripeRoutes(app);

  // Google domain verification route
  app.get(/^\/google[a-zA-Z0-9_-]+\.html$/, (req: Request, res: Response) => {
    const verificationContent = process.env.GOOGLE_SITE_VERIFICATION;
    if (!verificationContent) {
      return res.status(404).send("Not found");
    }
    res.setHeader("Content-Type", "text/html");
    res.send(verificationContent);
  });

  // OAuth info endpoint for admin dashboard
  app.get("/api/config/oauth-info", (req: Request, res: Response) => {
    const appUrl = process.env.APP_URL || `${req.protocol}://${req.hostname}`;
    const baseUrl = appUrl.replace(/\/$/, "");
    res.json({
      homepageUrl: baseUrl,
      authorizedJsOrigin: baseUrl,
      authorizedRedirectUri: `${baseUrl}/api/callback`,
    });
  });

  app.post("/api/upload", isAuthenticated, (req: MulterRequest, res: Response, next: NextFunction) => {
    upload.single("video")(req, res, async (err: any) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ message: "File too large. Maximum size is 500MB." });
        }
        return res.status(400).json({ message: err.message || "File upload failed." });
      }
      if (!req.file) {
        return res.status(400).json({ message: "No video file provided" });
      }
      try {
        const contentHash = await computeFileHash(req.file.path);
        const isDuplicate = await checkDuplicateHash(contentHash);
        if (isDuplicate) {
          await fsPromises.unlink(req.file.path).catch(() => {});
          return res.status(409).json({ message: "This video has already been uploaded or posted." });
        }
        console.log(`[Upload] Received video: ${req.file.filename}`);
        res.json({
          message: "Video uploaded successfully to Raw_Videos",
          filename: req.file.filename
        });
      } catch (hashErr) {
        console.error("[Upload] Error checking hash:", hashErr);
        res.json({
          message: "Video uploaded successfully to Raw_Videos",
          filename: req.file.filename
        });
      }
    });
  });


  app.get("/api/shorts", isAuthenticated, async (_req, res) => {
    const shorts = await storage.getShorts();
    res.json(shorts);
  });

  app.get("/api/queue", isAuthenticated, async (_req, res) => {
    const rawVideosDir = path.resolve(process.cwd(), "Raw_Videos");
    try {
      const entries = await fsPromises.readdir(rawVideosDir);
      const files = [];
      for (const filename of entries) {
        if (!/\.(mp4|mov|avi|mkv)$/i.test(filename)) continue;
        const filePath = path.join(rawVideosDir, filename);
        const stats = await fsPromises.stat(filePath);
        if (stats.size > 0) {
          files.push({
            filename,
            size: stats.size,
            createdAt: stats.birthtime,
            status: "pending"
          });
        }
      }
      res.json(files);
    } catch (error) {
      res.json([]);
    }
  });

  app.get("/api/automation/status", isAuthenticated, (_req, res) => {
    res.json({
      status: automationStatus,
      logs: automationLogs.slice(-50),
    });
  });

  app.post("/api/automation/start", isAuthenticated, (_req, res) => {
    if (automationProcess && automationStatus === "running") {
      return res.status(400).json({ message: "Automation is already running" });
    }

    try {
      automationLogs = ["Starting automation engine..."];
      automationProcess = spawn("python3", ["-u", "automation/youtube_automation.py"], {
        cwd: process.cwd(),
        env: { ...process.env, PYTHONUNBUFFERED: "1" }
      });

      automationStatus = "running";

      automationProcess.stdout?.on("data", (data) => {
        const lines = data.toString().split("\n").filter((l: string) => l.trim());
        automationLogs.push(...lines);
        if (automationLogs.length > 200) automationLogs = automationLogs.slice(-100);
      });

      automationProcess.stderr?.on("data", (data) => {
        const lines = data.toString().split("\n").filter((l: string) => l.trim());
        automationLogs.push(...lines.map((l: string) => `[ERROR] ${l}`));
      });

      automationProcess.on("close", (code) => {
        automationStatus = code === 0 ? "stopped" : "error";
        automationLogs.push(`Process exited with code ${code}`);
        automationProcess = null;
      });

      res.json({ message: "Automation started", pid: automationProcess.pid });
    } catch (error) {
      automationStatus = "error";
      res.status(500).json({ message: "Failed to start automation" });
    }
  });

  const aiPreviewSchema = z.object({
    filename: z.string().max(255).optional(),
  });

  app.post("/api/ai/preview", isAuthenticated, async (req, res) => {
    const parsed = aiPreviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Invalid request body" });
    }
    const { filename } = parsed.data;
    const videoName = filename || "sample_video.mp4";
    
    try {
      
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

      const response = await openaiClient.chat.completions.create({
        model: PRIMARY_MODEL,
        messages: [
          {
            role: "system",
            content: "You are an elite YouTube Shorts SEO strategist and viral content expert. You understand the YouTube algorithm deeply and produce titles and descriptions engineered to maximize CTR, impressions, and discoverability. Always respond with valid JSON only."
          },
          { role: "user", content: prompt }
        ],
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
      console.error("AI preview error:", error?.message || error);
      res.json({
        success: true,
        filename: videoName,
        title: "Unbelievable Transformation in 60 Seconds!",
        description: "You won't believe what happens next! This is absolutely incredible. Watch until the end for the best part! #shorts #viral #fyp #trending #mustwatch",
        demo: true
      });
    }
  });

  app.post("/api/automation/stop", isAuthenticated, (_req, res) => {
    if (!automationProcess) {
      return res.status(400).json({ message: "No automation process running" });
    }

    try {
      automationProcess.kill("SIGTERM");
      automationStatus = "stopped";
      automationLogs.push("Automation stopped by user");
      res.json({ message: "Automation stopped" });
    } catch (error) {
      res.status(500).json({ message: "Failed to stop automation" });
    }
  });

  app.post("/api/sync", isAuthenticated, async (_req, res) => {
    const csvPath = path.resolve(process.cwd(), "AI_Processed/Metadata_CSV/shorts_data.csv");
    try {
      try {
        await fsPromises.access(csvPath);
      } catch {
        return res.json({ message: "No CSV file found", synced: 0 });
      }

      const content = await fsPromises.readFile(csvPath, "utf-8");
      const lines = content.split("\n").slice(1).filter(l => l.trim()); // Skip header
      let synced = 0;

      for (const line of lines) {
        const [filename, youtubeId, title, views] = line.split(",");
        if (filename && youtubeId) {
          await storage.createShort({
            filename: filename.trim(),
            youtubeId: youtubeId.trim(),
            title: title?.trim() || "Untitled",
            views: parseInt(views) || 0,
            status: "uploaded"
          });
          synced++;
        }
      }

      res.json({ message: `Synced ${synced} shorts from CSV`, synced });
    } catch (error) {
      res.status(500).json({ message: "Failed to sync CSV" });
    }
  });

  const contactSchema = z.object({
    email: z.string().email().max(255).optional(),
    subject: z.string().min(1).max(200),
    message: z.string().min(1).max(5000),
  });

  app.post("/api/contact", async (req: any, res: Response) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Subject and message are required" });
    }
    const { email, subject, message } = parsed.data;
    const senderEmail = email || req.user?.claims?.sub || "anonymous";
    console.log(`[Contact] From: ${senderEmail} | Subject: ${subject} | Message: ${message}`);
    res.json({ success: true });
  });

  const aiChatSchema = z.object({
    message: z.string().min(1).max(2000),
    history: z.array(z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string().max(2000),
    })).max(20).optional(),
  });

  app.post("/api/ai/chat", isAuthenticated, async (req, res) => {
    const parsed = aiChatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Invalid request body" });
    }
    const { message, history } = parsed.data;

    try {

      const systemPrompt = `You are the AI assistant for "YouTube Shorts Automation for Creators" - a SaaS platform that helps users automate YouTube Shorts uploads with AI-generated titles, descriptions, and scheduling.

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

      const response = await openaiClient.chat.completions.create({
        model: FAST_MODEL,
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
      const prompt = isReturning
        ? `Generate a short, warm, personalized welcome-back greeting for a returning user named "${userName || "there"}" on "YouTube Shorts Automation for Creators" platform. Reference their continued content creation journey. Keep it to 1-2 sentences, be energetic and motivating. Don't use emojis.`
        : `Generate a short, exciting welcome greeting for a brand new user named "${userName || "there"}" who just joined "YouTube Shorts Automation for Creators" platform. Make them feel excited about automating their YouTube Shorts. Keep it to 1-2 sentences, be energetic and encouraging. Don't use emojis.`;

      const response = await openaiClient.chat.completions.create({
        model: FAST_MODEL,
        messages: [
          { role: "system", content: "You are a friendly, energetic assistant for a YouTube Shorts automation platform. Keep greetings concise, warm, and motivating. Never use emojis." },
          { role: "user", content: prompt },
        ],
        max_tokens: 100,
      });

      const greeting = response.choices[0]?.message?.content || (isReturning
        ? `Welcome back, ${userName || "there"}! Ready to create more amazing Shorts?`
        : `Welcome to YouTube Shorts Automation for Creators, ${userName || "there"}! Let's start creating viral content.`);

      res.json({ greeting });
    } catch (error: any) {
      console.error("Greeting AI error:", error);
      const fallback = isReturning
        ? `Welcome back, ${userName || "there"}! Great to see you again.`
        : `Welcome to YouTube Shorts Automation for Creators, ${userName || "there"}! Let's get started.`;
      res.json({ greeting: fallback });
    }
  });

  app.get("/api/stats", isAuthenticated, async (_req, res) => {
    const shorts = await storage.getShorts();
    const rawVideosDir = path.resolve(process.cwd(), "Raw_Videos");
    
    let pendingCount = 0;
    try {
      const entries = await fsPromises.readdir(rawVideosDir);
      const videoFiles = entries.filter(f => /\.(mp4|mov|avi|mkv)$/i.test(f));
      for (const file of videoFiles) {
        const stats = await fsPromises.stat(path.join(rawVideosDir, file));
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

  app.get("/api/vault", isAuthenticated, async (_req, res) => {
    const vaultDir = path.resolve(process.cwd(), "Video_Vault");
    try {
      await fsPromises.mkdir(vaultDir, { recursive: true });
      
      const entries = await fsPromises.readdir(vaultDir);
      const files = [];
      for (const filename of entries) {
        if (!/\.(mp4|mov|avi|mkv)$/i.test(filename)) continue;
        const filePath = path.join(vaultDir, filename);
        const stats = await fsPromises.stat(filePath);
        if (stats.size > 0) {
          files.push({ filename, size: stats.size, addedAt: stats.birthtime });
        }
      }
      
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
    }),
    fileFilter: videoFileFilter,
    limits: { fileSize: MAX_VIDEO_SIZE_BYTES },
  });

  app.post("/api/vault/upload", isAuthenticated, (req: MulterRequest, res: Response, next: NextFunction) => {
    vaultUpload.single("video")(req, res, async (err: any) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ message: "File too large. Maximum size is 500MB." });
        }
        return res.status(400).json({ message: err.message || "File upload failed." });
      }
      if (!req.file) {
        return res.status(400).json({ message: "No video file provided" });
      }
      try {
        const contentHash = await computeFileHash(req.file.path);
        const isDuplicate = await checkDuplicateHash(contentHash);
        if (isDuplicate) {
          await fsPromises.unlink(req.file.path).catch(() => {});
          return res.status(409).json({ message: "This video has already been uploaded or posted." });
        }
        await db.insert(videoVault)
          .values({ filename: req.file.filename, status: "ready", contentHash })
          .onConflictDoNothing();
        console.log(`[Vault] Added video to vault: ${req.file.filename}`);
        res.json({
          message: "Video added to vault",
          filename: req.file.filename
        });
      } catch (hashErr) {
        console.error("[Vault Upload] Error checking hash:", hashErr);
        res.json({
          message: "Video added to vault",
          filename: req.file.filename
        });
      }
    });
  });


  app.delete("/api/vault/:filename", isAuthenticated, async (req, res) => {
    const safe = sanitizeFilename(req.params.filename);
    if (!safe) return res.status(400).json({ message: "Invalid filename" });
    const vaultDir = path.resolve(process.cwd(), "Video_Vault");
    const filePath = path.join(vaultDir, safe);
    try {
      await fsPromises.access(filePath);
      await fsPromises.unlink(filePath);
      res.json({ success: true, message: "Video removed from vault" });
    } catch (error: any) {
      if (error.code === "ENOENT") {
        res.status(404).json({ message: "File not found" });
      } else {
        res.status(500).json({ message: "Failed to delete file" });
      }
    }
  });

  app.post("/api/vault/send-to-queue/:filename", isAuthenticated, async (req, res) => {
    const safe = sanitizeFilename(req.params.filename);
    if (!safe) return res.status(400).json({ message: "Invalid filename" });
    const vaultDir = path.resolve(process.cwd(), "Video_Vault");
    const rawDir = path.resolve(process.cwd(), "Raw_Videos");
    const src = path.join(vaultDir, safe);
    const dest = path.join(rawDir, safe);
    try {
      await fsPromises.access(src);
      await fsPromises.mkdir(rawDir, { recursive: true });
      await fsPromises.copyFile(src, dest);
      res.json({ success: true, message: "Video sent to automation queue" });
    } catch (error: any) {
      if (error.code === "ENOENT") {
        res.status(404).json({ message: "File not found in vault" });
      } else {
        res.status(500).json({ message: "Failed to send video to queue" });
      }
    }
  });

  app.post("/api/vault/send-all-to-queue", isAuthenticated, async (_req, res) => {
    const vaultDir = path.resolve(process.cwd(), "Video_Vault");
    const rawDir = path.resolve(process.cwd(), "Raw_Videos");
    try {
      await fsPromises.mkdir(rawDir, { recursive: true });
      await fsPromises.mkdir(vaultDir, { recursive: true });
      const entries = await fsPromises.readdir(vaultDir);
      const videoExts = [".mp4", ".mov", ".avi", ".mkv", ".webm", ".flv", ".wmv"];
      const videos = entries.filter(f => videoExts.includes(path.extname(f).toLowerCase()));
      let sent = 0;
      for (const file of videos) {
        const src = path.join(vaultDir, file);
        const dest = path.join(rawDir, file);
        try {
          await fsPromises.copyFile(src, dest);
          sent++;
        } catch {
          console.error(`[Vault] Failed to copy ${file} to queue`);
        }
      }
      res.json({ success: true, message: `${sent} video(s) sent to queue`, sent });
    } catch (error) {
      console.error("Bulk send-to-queue error:", error);
      res.status(500).json({ message: "Failed to send videos to queue" });
    }
  });

  // Scheduler settings - uses database directly for Python scheduler compatibility
  app.get("/api/scheduler/settings", isAuthenticated, async (_req, res) => {
    try {
      const settings = await db.select().from(schedulerSettings).limit(1);
      
      if (settings.length === 0) {
        // Create default settings if none exist
        const defaults = {
          postsPerDay: 3,
          postTimeHour: 12,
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
        cooldownDays: 30,
        isEnabled: false
      });
    }
  });

  const schedulerSettingsSchema = z.object({
    postsPerDay: z.number().int().min(1).max(20).optional(),
    postTimeHour: z.number().int().min(0).max(23).optional(),
    cooldownDays: z.number().int().min(1).max(365).optional(),
    isEnabled: z.boolean().optional(),
  });

  app.post("/api/scheduler/settings", isAuthenticated, async (req, res) => {
    try {
      const parsed = schedulerSettingsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid scheduler settings" });
      }
      const { postsPerDay, postTimeHour, cooldownDays, isEnabled } = parsed.data;
      
      const existing = await db.select().from(schedulerSettings).limit(1);
      
      if (existing.length === 0) {
        await db.insert(schedulerSettings).values({
          postsPerDay: postsPerDay || 3,
          postTimeHour: postTimeHour !== undefined ? postTimeHour : 12,
          cooldownDays: cooldownDays || 30,
          isEnabled: isEnabled || false
        });
      } else {
        await db.update(schedulerSettings)
          .set({
            postsPerDay: postsPerDay || 3,
            postTimeHour: postTimeHour !== undefined ? postTimeHour : 12,
            cooldownDays: cooldownDays || 30,
            isEnabled: isEnabled || false
          })
          .where(eq(schedulerSettings.id, existing[0].id));
      }
      
      res.json({ message: "Settings updated" });
    } catch (error) {
      console.error("Failed to update scheduler settings:", error);
      res.status(500).json({ message: "Failed to update settings" });
    }
  });

  app.post("/api/analytics/suggestions", isAuthenticated, async (_req, res) => {
    try {
      const shorts = await storage.getShorts();
      const uploaded = shorts.filter(s => s.status === "uploaded");
      const totalViews = uploaded.reduce((sum, s) => sum + (s.views || 0), 0);
      const totalVideos = uploaded.length;
      const avgViews = totalVideos > 0 ? Math.round(totalViews / totalVideos) : 0;

      const topVideos = [...uploaded].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);
      const lowVideos = [...uploaded].sort((a, b) => (a.views || 0) - (b.views || 0)).slice(0, 5);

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

      const response = await openaiClient.chat.completions.create({
        model: PRIMARY_MODEL,
        messages: [
          {
            role: "system",
            content: "You are a senior YouTube Shorts growth strategist with deep expertise in the YouTube algorithm, short-form video trends, and content optimization. Provide highly specific, data-driven, actionable advice tailored to the channel's exact performance metrics. Always respond with valid JSON only."
          },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" },
        max_tokens: 800,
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

  app.get("/api/youtube/status", isAuthenticated, async (_req, res) => {
    const tokenPath = path.resolve(process.cwd(), "automation/token.json");
    const hasClientSecrets = !!process.env.GOOGLE_CREDENTIALS_JSON;
    
    let hasToken = false;
    let channelInfo = null;
    try {
      const data = await fsPromises.readFile(tokenPath, "utf-8");
      hasToken = true;
      const creds = JSON.parse(data);
      channelInfo = { connected: true, expiresAt: creds.expiry || null };
    } catch (e: any) {
      if (e.code !== "ENOENT") {
        channelInfo = { connected: false, expiresAt: null };
      }
    }
    
    res.json({ connected: hasToken, hasClientSecrets, channelInfo });
  });

  app.post("/api/youtube/connect", isAuthenticated, (req, res) => {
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

  app.post("/api/youtube/callback", isAuthenticated, async (req, res) => {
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

      const tokenPath = path.resolve(process.cwd(), "automation/token.json");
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

      await fsPromises.writeFile(tokenPath, JSON.stringify(tokenContent, null, 2));
      res.json({ success: true, message: "YouTube account connected successfully" });
    } catch (error: any) {
      console.error("YouTube callback error:", error);
      res.status(500).json({ message: "Failed to exchange authorization code" });
    }
  });

  app.post("/api/youtube/disconnect", isAuthenticated, async (_req, res) => {
    const tokenPath = path.resolve(process.cwd(), "automation/token.json");
    try {
      await fsPromises.unlink(tokenPath);
    } catch (e: any) {
      if (e.code !== "ENOENT") throw e;
    }
    res.json({ success: true, message: "YouTube account disconnected" });
  });

  // YouTube Analytics - fetch from database
  app.get("/api/youtube/analytics", isAuthenticated, async (_req, res) => {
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
  app.post("/api/scheduler/run", isAuthenticated, (_req, res) => {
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

  app.get("/api/branding", isAuthenticated, async (_req, res) => {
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

  const brandingSchema = z.object({
    channelName: z.string().max(100).optional().nullable(),
    niche: z.string().max(100).optional().nullable(),
    tone: z.string().max(100).optional().nullable(),
    targetAudience: z.string().max(200).optional().nullable(),
    keywords: z.string().max(500).optional().nullable(),
    sampleTitles: z.string().max(2000).optional().nullable(),
    uploadPrivacy: z.enum(["public", "private", "unlisted"]).optional().nullable(),
  });

  app.put("/api/branding", isAuthenticated, async (req, res) => {
    try {
      const parsed = brandingSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid branding data" });
      }
      const { channelName, niche, tone, targetAudience, keywords, sampleTitles, uploadPrivacy } = parsed.data;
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

  // Admin: Pitching tool routes
  async function requireAdmin(req: any, res: Response): Promise<boolean> {
    const userId = req.user?.claims?.sub;
    if (!userId) { res.status(401).json({ message: "Unauthorized" }); return false; }
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    const adminEmails = (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map((e: string) => e.trim());
    const isAdminUser = user?.email ? adminEmails.includes(user.email.toLowerCase()) : false;
    if (!isAdminUser) { res.status(403).json({ message: "Forbidden" }); return false; }
    return true;
  }

  app.get("/api/admin/pitching/targets", isAuthenticated, async (req: any, res: Response) => {
    try {
      if (!await requireAdmin(req, res)) return;
      const targets = await storage.getPitchTargets();
      res.json(targets);
    } catch (error) {
      console.error("Get pitch targets error:", error);
      res.status(500).json({ message: "Failed to fetch pitch targets" });
    }
  });

  app.post("/api/admin/pitching/targets", isAuthenticated, async (req: any, res: Response) => {
    try {
      if (!await requireAdmin(req, res)) return;
      const { targetName, platform, contactInfo, contentBeingPitched, niche, notes } = req.body;
      if (!targetName || !platform || !contactInfo || !contentBeingPitched) {
        return res.status(400).json({ message: "targetName, platform, contactInfo, and contentBeingPitched are required" });
      }
      const target = await storage.createPitchTarget({
        targetName,
        platform,
        contactInfo,
        contentBeingPitched,
        niche: niche || "",
        notes: notes || "",
        status: "not_sent",
        lastContactedDate: null,
        nextFollowUpDate: null,
        generatedPitchText: null,
      });
      res.json(target);
    } catch (error) {
      console.error("Create pitch target error:", error);
      res.status(500).json({ message: "Failed to create pitch target" });
    }
  });

  app.patch("/api/admin/pitching/targets/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      if (!await requireAdmin(req, res)) return;
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

      const oldTarget = await storage.getPitchTarget(id);
      const updates = req.body;
      const target = await storage.updatePitchTarget(id, updates);

      if (updates.status && oldTarget && updates.status !== oldTarget.status) {
        await storage.addPitchHistory({
          pitchTargetId: id,
          action: `Status changed from ${oldTarget.status} to ${updates.status}`,
          note: "",
        });

        if (updates.status === "pitched" || updates.status === "followed_up") {
          const schedulerSets = await storage.getPitchSchedulerSettings();
          const today = new Date().toDateString();
          const lastDate = schedulerSets?.lastPitchDate ? new Date(schedulerSets.lastPitchDate).toDateString() : null;
          const newCount = lastDate === today ? (schedulerSets?.dailyPitchCount ?? 0) + 1 : 1;
          await storage.updatePitchSchedulerSettings({
            dailyPitchCount: newCount,
            lastPitchDate: new Date(),
          });
        }
      }

      res.json(target);
    } catch (error) {
      console.error("Update pitch target error:", error);
      res.status(500).json({ message: "Failed to update pitch target" });
    }
  });

  app.delete("/api/admin/pitching/targets/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      if (!await requireAdmin(req, res)) return;
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
      await storage.deletePitchTarget(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete pitch target error:", error);
      res.status(500).json({ message: "Failed to delete pitch target" });
    }
  });

  app.post("/api/admin/pitching/targets/:id/generate-pitch", isAuthenticated, async (req: any, res: Response) => {
    try {
      if (!await requireAdmin(req, res)) return;
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
      
      const target = await storage.getPitchTarget(id);
      if (!target) return res.status(404).json({ message: "Pitch target not found" });

      const prompt = `You are a music/video promotion specialist. Write a personalized, professional pitch message to a playlist curator or content creator.

Target details:
- Name/Channel: ${target.targetName}
- Platform: ${target.platform}
- Their niche/focus: ${target.niche || "general content"}

Content being pitched:
${target.contentBeingPitched}

Write a compelling, concise pitch message (150-250 words) that:
1. Opens with a personalized compliment referencing their specific platform/niche
2. Briefly introduces the content being pitched
3. Explains why it's a great fit for their audience/playlist
4. Includes a clear, low-pressure call to action
5. Has a professional but friendly tone

Return ONLY the pitch message text, no subject line or metadata.`;

      const response = await openaiClient.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 400,
      });

      const pitchText = response.choices[0]?.message?.content?.trim() || "";
      const updated = await storage.updatePitchTarget(id, { generatedPitchText: pitchText });
      await storage.addPitchHistory({
        pitchTargetId: id,
        action: "AI pitch generated",
        note: "",
      });
      res.json(updated);
    } catch (error: any) {
      console.error("Generate pitch error:", error);
      res.status(500).json({ message: "Failed to generate pitch" });
    }
  });

  app.get("/api/admin/pitching/scheduler", isAuthenticated, async (req: any, res: Response) => {
    try {
      if (!await requireAdmin(req, res)) return;
      const settings = await storage.getPitchSchedulerSettings();
      const result = settings || { pitchesPerDay: 5, followUpIntervalDays: 7, dailyPitchCount: 0, lastPitchDate: null };
      const today = new Date().toDateString();
      const lastDate = result.lastPitchDate ? new Date(result.lastPitchDate).toDateString() : null;
      const todayCount = lastDate === today ? (result.dailyPitchCount ?? 0) : 0;
      res.json({ ...result, todayPitchCount: todayCount });
    } catch (error) {
      console.error("Get pitch scheduler error:", error);
      res.status(500).json({ message: "Failed to fetch scheduler settings" });
    }
  });

  app.post("/api/admin/pitching/scheduler", isAuthenticated, async (req: any, res: Response) => {
    try {
      if (!await requireAdmin(req, res)) return;
      const { pitchesPerDay, followUpIntervalDays } = req.body;
      const settings = await storage.updatePitchSchedulerSettings({
        pitchesPerDay: pitchesPerDay ?? 5,
        followUpIntervalDays: followUpIntervalDays ?? 7,
      });
      res.json(settings);
    } catch (error) {
      console.error("Update pitch scheduler error:", error);
      res.status(500).json({ message: "Failed to update scheduler settings" });
    }
  });

  app.get("/api/admin/pitching/history/:targetId", isAuthenticated, async (req: any, res: Response) => {
    try {
      if (!await requireAdmin(req, res)) return;
      const targetId = parseInt(req.params.targetId);
      if (isNaN(targetId)) return res.status(400).json({ message: "Invalid target ID" });
      const history = await storage.getPitchHistory(targetId);
      res.json(history);
    } catch (error) {
      console.error("Get pitch history error:", error);
      res.status(500).json({ message: "Failed to fetch pitch history" });
    }
  });

  app.post("/api/admin/pitching/auto-advance", isAuthenticated, async (req: any, res: Response) => {
    try {
      if (!await requireAdmin(req, res)) return;
      const settings = await storage.getPitchSchedulerSettings();
      const followUpDays = settings?.followUpIntervalDays ?? 7;
      const maxPerDay = settings?.pitchesPerDay ?? 5;
      const today = new Date().toDateString();
      const lastDate = settings?.lastPitchDate ? new Date(settings.lastPitchDate).toDateString() : null;
      let todayCount = lastDate === today ? (settings?.dailyPitchCount ?? 0) : 0;

      const targets = await storage.getPitchTargets();
      let advanced = 0;

      for (const target of targets) {
        if (todayCount >= maxPerDay) break;
        if (target.status !== "pitched" && target.status !== "followed_up") continue;
        const lastContact = target.lastContactedDate ? new Date(target.lastContactedDate) : null;
        if (!lastContact) continue;
        const daysSince = Math.floor((Date.now() - lastContact.getTime()) / (1000 * 60 * 60 * 24));
        if (daysSince >= followUpDays) {
          const now = new Date();
          await storage.updatePitchTarget(target.id, {
            status: "followed_up",
            lastContactedDate: now,
            nextFollowUpDate: new Date(now.getTime() + followUpDays * 24 * 60 * 60 * 1000),
          });
          await storage.addPitchHistory({
            pitchTargetId: target.id,
            action: `Auto-advanced: follow-up due (${daysSince} days since last contact)`,
            note: "",
          });
          advanced++;
          todayCount++;
        }
      }

      await storage.updatePitchSchedulerSettings({
        dailyPitchCount: todayCount,
        lastPitchDate: new Date(),
      });

      res.json({ success: true, advanced });
    } catch (error) {
      console.error("Auto-advance error:", error);
      res.status(500).json({ message: "Failed to auto-advance follow-ups" });
    }
  });

  return httpServer;
}
