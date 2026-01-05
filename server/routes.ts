import type { Express } from "express";
import type { Server } from "http";
import { api } from "@shared/routes";
import { startAutomation, stopAutomation, getAutomationStatus } from "./automation";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Automation endpoints
  app.get(api.automation.status.path, (req, res) => {
    const status = getAutomationStatus();
    res.json({
      running: status.running,
      startTime: status.startTime?.toISOString(),
      processId: status.processId,
      lastError: status.lastError,
    });
  });

  app.post(api.automation.start.path, async (req, res) => {
    try {
      // Check if Google credentials are configured
      if (!process.env.GOOGLE_CREDENTIALS_JSON) {
        return res.status(400).json({
          message: "Google credentials not configured. Please set GOOGLE_CREDENTIALS_JSON environment variable.",
          field: "GOOGLE_CREDENTIALS_JSON",
        });
      }

      const status = await startAutomation();
      res.json({
        running: status.running,
        startTime: status.startTime?.toISOString(),
        message: "Automation started successfully",
      });
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      res.status(400).json({
        message: error,
        field: "automation",
      });
    }
  });

  app.post(api.automation.stop.path, async (req, res) => {
    try {
      const status = await stopAutomation();
      res.json({
        running: status.running,
        message: "Automation stopped successfully",
      });
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      res.status(400).json({
        message: error,
      });
    }
  });

  // Shorts endpoints
  app.get(api.shorts.list.path, async (req, res) => {
    const { getShortsData } = await import("./shorts");
    res.json(getShortsData());
  });

  return httpServer;
}
