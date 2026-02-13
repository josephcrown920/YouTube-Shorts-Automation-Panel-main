// PayPal Web Integration - PayPal checkout for subscription payments
import { Request, Response } from "express";

const { PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET } = process.env;

let client: any = null;
let ordersController: any = null;
let oAuthAuthorizationController: any = null;

async function initPayPal() {
  if (client) return true;
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) return false;

  try {
    const sdk = await import("@paypal/paypal-server-sdk");
    client = new sdk.Client({
      clientCredentialsAuthCredentials: {
        oAuthClientId: PAYPAL_CLIENT_ID,
        oAuthClientSecret: PAYPAL_CLIENT_SECRET,
      },
      timeout: 0,
      environment: process.env.NODE_ENV === "production" ? sdk.Environment.Production : sdk.Environment.Sandbox,
      logging: { logLevel: sdk.LogLevel.Info, logRequest: { logBody: true }, logResponse: { logHeaders: true } },
    });
    ordersController = new sdk.OrdersController(client);
    oAuthAuthorizationController = new sdk.OAuthAuthorizationController(client);
    return true;
  } catch (e) {
    console.error("PayPal init failed:", e);
    return false;
  }
}

export async function getClientToken() {
  if (!(await initPayPal())) return null;
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString("base64");
  const { result } = await oAuthAuthorizationController.requestToken(
    { authorization: `Basic ${auth}` },
    { intent: "sdk_init", response_type: "client_token" },
  );
  return result.accessToken;
}

export async function createPaypalOrder(req: Request, res: Response) {
  if (!(await initPayPal())) return res.status(500).json({ error: "PayPal not configured" });
  try {
    const { amount, currency, intent } = req.body;
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: "Invalid amount." });
    }
    const collect = {
      body: {
        intent: intent || "CAPTURE",
        purchaseUnits: [{ amount: { currencyCode: currency || "USD", value: amount } }],
      },
      prefer: "return=minimal",
    };
    const { body, ...httpResponse } = await ordersController.createOrder(collect);
    const jsonResponse = JSON.parse(String(body));
    res.status(httpResponse.statusCode).json(jsonResponse);
  } catch (error) {
    console.error("Failed to create PayPal order:", error);
    res.status(500).json({ error: "Failed to create order." });
  }
}

export async function capturePaypalOrder(req: Request, res: Response) {
  if (!(await initPayPal())) return res.status(500).json({ error: "PayPal not configured" });
  try {
    const { orderID } = req.params;
    const { body, ...httpResponse } = await ordersController.captureOrder({ id: orderID, prefer: "return=minimal" });
    const jsonResponse = JSON.parse(String(body));
    res.status(httpResponse.statusCode).json(jsonResponse);
  } catch (error) {
    console.error("Failed to capture PayPal order:", error);
    res.status(500).json({ error: "Failed to capture order." });
  }
}

export async function loadPaypalDefault(req: Request, res: Response) {
  if (!(await initPayPal())) return res.status(500).json({ error: "PayPal not configured" });
  const clientToken = await getClientToken();
  res.json({ clientToken });
}

export function isPayPalConfigured(): boolean {
  return !!(PAYPAL_CLIENT_ID && PAYPAL_CLIENT_SECRET);
}
