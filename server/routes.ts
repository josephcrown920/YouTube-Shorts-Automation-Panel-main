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

  app.get("/api/shorts", async (_req, res) => {
    const shorts = await storage.getShorts();
    res.json(shorts);
  });

  return httpServer;
}
