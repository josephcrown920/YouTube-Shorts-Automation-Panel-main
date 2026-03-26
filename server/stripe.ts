import Stripe from "stripe";
import type { Express, Request, Response } from "express";
import { isAuthenticated } from "./replit_integrations/auth";
import { isAdminMiddleware } from "./middleware/isAdmin";
import { db } from "./db";
import { users, referrals } from "@shared/schema";
import { eq, count, and } from "drizzle-orm";
import { z } from "zod";
import crypto from "crypto";

function getStripe(): Stripe | null {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

const PLAN_NAME = "YouTube Shorts Automation for Creators";
const TRIAL_DURATION_MS = 30 * 60 * 1000;

interface GeoPricing {
  region: string;
  currency: string;
  amount: number;
  symbol: string;
  display: string;
  cryptoAmount: string;
  storiesAmount: number;
  storiesDisplay: string;
}

const STORIES_ADDON_AMOUNT = 100;
const STORIES_ADDON_DISPLAY = "$1.00";

const REGION_PRICING: Record<string, GeoPricing> = {
  africa: { region: "africa", currency: "usd", amount: 200, symbol: "$", display: "$2", cryptoAmount: "$2", storiesAmount: STORIES_ADDON_AMOUNT, storiesDisplay: STORIES_ADDON_DISPLAY },
  asia: { region: "asia", currency: "usd", amount: 300, symbol: "$", display: "$3", cryptoAmount: "$3", storiesAmount: STORIES_ADDON_AMOUNT, storiesDisplay: STORIES_ADDON_DISPLAY },
  south_america: { region: "south_america", currency: "usd", amount: 300, symbol: "$", display: "$3", cryptoAmount: "$3", storiesAmount: STORIES_ADDON_AMOUNT, storiesDisplay: STORIES_ADDON_DISPLAY },
  europe: { region: "europe", currency: "usd", amount: 500, symbol: "$", display: "$5", cryptoAmount: "$5", storiesAmount: STORIES_ADDON_AMOUNT, storiesDisplay: STORIES_ADDON_DISPLAY },
  north_america: { region: "north_america", currency: "usd", amount: 500, symbol: "$", display: "$5", cryptoAmount: "$5", storiesAmount: STORIES_ADDON_AMOUNT, storiesDisplay: STORIES_ADDON_DISPLAY },
  oceania: { region: "oceania", currency: "usd", amount: 500, symbol: "$", display: "$5", cryptoAmount: "$5", storiesAmount: STORIES_ADDON_AMOUNT, storiesDisplay: STORIES_ADDON_DISPLAY },
  default: { region: "default", currency: "usd", amount: 500, symbol: "$", display: "$5", cryptoAmount: "$5", storiesAmount: STORIES_ADDON_AMOUNT, storiesDisplay: STORIES_ADDON_DISPLAY },
};

const COUNTRY_TO_REGION: Record<string, string> = {
  NG: "africa", GH: "africa", KE: "africa", ZA: "africa", EG: "africa", TZ: "africa",
  ET: "africa", UG: "africa", CM: "africa", CI: "africa", SN: "africa", ML: "africa",
  BF: "africa", NE: "africa", TD: "africa", MG: "africa", AO: "africa", MZ: "africa",
  ZW: "africa", ZM: "africa", MW: "africa", RW: "africa", BJ: "africa", TG: "africa",
  SL: "africa", LR: "africa", GA: "africa", CG: "africa", CD: "africa", SD: "africa",
  SO: "africa", ER: "africa", DJ: "africa", SS: "africa", CF: "africa", GW: "africa",
  GM: "africa", CV: "africa", ST: "africa", KM: "africa", MU: "africa", SC: "africa",
  MR: "africa", NA: "africa", BW: "africa", SZ: "africa", LS: "africa", GQ: "africa",
  IN: "asia", PK: "asia", BD: "asia", ID: "asia", PH: "asia", VN: "asia",
  TH: "asia", MM: "asia", MY: "asia", NP: "asia", LK: "asia", KH: "asia",
  LA: "asia", MN: "asia", UZ: "asia", KZ: "asia", KG: "asia", TJ: "asia",
  TM: "asia", AF: "asia", CN: "asia",
  BR: "south_america", AR: "south_america", CO: "south_america", PE: "south_america",
  VE: "south_america", CL: "south_america", EC: "south_america", BO: "south_america",
  PY: "south_america", UY: "south_america", GY: "south_america", SR: "south_america",
  MX: "south_america", GT: "south_america", HN: "south_america", SV: "south_america",
  NI: "south_america", CR: "south_america", PA: "south_america", CU: "south_america",
  DO: "south_america", HT: "south_america", JM: "south_america", TT: "south_america",
  US: "north_america", CA: "north_america",
  GB: "europe", DE: "europe", FR: "europe", IT: "europe", ES: "europe", NL: "europe",
  BE: "europe", PT: "europe", SE: "europe", NO: "europe", DK: "europe", FI: "europe",
  IE: "europe", AT: "europe", CH: "europe", PL: "europe", CZ: "europe", RO: "europe",
  HU: "europe", GR: "europe", HR: "europe", SK: "europe", SI: "europe", LT: "europe",
  LV: "europe", EE: "europe", BG: "europe", RS: "europe", UA: "europe", RU: "europe",
  JP: "north_america", KR: "north_america", SG: "north_america", HK: "north_america", TW: "north_america",
  IL: "north_america", AE: "north_america", SA: "north_america", QA: "north_america", KW: "north_america", BH: "north_america",
  AU: "oceania", NZ: "oceania",
};

function getRegionFromCountry(countryCode: string): string {
  return COUNTRY_TO_REGION[countryCode.toUpperCase()] || "default";
}

function getPricing(region: string): GeoPricing {
  return REGION_PRICING[region] || REGION_PRICING.default;
}

function isAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  const adminEmails = (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map(e => e.trim());
  return adminEmails.includes(email.toLowerCase());
}

export function registerStripeRoutes(app: Express) {
  app.get("/api/geo-pricing", async (req: any, res: Response) => {
    try {
      const forwarded = req.headers["x-forwarded-for"];
      const ip = forwarded ? (forwarded as string).split(",")[0].trim() : req.ip;

      let countryCode = "US";
      try {
        const geoRes = await fetch(`http://ip-api.com/json/${ip}?fields=countryCode`);
        if (geoRes.ok) {
          const geoData = await geoRes.json() as any;
          if (geoData.countryCode) countryCode = geoData.countryCode;
        }
      } catch {
        countryCode = "US";
      }

      const region = getRegionFromCountry(countryCode);
      const pricing = getPricing(region);

      res.json({
        countryCode,
        ...pricing,
      });
    } catch (error) {
      res.json({ countryCode: "US", ...REGION_PRICING.default });
    }
  });

  app.get("/api/subscription/status", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));

      if (!user) return res.status(404).json({ message: "User not found" });

      const admin = isAdmin(user.email);

      let trialActive = false;
      let trialEndsAt: string | null = null;
      let trialExpired = false;
      let trialRemainingMs = 0;

      if (!admin && user.subscriptionStatus !== "active" && user.trialStartedAt) {
        const trialEnd = new Date(user.trialStartedAt.getTime() + TRIAL_DURATION_MS);
        const now = new Date();
        if (now < trialEnd) {
          trialActive = true;
          trialRemainingMs = trialEnd.getTime() - now.getTime();
          trialEndsAt = trialEnd.toISOString();
        } else {
          trialExpired = true;
        }
      }

      const hasAccess = admin || user.subscriptionStatus === "active" || trialActive;

      res.json({
        isAdmin: admin,
        subscriptionStatus: admin ? "active" : (user.subscriptionStatus || "inactive"),
        hasAccess,
        hasStripeCustomer: !!user.stripeCustomerId,
        trialActive,
        trialEndsAt,
        trialExpired,
        trialRemainingMs,
        trialStartedAt: user.trialStartedAt?.toISOString() || null,
        storiesAddon: admin || user.storiesAddon === true,
        storiesAddonStatus: admin ? "active" : (user.storiesAddonStatus || "inactive"),
      });
    } catch (error) {
      console.error("Subscription status error:", error);
      res.status(500).json({ message: "Failed to get subscription status" });
    }
  });

  app.post("/api/subscription/start-trial", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));

      if (!user) return res.status(404).json({ message: "User not found" });
      if (isAdmin(user.email)) return res.json({ message: "Admin has full access", hasAccess: true });
      if (user.subscriptionStatus === "active") return res.json({ message: "Already subscribed", hasAccess: true });
      if (user.trialStartedAt) return res.status(400).json({ message: "Trial already used" });

      await db.update(users).set({ trialStartedAt: new Date() }).where(eq(users.id, userId));

      res.json({
        message: "Trial started! You have 30 minutes to try the app.",
        trialActive: true,
        trialEndsAt: new Date(Date.now() + TRIAL_DURATION_MS).toISOString(),
        trialRemainingMs: TRIAL_DURATION_MS,
      });
    } catch (error) {
      console.error("Start trial error:", error);
      res.status(500).json({ message: "Failed to start trial" });
    }
  });

  app.post("/api/subscription/create-checkout", isAuthenticated, async (req: any, res: Response) => {
    const stripe = getStripe();
    if (!stripe) return res.status(500).json({ message: "Stripe is not configured" });

    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });

      let customerId = user.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email || undefined,
          name: [user.firstName, user.lastName].filter(Boolean).join(" ") || undefined,
          metadata: { userId },
        });
        customerId = customer.id;
        await db.update(users).set({ stripeCustomerId: customerId }).where(eq(users.id, userId));
      }

      const forwarded = req.headers["x-forwarded-for"];
      const ip = forwarded ? (forwarded as string).split(",")[0].trim() : req.ip;
      let countryCode = "US";
      try {
        const geoRes = await fetch(`http://ip-api.com/json/${ip}?fields=countryCode`);
        if (geoRes.ok) {
          const geoData = await geoRes.json() as any;
          if (geoData.countryCode) countryCode = geoData.countryCode;
        }
      } catch {}
      const region = getRegionFromCountry(countryCode);
      const pricing = getPricing(region);

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: "subscription",
        line_items: [{
          price_data: {
            currency: pricing.currency,
            product_data: { name: PLAN_NAME, description: `Unlimited YouTube Shorts uploads & AI captions (${pricing.region} pricing)` },
            unit_amount: pricing.amount,
            recurring: { interval: "month" },
          },
          quantity: 1,
        }],
        success_url: `${req.protocol}://${req.hostname}/?subscription=success`,
        cancel_url: `${req.protocol}://${req.hostname}/?subscription=cancelled`,
        metadata: { userId, region: pricing.region, countryCode },
      });

      res.json({ url: session.url });
    } catch (error: any) {
      console.error("Checkout error:", error);
      res.status(500).json({ message: "Failed to create checkout session" });
    }
  });

  app.post("/api/subscription/portal", isAuthenticated, async (req: any, res: Response) => {
    const stripe = getStripe();
    if (!stripe) return res.status(500).json({ message: "Stripe is not configured" });

    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user?.stripeCustomerId) return res.status(400).json({ message: "No subscription found" });

      const session = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: `${req.protocol}://${req.hostname}/settings`,
      });

      res.json({ url: session.url });
    } catch (error) {
      console.error("Portal error:", error);
      res.status(500).json({ message: "Failed to create portal session" });
    }
  });

  app.post("/api/stripe/webhook", async (req: Request, res: Response) => {
    const stripe = getStripe();
    if (!stripe) return res.status(500).json({ message: "Stripe is not configured" });

    const sig = req.headers["stripe-signature"] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event: Stripe.Event;
    try {
      if (webhookSecret && sig) {
        event = stripe.webhooks.constructEvent(req.rawBody as string, sig, webhookSecret);
      } else {
        event = req.body as Stripe.Event;
      }
    } catch (err: any) {
      console.error("Webhook signature verification failed:", err.message);
      return res.status(400).json({ message: "Webhook signature verification failed" });
    }

    try {
      switch (event.type) {
        case "checkout.session.completed": {
          const session = event.data.object as Stripe.Checkout.Session;
          if (session.metadata?.userId && session.metadata?.type === "stories_addon") {
            await db.update(users).set({
              storiesAddon: true,
              storiesAddonStatus: "active",
            }).where(eq(users.id, session.metadata.userId));
            await db.update(referrals).set({
              converted: true,
              convertedAt: new Date(),
            }).where(eq(referrals.referredId, session.metadata.userId));
          } else if (session.metadata?.userId && session.subscription) {
            await db.update(users).set({
              stripeSubscriptionId: session.subscription as string,
              subscriptionStatus: "active",
            }).where(eq(users.id, session.metadata.userId));
            await db.update(referrals).set({
              converted: true,
              convertedAt: new Date(),
            }).where(eq(referrals.referredId, session.metadata.userId));
          }
          break;
        }
        case "customer.subscription.updated": {
          const subscription = event.data.object as Stripe.Subscription;
          const status = subscription.status === "active" ? "active" : "inactive";
          const customerId = subscription.customer as string;
          await db.update(users).set({
            subscriptionStatus: status,
            stripeSubscriptionId: subscription.id,
          }).where(eq(users.stripeCustomerId, customerId));
          break;
        }
        case "invoice.payment_succeeded": {
          const invoice = event.data.object as Stripe.Invoice;
          const customerId = invoice.customer as string;
          if (invoice.subscription && customerId) {
            const result = await db.update(users).set({
              subscriptionStatus: "active",
              stripeSubscriptionId: invoice.subscription as string,
            }).where(eq(users.stripeCustomerId, customerId)).returning({ id: users.id });
            if (result.length === 0) {
              console.warn(`[webhook] invoice.payment_succeeded: no user found for customer ${customerId}`);
            }
          }
          break;
        }
        case "customer.subscription.deleted": {
          const subscription = event.data.object as Stripe.Subscription;
          const customerId = subscription.customer as string;
          await db.update(users).set({
            subscriptionStatus: "inactive",
            stripeSubscriptionId: null,
          }).where(eq(users.stripeCustomerId, customerId));
          break;
        }
      }
    } catch (error) {
      console.error("Webhook processing error:", error);
    }

    res.json({ received: true });
  });

  const cryptoPaymentSchema = z.object({ txHash: z.string().min(1).max(200) });

  app.post("/api/subscription/crypto-payment", isAuthenticated, async (req: any, res: Response) => {
    try {
      const parsed = cryptoPaymentSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Transaction hash is required" });
      const { txHash } = parsed.data;
      const userId = req.user.claims.sub;

      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });

      console.log(`[Crypto Payment] User: ${user.email || userId} | TX: ${txHash}`);

      await db.update(users).set({
        subscriptionStatus: "pending_crypto",
      }).where(eq(users.id, userId));

      res.json({ success: true, message: "Payment submitted for verification" });
    } catch (error) {
      console.error("Crypto payment error:", error);
      res.status(500).json({ message: "Failed to submit payment" });
    }
  });

  const bankTransferSchema = z.object({ senderName: z.string().min(1).max(200) });

  app.post("/api/subscription/bank-transfer", isAuthenticated, async (req: any, res: Response) => {
    try {
      const parsed = bankTransferSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Sender name is required" });
      const { senderName } = parsed.data;
      const userId = req.user.claims.sub;

      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });

      console.log(`[Bank Transfer] User: ${user.email || userId} | Sender: ${senderName}`);

      await db.update(users).set({
        subscriptionStatus: "pending_crypto",
      }).where(eq(users.id, userId));

      res.json({ success: true, message: "Transfer submitted for verification" });
    } catch (error) {
      console.error("Bank transfer error:", error);
      res.status(500).json({ message: "Failed to submit transfer" });
    }
  });

  const activateUserSchema = z.object({ userId: z.string().min(1) });

  app.post("/api/admin/activate-user", isAuthenticated, isAdminMiddleware, async (req: any, res: Response) => {
    try {
      const parsed = activateUserSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "User ID required" });

      await db.update(users).set({ subscriptionStatus: "active" }).where(eq(users.id, parsed.data.userId));
      res.json({ success: true, message: "User activated" });
    } catch (error) {
      console.error("Activate user error:", error);
      res.status(500).json({ message: "Failed to activate user" });
    }
  });

  app.get("/api/admin/users", isAuthenticated, isAdminMiddleware, async (_req: any, res: Response) => {
    try {
      const allUsers = await db.select().from(users);

      const usersWithRole = allUsers.map(u => ({
        id: u.id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        subscriptionStatus: u.subscriptionStatus,
        storiesAddon: u.storiesAddon,
        storiesAddonStatus: u.storiesAddonStatus,
        trialStartedAt: u.trialStartedAt,
        createdAt: u.createdAt,
        isAdmin: isAdmin(u.email),
        hasAccess: isAdmin(u.email) || u.subscriptionStatus === "active",
      }));

      const totalUsers = allUsers.length;
      const activeSubscribers = allUsers.filter(u => u.subscriptionStatus === "active" && !isAdmin(u.email)).length;
      const storiesSubscribers = allUsers.filter(u => u.storiesAddon === true && !isAdmin(u.email)).length;
      const revenue = (activeSubscribers * 5) + (storiesSubscribers * 1);

      res.json({
        users: usersWithRole,
        stats: {
          totalUsers,
          activeSubscribers,
          monthlyRevenue: revenue,
          adminCount: allUsers.filter(u => isAdmin(u.email)).length,
        },
      });
    } catch (error) {
      console.error("Admin users error:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get("/api/admin/check", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      res.json({ isAdmin: user ? isAdmin(user.email) : false });
    } catch (error) {
      res.json({ isAdmin: false });
    }
  });

  app.get("/api/stories/status", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });

      const admin = isAdmin(user.email);
      const hasStoriesAddon = admin || user.storiesAddon === true || user.storiesAddonStatus === "active";

      res.json({
        hasStoriesAddon,
        storiesAddonStatus: admin ? "active" : (user.storiesAddonStatus || "inactive"),
        isAdmin: admin,
      });
    } catch (error) {
      console.error("Stories status error:", error);
      res.status(500).json({ message: "Failed to get stories status" });
    }
  });

  const storiesCryptoSchema = z.object({ txHash: z.string().min(1).max(200) });

  app.post("/api/stories/crypto-payment", isAuthenticated, async (req: any, res: Response) => {
    try {
      const parsed = storiesCryptoSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Transaction hash is required" });
      const { txHash } = parsed.data;
      const userId = req.user.claims.sub;

      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });

      console.log(`[Stories Crypto] User: ${user.email || userId} | TX: ${txHash}`);

      await db.update(users).set({
        storiesAddonStatus: "pending_crypto",
      }).where(eq(users.id, userId));

      res.json({ success: true, message: "Stories add-on payment submitted for verification" });
    } catch (error) {
      console.error("Stories crypto error:", error);
      res.status(500).json({ message: "Failed to submit payment" });
    }
  });

  const storiesBankSchema = z.object({ senderName: z.string().min(1).max(200) });

  app.post("/api/stories/bank-transfer", isAuthenticated, async (req: any, res: Response) => {
    try {
      const parsed = storiesBankSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Sender name is required" });
      const { senderName } = parsed.data;
      const userId = req.user.claims.sub;

      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });

      console.log(`[Stories Bank Transfer] User: ${user.email || userId} | Sender: ${senderName}`);

      await db.update(users).set({
        storiesAddonStatus: "pending_crypto",
      }).where(eq(users.id, userId));

      res.json({ success: true, message: "Stories add-on transfer submitted for verification" });
    } catch (error) {
      console.error("Stories bank transfer error:", error);
      res.status(500).json({ message: "Failed to submit transfer" });
    }
  });

  const activateStoriesSchema = z.object({ userId: z.string().min(1) });

  app.post("/api/admin/activate-stories", isAuthenticated, isAdminMiddleware, async (req: any, res: Response) => {
    try {
      const parsed = activateStoriesSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "User ID required" });

      await db.update(users).set({
        storiesAddon: true,
        storiesAddonStatus: "active",
      }).where(eq(users.id, parsed.data.userId));

      res.json({ success: true, message: "Stories add-on activated" });
    } catch (error) {
      console.error("Activate stories error:", error);
      res.status(500).json({ message: "Failed to activate stories add-on" });
    }
  });

  app.post("/api/stories/create-checkout", isAuthenticated, async (req: any, res: Response) => {
    const stripe = getStripe();
    if (!stripe) return res.status(500).json({ message: "Stripe is not configured" });

    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });

      let customerId = user.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email || undefined,
          name: [user.firstName, user.lastName].filter(Boolean).join(" ") || undefined,
          metadata: { userId },
        });
        customerId = customer.id;
        await db.update(users).set({ stripeCustomerId: customerId }).where(eq(users.id, userId));
      }

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: "payment",
        line_items: [{
          price_data: {
            currency: "usd",
            product_data: { name: "Share to Story & Snapchat Add-on", description: "Unlock cross-posting to Instagram Stories and Snapchat" },
            unit_amount: STORIES_ADDON_AMOUNT,
          },
          quantity: 1,
        }],
        success_url: `${req.protocol}://${req.hostname}/?stories=success`,
        cancel_url: `${req.protocol}://${req.hostname}/subscribe?stories=cancelled`,
        metadata: { userId, type: "stories_addon" },
      });

      res.json({ url: session.url });
    } catch (error: any) {
      console.error("Stories checkout error:", error);
      res.status(500).json({ message: "Failed to create checkout session" });
    }
  });

  app.get("/api/pricing", async (req: any, res: Response) => {
    try {
      const forwarded = req.headers["x-forwarded-for"];
      const ip = forwarded ? (forwarded as string).split(",")[0].trim() : req.ip;

      let countryCode = "US";
      try {
        const geoRes = await fetch(`http://ip-api.com/json/${ip}?fields=countryCode`);
        if (geoRes.ok) {
          const geoData = await geoRes.json() as any;
          if (geoData.countryCode) countryCode = geoData.countryCode;
        }
      } catch {
        countryCode = "US";
      }

      const region = getRegionFromCountry(countryCode);
      const pricing = getPricing(region);

      res.json({
        countryCode,
        region: pricing.region,
        currency: pricing.currency,
        amount: pricing.amount,
        display: pricing.display,
        symbol: pricing.symbol,
        storiesAmount: STORIES_ADDON_AMOUNT,
        storiesDisplay: STORIES_ADDON_DISPLAY,
      });
    } catch (error) {
      res.json({ countryCode: "US", ...REGION_PRICING.default, storiesAmount: STORIES_ADDON_AMOUNT, storiesDisplay: STORIES_ADDON_DISPLAY });
    }
  });

  function generateReferralCode(): string {
    return crypto.randomBytes(6).toString("hex");
  }

  app.get("/api/referral/my-code", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      let [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });

      if (!user.referralCode) {
        const code = generateReferralCode();
        await db.update(users).set({ referralCode: code }).where(eq(users.id, userId));
        user = { ...user, referralCode: code };
      }

      const baseUrl = `${req.protocol}://${req.hostname}`;
      const referralLink = `${baseUrl}/?ref=${user.referralCode}`;

      const referralStats = await db.select().from(referrals).where(eq(referrals.referrerId, userId));
      const totalReferrals = referralStats.length;
      const convertedReferrals = referralStats.filter(r => r.converted).length;

      res.json({
        referralCode: user.referralCode,
        referralLink,
        totalReferrals,
        convertedReferrals,
      });
    } catch (error) {
      console.error("Referral code error:", error);
      res.status(500).json({ message: "Failed to get referral code" });
    }
  });

  app.post("/api/referral/track", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { referralCode } = req.body;
      if (!referralCode || typeof referralCode !== "string" || referralCode.length > 24 || !/^[a-f0-9]+$/i.test(referralCode)) {
        return res.status(400).json({ message: "Invalid referral code" });
      }

      const referredUserId = req.user.claims.sub;

      const [referrer] = await db.select().from(users).where(eq(users.referralCode, referralCode));
      if (!referrer) return res.status(404).json({ message: "Invalid referral code" });

      if (referrer.id === referredUserId) {
        return res.status(400).json({ message: "Cannot refer yourself" });
      }

      await db.insert(referrals).values({
        referrerId: referrer.id,
        referredId: referredUserId,
        referralCode,
        converted: false,
      }).onConflictDoNothing();

      res.json({ success: true });
    } catch (error) {
      console.error("Referral track error:", error);
      res.status(500).json({ message: "Failed to track referral" });
    }
  });

  app.get("/api/admin/referrals", isAuthenticated, async (req: any, res: Response) => {
    try {
      const adminId = req.user.claims.sub;
      const [adminUser] = await db.select().from(users).where(eq(users.id, adminId));
      if (!adminUser || !isAdmin(adminUser.email)) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const allReferrals = await db.select().from(referrals);
      const totalReferrals = allReferrals.length;
      const convertedReferrals = allReferrals.filter(r => r.converted).length;

      const referrerIds = [...new Set(allReferrals.map(r => r.referrerId))];
      const referrerStats = await Promise.all(
        referrerIds.map(async (referrerId) => {
          const [referrerUser] = await db.select({
            id: users.id,
            email: users.email,
            firstName: users.firstName,
            lastName: users.lastName,
          }).from(users).where(eq(users.id, referrerId));
          const userReferrals = allReferrals.filter(r => r.referrerId === referrerId);
          return {
            referrerId,
            email: referrerUser?.email || "Unknown",
            name: [referrerUser?.firstName, referrerUser?.lastName].filter(Boolean).join(" ") || "Unknown",
            totalReferrals: userReferrals.length,
            convertedReferrals: userReferrals.filter(r => r.converted).length,
          };
        })
      );

      res.json({
        totalReferrals,
        convertedReferrals,
        referrerStats: referrerStats.sort((a, b) => b.totalReferrals - a.totalReferrals),
        recentReferrals: allReferrals.slice(-20).reverse(),
      });
    } catch (error) {
      console.error("Admin referrals error:", error);
      res.status(500).json({ message: "Failed to fetch referrals" });
    }
  });
}
