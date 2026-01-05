import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {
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

  const httpServer = createServer(app);
  return httpServer;
}
