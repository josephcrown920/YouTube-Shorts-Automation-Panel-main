import type { RequestHandler } from "express";

function allowedOrigins() {
  return [...new Set(
    (process.env.AURORA_EMBED_ALLOWED_ORIGINS ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
      .flatMap((value) => {
        try {
          const origin = new URL(value).origin;
          return origin === "null" ? [] : [origin];
        } catch {
          return [];
        }
      }),
  )];
}

export const embedFrameHeaders: RequestHandler = (req, res, next) => {
  if (req.path !== "/embed") {
    next();
    return;
  }

  const ancestors = ["'self'", ...allowedOrigins()].join(" ");
  res.setHeader("Content-Security-Policy", `frame-ancestors ${ancestors}`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  next();
};