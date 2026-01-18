import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import path from "path";
import fs from "fs";
import multer from "multer";

// Extend Express Request to include multer's file
interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

// Configure multer for file uploads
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
    const shorts = await storage.getShorts();
    res.json(shorts);
  });

  return httpServer;
}
