import Stripe from "stripe";
import type { Express, Request, Response } from "express";
import { isAuthenticated } from "./replit_integrations/auth";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

function getStripe(): Stripe | null {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

const PRICE_AMOUNT = 500;
const PRICE_CURRENCY = "usd";
const PLAN_NAME = "OTM Pro Monthly";

function isAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  const adminEmails = (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map(e => e.trim());
  return adminEmails.includes(email.toLowerCase());
}

export function registerStripeRoutes(app: Express) {
  app.get("/api/subscription/status", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));

      if (!user) return res.status(404).json({ message: "User not found" });

      const admin = isAdmin(user.email);
      res.json({
        isAdmin: admin,
        subscriptionStatus: admin ? "active" : (user.subscriptionStatus || "inactive"),
        hasAccess: admin || user.subscriptionStatus === "active",
        stripeCustomerId: user.stripeCustomerId,
      });
    } catch (error) {
      console.error("Subscription status error:", error);
      res.status(500).json({ message: "Failed to get subscription status" });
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

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: "subscription",
        line_items: [{
          price_data: {
            currency: PRICE_CURRENCY,
            product_data: { name: PLAN_NAME, description: "Unlimited YouTube Shorts uploads & AI captions" },
            unit_amount: PRICE_AMOUNT,
            recurring: { interval: "month" },
          },
          quantity: 1,
        }],
        success_url: `${req.protocol}://${req.hostname}/?subscription=success`,
        cancel_url: `${req.protocol}://${req.hostname}/?subscription=cancelled`,
        metadata: { userId },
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

  app.get("/api/admin/users", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user.claims.sub;
      const [currentUser] = await db.select().from(users).where(eq(users.id, userId));
      if (!currentUser || !isAdmin(currentUser.email)) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const allUsers = await db.select().from(users);
      const adminEmails = (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map(e => e.trim());

      const usersWithRole = allUsers.map(u => ({
        ...u,
        isAdmin: isAdmin(u.email),
        hasAccess: isAdmin(u.email) || u.subscriptionStatus === "active",
      }));

      const totalUsers = allUsers.length;
      const activeSubscribers = allUsers.filter(u => u.subscriptionStatus === "active" && !isAdmin(u.email)).length;
      const revenue = activeSubscribers * 5;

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
}
