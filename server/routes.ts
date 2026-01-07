import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import path from "path";
import fs from "fs";
import multer from "multer";

// Configure multer for file uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadDir = path.resolve(process.cwd(), "Raw_Videos");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      cb(null, `${Date.now()}-${file.originalname}`);
    }
  })
});

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  // Mobile Upload Endpoint
  app.post("/api/upload", upload.single("video"), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No video file provided" });
    }
    console.log(`[Upload] Received video from mobile: ${req.file.filename}`);
    res.json({ 
      message: "Video uploaded successfully to Raw_Videos", 
      filename: req.file.filename 
    });
  });

  // Real-time metrics simulation
  setInterval(async () => {
    const songs = await storage.getSongs();
    songs.forEach(song => {
      if (!song.isUpcoming) {
        // Mocking real-time stream increases
        song.streamCount = (song.streamCount || 0) + Math.floor(Math.random() * 5);
      }
    });
  }, 3000);

  app.get("/api/songs", async (_req, res) => {
    const songs = await storage.getSongs();
    res.json(songs);
  });

  app.get("/api/nfts", async (_req, res) => {
    const nfts = await storage.getNfts();
    res.json(nfts);
  });

  app.get("/api/merchandise", async (_req, res) => {
    const merch = await storage.getMerchandise();
    res.json(merch);
  });

  app.get("/api/bts", async (_req, res) => {
    const bts = await storage.getBtsContent();
    res.json(bts);
  });

  app.get("/api/perks", async (_req, res) => {
    const perks = await storage.getPerks();
    res.json(perks);
  });

  app.get("/api/pitches", async (_req, res) => {
    const pitches = await storage.getPitches();
    res.json(pitches);
  });

  app.post("/api/generate-pitch", async (req, res) => {
    const { targetName, targetType, context } = req.body;
    
    try {
      const openai = new (await import("openai")).default({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const prompt = `You are a high-level music executive and manager for NBA Josh (Out The Mud Records LTD). 
      Generate a professional and persuasive pitch to ${targetName} (${targetType}). 
      Specific target platforms: Spotify, Apple Music, Audiomack.
      Context about the release/artist: ${context}
      The tone should be street-smart yet highly professional, reflecting the "Out The Mud" brand.
      Include a strong call to action focusing on playlist placement and platform-specific terminology (e.g., editorial placement).`;

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [{ role: "user", content: prompt }],
        max_completion_tokens: 1024,
      });

      const content = response.choices[0]?.message?.content || "";
      const pitch = await storage.createPitch({
        targetName,
        targetType,
        content,
        status: "draft",
        createdAt: new Date().toISOString()
      });

      res.json(pitch);
    } catch (error) {
      console.error("Pitch generation error:", error);
      res.status(500).json({ error: "Failed to generate pitch" });
    }
  });

  return httpServer;
}
