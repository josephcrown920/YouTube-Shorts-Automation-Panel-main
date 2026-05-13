import type { Express, Request, Response } from "express";
import { isAuthenticated } from "./replit_integrations/auth";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import { sendTelegramAlert } from "./notify";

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
  africa: { region: "africa", currency: "USD", amount: 200, symbol: "$", display: "$2", cryptoAmount: "$2", storiesAmount: 50, storiesDisplay: "$0.50" },
  asia: { region: "asia", currency: "USD", amount: 300, symbol: "$", display: "$3", cryptoAmount: "$3", storiesAmount: 100, storiesDisplay: "$1" },
  south_america: { region: "south_america", currency: "USD", amount: 300, symbol: "$", display: "$3", cryptoAmount: "$3", storiesAmount: 100, storiesDisplay: "$1" },
  europe: { region: "europe", currency: "USD", amount: 500, symbol: "$", display: "$5", cryptoAmount: "$5", storiesAmount: 100, storiesDisplay: "$1" },
  north_america: { region: "north_america", currency: "USD", amount: 500, symbol: "$", display: "$5", cryptoAmount: "$5", storiesAmount: 100, storiesDisplay: "$1" },
  oceania: { region: "oceania", currency: "USD", amount: 500, symbol: "$", display: "$5", cryptoAmount: "$5", storiesAmount: 100, storiesDisplay: "$1" },
  default: { region: "default", currency: "USD", amount: 500, symbol: "$", display: "$5", cryptoAmount: "$5", storiesAmount: 100, storiesDisplay: "$1" },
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

async function getCountryFromIp(req: any): Promise<string> {
  try {
    const forwarded = req.headers["x-forwarded-for"];
    const ip = forwarded ? (forwarded as string).split(",")[0].trim() : req.ip;
    const geoRes = await fetch(`http://ip-api.com/json/${ip}?fields=countryCode`);
    if (geoRes.ok) {
      const geoData = await geoRes.json() as any;
      if (geoData.countryCode) return geoData.countryCode;
    }
  } catch {}
  return "US";
}

