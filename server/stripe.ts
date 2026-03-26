import Stripe from "stripe";
import type { Express, Request, Response } from "express";
import { isAuthenticated } from "./replit_integrations/auth";
import { isAdminMiddleware } from "./middleware/isAdmin";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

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

const REGION_PRICING: Record<string, GeoPricing> = {
  africa: { region: "africa", currency: "usd", amount: 200, symbol: "$", display: "$2", cryptoAmount: "$2", storiesAmount: 50, storiesDisplay: "$0.50" },
  asia: { region: "asia", currency: "usd", amount: 300, symbol: "$", display: "$3", cryptoAmount: "$3", storiesAmount: 100, storiesDisplay: "$1" },
  south_america: { region: "south_america", currency: "usd", amount: 300, symbol: "$", display: "$3", cryptoAmount: "$3", storiesAmount: 100, storiesDisplay: "$1" },
  europe: { region: "europe", currency: "usd", amount: 500, symbol: "$", display: "$5", cryptoAmount: "$5", storiesAmount: 100, storiesDisplay: "$1" },
  north_america: { region: "north_america", currency: "usd", amount: 500, symbol: "$", display: "$5", cryptoAmount: "$5", storiesAmount: 100, storiesDisplay: "$1" },
  oceania: { region: "oceania", currency: "usd", amount: 500, symbol: "$", display: "$5", cryptoAmount: "$5", storiesAmount: 100, storiesDisplay: "$1" },
  default: { region: "default", currency: "usd", amount: 500, symbol: "$", display: "$5", cryptoAmount: "$5", storiesAmount: 100, storiesDisplay: "$1" },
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
          if (session.metadata?.userId && session.subscription) {
            await db.update(users).set({
              stripeSubscriptionId: session.subscription as string,
              subscriptionStatus: "active",
            }).where(eq(users.id, session.metadata.userId));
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
}
