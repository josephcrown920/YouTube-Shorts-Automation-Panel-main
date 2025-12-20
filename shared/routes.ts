import { z } from "zod";
import { insertShortSchema } from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  automation: {
    status: {
      method: "GET" as const,
      path: "/api/automation/status",
      responses: {
        200: z.object({
          running: z.boolean(),
          startTime: z.string().optional(),
          processId: z.number().optional(),
          lastError: z.string().optional(),
        }),
      },
    },
    start: {
      method: "POST" as const,
      path: "/api/automation/start",
      responses: {
        200: z.object({
          running: z.boolean(),
          startTime: z.string().optional(),
          message: z.string(),
        }),
        400: errorSchemas.validation,
      },
    },
    stop: {
      method: "POST" as const,
      path: "/api/automation/stop",
      responses: {
        200: z.object({
          running: z.boolean(),
          message: z.string(),
        }),
      },
    },
  },
  shorts: {
    list: {
      method: "GET" as const,
      path: "/api/shorts",
      responses: {
        200: z.array(
          z.object({
            id: z.number(),
            filename: z.string(),
            youtubeId: z.string().nullable(),
            title: z.string(),
            description: z.string().nullable(),
            views: z.number(),
            uploadTime: z.string(),
            processed: z.boolean(),
          })
        ),
      },
    },
  },
};

export function buildUrl(
  path: string,
  params?: Record<string, string | number>
): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