export function registerPaymentRoutes(app: Express) {

  // Quick health check — tells the frontend which gateways are live
  app.get("/api/payment/config", (_req, res: Response) => {
    res.json({
      flutterwaveEnabled: !!process.env.FLUTTERWAVE_SECRET_KEY,
      paystackEnabled: !!process.env.PAYSTACK_SECRET_KEY,
    });
  });

  app.get("/api/geo-pricing", async (req: any, res: Response) => {
    try {
      const countryCode = await getCountryFromIp(req);
      const region = getRegionFromCountry(countryCode);
      const pricing = getPricing(region);
      res.json({ countryCode, ...pricing });
    } catch (error) {
      res.json({ countryCode: "US", ...REGION_PRICING.default });
    }
  });

  app.get("/api/subscription/status", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      let [user] = await db.select().from(users).where(eq(users.id, userId));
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

      // Auto-expire non-Stripe subscriptions after 31 days
      if (!admin && user.subscriptionStatus === "active" && !user.stripeSubscriptionId && user.subscriptionActivatedAt) {
        const daysSince = (Date.now() - (user.subscriptionActivatedAt as Date).getTime()) / (1000 * 60 * 60 * 24);
        if (daysSince > 31) {
          await db.update(users).set({ subscriptionStatus: "expired" }).where(eq(users.id, userId));
          user = { ...user, subscriptionStatus: "expired" };
        }
      }

      const hasAccess = admin || user.subscriptionStatus === "active" || trialActive;

      res.json({
        isAdmin: admin,
        subscriptionStatus: admin ? "active" : (user.subscriptionStatus || "inactive"),
        subscriptionActivatedAt: user.subscriptionActivatedAt?.toISOString() || null,
        hasAccess,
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

  app.post("/api/subscription/pay-with-flutterwave", isAuthenticated, async (req: any, res: Response) => {
    const FLW_SECRET = process.env.FLUTTERWAVE_SECRET_KEY;
    if (!FLW_SECRET) return res.status(500).json({ message: "Flutterwave is not configured" });

    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });

      const countryCode = await getCountryFromIp(req);
      const region = getRegionFromCountry(countryCode);
      const pricing = getPricing(region);
      const amountUsd = pricing.amount / 100;

      const txRef = `ytshorts-${userId}-${Date.now()}`;
      const baseUrl = `${req.protocol}://${req.get("host")}`;

      const response = await fetch("https://api.flutterwave.com/v3/payments", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${FLW_SECRET}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tx_ref: txRef,
          amount: amountUsd,
          currency: "USD",
          redirect_url: `${baseUrl}/api/payment/flutterwave/callback`,
          customer: {
            email: user.email || `${userId}@user.local`,
            name: [user.firstName, user.lastName].filter(Boolean).join(" ") || "User",
          },
          customizations: {
            title: PLAN_NAME,
            description: `Monthly subscription (${pricing.region} pricing)`,
          },
          meta: { userId, region: pricing.region },
          payment_plan: null,
        }),
      });

      const data = await response.json() as any;
      if (data.status === "success" && data.data?.link) {
        res.json({ url: data.data.link, txRef });
      } else {
        console.error("Flutterwave init error:", data);
        res.status(500).json({ message: data.message || "Failed to initialize payment" });
      }
    } catch (error) {
      console.error("Flutterwave error:", error);
      res.status(500).json({ message: "Failed to create payment" });
    }
  });

  app.get("/api/payment/flutterwave/callback", async (req: any, res: Response) => {
    const FLW_SECRET = process.env.FLUTTERWAVE_SECRET_KEY;
    try {
      const { transaction_id, tx_ref, status } = req.query;
      if (status === "successful" && transaction_id && FLW_SECRET) {
        const verifyRes = await fetch(`https://api.flutterwave.com/v3/transactions/${transaction_id}/verify`, {
          headers: { Authorization: `Bearer ${FLW_SECRET}` },
        });
        const verifyData = await verifyRes.json() as any;

        if (verifyData.status === "success" && verifyData.data?.status === "successful") {
          const userId = verifyData.data?.meta?.userId || (tx_ref as string)?.split("-")[1];
          if (userId) {
            await db.update(users).set({
              subscriptionStatus: "active",
              subscriptionActivatedAt: new Date(),
              paymentProvider: "flutterwave",
              paymentReference: transaction_id as string,
            }).where(eq(users.id, userId));
            console.log(`[Flutterwave] Payment verified for user ${userId}, TX: ${transaction_id}`);
          }
        }
      }
      const baseUrl = `${req.protocol}://${req.get("host")}`;
      res.redirect(`${baseUrl}/?subscription=${status === "successful" ? "success" : "cancelled"}`);
    } catch (error) {
      console.error("Flutterwave callback error:", error);
      res.redirect("/?subscription=error");
    }
  });

  app.post("/api/payment/flutterwave/webhook", async (req: Request, res: Response) => {
    const FLW_SECRET = process.env.FLUTTERWAVE_SECRET_KEY;
    const FLW_HASH = process.env.FLUTTERWAVE_WEBHOOK_HASH;
    try {
      if (FLW_HASH) {
        const signature = req.headers["verif-hash"];
        if (signature !== FLW_HASH) {
          return res.status(401).json({ message: "Invalid webhook signature" });
        }
      }

      const { event, data } = req.body;
      if (event === "charge.completed" && data?.status === "successful") {
        const userId = data.meta?.userId;
        if (userId && FLW_SECRET) {
          const verifyRes = await fetch(`https://api.flutterwave.com/v3/transactions/${data.id}/verify`, {
            headers: { Authorization: `Bearer ${FLW_SECRET}` },
          });
          const verifyData = await verifyRes.json() as any;
          if (verifyData.status === "success" && verifyData.data?.status === "successful") {
            await db.update(users).set({
              subscriptionStatus: "active",
              subscriptionActivatedAt: new Date(),
              paymentProvider: "flutterwave",
              paymentReference: String(data.id),
            }).where(eq(users.id, userId));
            console.log(`[Flutterwave Webhook] Activated user ${userId}`);
          }
        }
      }
      res.status(200).json({ received: true });
    } catch (error) {
      console.error("Flutterwave webhook error:", error);
      res.status(200).json({ received: true });
    }
  });

  app.post("/api/subscription/pay-with-paystack", isAuthenticated, async (req: any, res: Response) => {
    const PS_SECRET = process.env.PAYSTACK_SECRET_KEY;
    if (!PS_SECRET) return res.status(500).json({ message: "Paystack is not configured" });

    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });

      const countryCode = await getCountryFromIp(req);
      const region = getRegionFromCountry(countryCode);
      const pricing = getPricing(region);

      const isNigeria = countryCode === "NG";
      let amountMinor: number;
      let currency: string;

      if (isNigeria) {
        const ngnRate = 1600;
        amountMinor = Math.round((pricing.amount / 100) * ngnRate * 100);
        currency = "NGN";
      } else {
        amountMinor = pricing.amount;
        currency = "USD";
      }

      const reference = `ytshorts-${userId}-${Date.now()}`;
      const baseUrl = `${req.protocol}://${req.get("host")}`;

      const response = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${PS_SECRET}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: user.email || `${userId}@user.local`,
          amount: amountMinor,
          currency,
          reference,
          callback_url: `${baseUrl}/api/payment/paystack/callback`,
          metadata: {
            userId,
            region: pricing.region,
            custom_fields: [
              { display_name: "Plan", variable_name: "plan", value: PLAN_NAME },
            ],
          },
        }),
      });

      const data = await response.json() as any;
      if (data.status && data.data?.authorization_url) {
        res.json({ url: data.data.authorization_url, reference });
      } else {
        console.error("Paystack init error:", data);
        res.status(500).json({ message: data.message || "Failed to initialize payment" });
      }
    } catch (error) {
      console.error("Paystack error:", error);
      res.status(500).json({ message: "Failed to create payment" });
    }
  });

  app.get("/api/payment/paystack/callback", async (req: any, res: Response) => {
    const PS_SECRET = process.env.PAYSTACK_SECRET_KEY;
    try {
      const { reference, trxref } = req.query;
      const ref = (reference || trxref) as string;
      if (ref && PS_SECRET) {
        const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(ref)}`, {
          headers: { Authorization: `Bearer ${PS_SECRET}` },
        });
        const verifyData = await verifyRes.json() as any;

        if (verifyData.status && verifyData.data?.status === "success") {
          const userId = verifyData.data?.metadata?.userId;
          if (userId) {
            await db.update(users).set({
              subscriptionStatus: "active",
              subscriptionActivatedAt: new Date(),
              paymentProvider: "paystack",
              paymentReference: ref,
            }).where(eq(users.id, userId));
            console.log(`[Paystack] Payment verified for user ${userId}, ref: ${ref}`);
          }
        }
      }
      const baseUrl = `${req.protocol}://${req.get("host")}`;
      res.redirect(`${baseUrl}/?subscription=success`);
    } catch (error) {
      console.error("Paystack callback error:", error);
      res.redirect("/?subscription=error");
    }
  });

  app.post("/api/payment/paystack/webhook", async (req: Request, res: Response) => {
    const PS_SECRET = process.env.PAYSTACK_SECRET_KEY;
    try {
      const crypto = await import("crypto");
      if (PS_SECRET) {
        const hash = crypto.createHmac("sha512", PS_SECRET).update(JSON.stringify(req.body)).digest("hex");
        if (hash !== req.headers["x-paystack-signature"]) {
          return res.status(401).json({ message: "Invalid signature" });
        }
      }

      const { event, data } = req.body;
      if (event === "charge.success" && data?.status === "success") {
        const userId = data.metadata?.userId;
        if (userId) {
          await db.update(users).set({
            subscriptionStatus: "active",
            subscriptionActivatedAt: new Date(),
            paymentProvider: "paystack",
            paymentReference: data.reference,
          }).where(eq(users.id, userId));
          console.log(`[Paystack Webhook] Activated user ${userId}`);
        }
      }
      res.status(200).json({ received: true });
    } catch (error) {
      console.error("Paystack webhook error:", error);
      res.status(200).json({ received: true });
    }
  });

  app.post("/api/subscription/crypto-payment", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const { txHash } = req.body;
      if (!txHash) return res.status(400).json({ message: "Transaction hash is required" });

      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });

      console.log(`[Crypto Payment] User: ${user.email || userId} | TX: ${txHash}`);

      await db.update(users).set({
        subscriptionStatus: "pending_crypto",
        paymentProvider: "crypto",
        paymentReference: txHash,
      }).where(eq(users.id, userId));

      sendTelegramAlert(
        `💰 <b>New Crypto Payment</b>\n👤 ${user.email || userId}\n🔗 TX Hash: <code>${txHash}</code>\n⚡ Action: Activate at /admin`
      );

      res.json({ success: true, message: "Payment submitted for verification" });
    } catch (error) {
      console.error("Crypto payment error:", error);
      res.status(500).json({ message: "Failed to submit payment" });
    }
  });

  app.post("/api/subscription/bank-transfer", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const { senderName } = req.body;
      if (!senderName) return res.status(400).json({ message: "Sender name is required" });

      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });

      console.log(`[Bank Transfer] User: ${user.email || userId} | Sender: ${senderName}`);

      await db.update(users).set({
        subscriptionStatus: "pending_bank",
        paymentProvider: "bank_transfer",
        paymentReference: senderName,
      }).where(eq(users.id, userId));

      sendTelegramAlert(
        `🏦 <b>New Bank Transfer</b>\n👤 ${user.email || userId}\n🏷️ Sender Name: <b>${senderName}</b>\n⚡ Action: Activate at /admin`
      );

      res.json({ success: true, message: "Transfer submitted for verification" });
    } catch (error) {
      console.error("Bank transfer error:", error);
      res.status(500).json({ message: "Failed to submit transfer" });
    }
  });

  app.post("/api/admin/activate-user", isAuthenticated, async (req: any, res: Response) => {
    try {
      const adminId = req.user.claims.sub;
      const [adminUser] = await db.select().from(users).where(eq(users.id, adminId));
      if (!adminUser || !isAdmin(adminUser.email)) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const { userId } = req.body;
      if (!userId) return res.status(400).json({ message: "User ID required" });

      await db.update(users).set({ subscriptionStatus: "active", subscriptionActivatedAt: new Date() }).where(eq(users.id, userId));
      res.json({ success: true, message: "User activated" });
    } catch (error) {
      console.error("Activate user error:", error);
      res.status(500).json({ message: "Failed to activate user" });
    }
  });

  app.post("/api/subscription/cancel", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) return res.status(404).json({ message: "User not found" });
      if (user.subscriptionStatus !== "active") {
        return res.status(400).json({ message: "No active subscription to cancel" });
      }
      await db.update(users).set({
        subscriptionStatus: "cancelled",
        subscriptionCancelledAt: new Date(),
      }).where(eq(users.id, userId));
      res.json({ success: true, message: "Subscription cancelled. Your access ends now." });
    } catch (error) {
      console.error("Cancel subscription error:", error);
      res.status(500).json({ message: "Failed to cancel subscription" });
    }
  });

  app.get("/api/admin/users", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const [currentUser] = await db.select().from(users).where(eq(users.id, userId));
      if (!currentUser || !isAdmin(currentUser.email)) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const allUsers = await db.select().from(users);

      const usersWithRole = allUsers.map(u => ({
        ...u,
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

  app.post("/api/stories/crypto-payment", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const { txHash } = req.body;
      if (!txHash) return res.status(400).json({ message: "Transaction hash is required" });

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

  app.post("/api/stories/bank-transfer", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const { senderName } = req.body;
      if (!senderName) return res.status(400).json({ message: "Sender name is required" });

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

  app.post("/api/admin/activate-stories", isAuthenticated, async (req: any, res: Response) => {
    try {
      const adminId = req.user.claims.sub;
      const [adminUser] = await db.select().from(users).where(eq(users.id, adminId));
      if (!adminUser || !isAdmin(adminUser.email)) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const { userId } = req.body;
      if (!userId) return res.status(400).json({ message: "User ID required" });

      await db.update(users).set({
        storiesAddon: true,
        storiesAddonStatus: "active",
      }).where(eq(users.id, userId));

      res.json({ success: true, message: "Stories add-on activated" });
    } catch (error) {
      console.error("Activate stories error:", error);
      res.status(500).json({ message: "Failed to activate stories add-on" });
    }
  });
}
