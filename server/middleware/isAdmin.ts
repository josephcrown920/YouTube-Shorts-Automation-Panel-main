import type { Request, Response, NextFunction } from "express";
import { db } from "../db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

export function isAdminMiddleware(req: any, res: Response, next: NextFunction) {
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .toLowerCase()
    .split(",")
    .map((e: string) => e.trim())
    .filter(Boolean);

  const userId = req.user?.claims?.sub;
  if (!userId) return res.status(401).json({ message: "Unauthorized" });

  db.select()
    .from(users)
    .where(eq(users.id, userId))
    .then(([user]) => {
      if (!user || !user.email || !adminEmails.includes(user.email.toLowerCase())) {
        return res.status(403).json({ message: "Forbidden" });
      }
      next();
    })
    .catch(() => res.status(500).json({ message: "Internal server error" }));
}
