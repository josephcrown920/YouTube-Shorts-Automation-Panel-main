import { chromium } from "playwright";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = process.env.APP_URL || "http://localhost:5000";
const OUTPUT_DIR = path.join(__dirname);
const VIDEO_PATH = path.join(OUTPUT_DIR, "onboarding-demo.webm");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MOCK_USER = {
  id: "demo-user-001",
  firstName: "Alex",
  lastName: "Creator",
  email: "alex@example.com",
  profileImageUrl: null,
};

const MOCK_SUB_NO_ACCESS = {
  isAdmin: false,
  subscriptionStatus: "inactive",
  hasAccess: false,
  trialActive: false,
  trialEndsAt: null,
  trialExpired: false,
  trialRemainingMs: 0,
  trialStartedAt: null,
};

const MOCK_SUB_TRIAL_ACTIVE = {
  isAdmin: false,
  subscriptionStatus: "trial",
  hasAccess: true,
  trialActive: true,
  trialEndsAt: new Date(Date.now() + 25 * 60 * 1000).toISOString(),
  trialExpired: false,
  trialRemainingMs: 25 * 60 * 1000,
  trialStartedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
};

const MOCK_YOUTUBE_STATUS = {
  connected: false,
  hasClientSecrets: true,
  channelInfo: null,
};

async function run() {
  console.log("Launching Chromium with video recording...");

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: OUTPUT_DIR, size: { width: 1280, height: 720 } },
  });

  const page = await context.newPage();

  try {
    // ── Screen 1: Landing page (unauthenticated) ──────────────────────────
    console.log("Screen 1: Landing page");
    await context.route("**/api/auth/user", (r) => r.fulfill({ status: 401, body: "" }));

    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await sleep(2500);

    await page.evaluate(() => window.scrollTo({ top: 400, behavior: "smooth" }));
    await sleep(1400);
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: "smooth" }));
    await sleep(1400);
    await page.evaluate(() => window.scrollTo({ top: 1300, behavior: "smooth" }));
    await sleep(1400);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await sleep(1000);

    await page.locator('[data-testid="button-get-started"]').hover();
    await sleep(1500);
    await page.locator('[data-testid="button-login-nav"]').hover();
    await sleep(1500);

    // ── Screen 2: Subscribe page (authenticated, no subscription) ─────────
    console.log("Screen 2: Subscribe page");
    await context.unroute("**/api/auth/user");
    await context.route("**/api/auth/user", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(MOCK_USER) })
    );
    await context.route("**/api/subscription/status", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(MOCK_SUB_NO_ACCESS) })
    );
    await context.route("**/api/geo-pricing", (r) =>
      r.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          countryCode: "US", region: "north_america", currency: "USD",
          amount: 5, symbol: "$", display: "$5", cryptoAmount: "$5",
          storiesAmount: 3, storiesDisplay: "$3",
        }),
      })
    );

    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await sleep(3000);

    await page.evaluate(() => window.scrollTo({ top: 350, behavior: "smooth" }));
    await sleep(1500);
    await page.evaluate(() => window.scrollTo({ top: 750, behavior: "smooth" }));
    await sleep(1500);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await sleep(1000);

    // ── Screen 3: Onboarding wizard (/onboarding — public route) ──────────
    console.log("Screen 3: Onboarding wizard");
    await page.goto(`${BASE_URL}/onboarding`, { waitUntil: "networkidle" });
    await sleep(2500);

    await page.evaluate(() => window.scrollTo({ top: 200, behavior: "smooth" }));
    await sleep(1000);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await sleep(800);

    // Step 1: Create Google Cloud Project
    const createBtn = page.locator("button").filter({ hasText: /Create Project/i }).first();
    if (await createBtn.isVisible()) {
      await createBtn.click();
      await sleep(3000);
    }
    const continue1 = page.locator("button").filter({ hasText: /Continue/i }).first();
    if (await continue1.isVisible()) {
      await continue1.click();
      await sleep(1200);
    }

    // Step 2: Enable YouTube Data API
    const enableBtn = page.locator("button").filter({ hasText: /Enable YouTube/i }).first();
    if (await enableBtn.isVisible()) {
      await enableBtn.click();
      await sleep(2500);
    }
    const continue2 = page.locator("button").filter({ hasText: /Continue/i }).first();
    if (await continue2.isVisible()) {
      await continue2.click();
      await sleep(1200);
    }

    // Step 3: Generate OAuth Credentials
    const genBtn = page.locator("button").filter({ hasText: /Generate OAuth/i }).first();
    if (await genBtn.isVisible()) {
      await genBtn.click();
      await sleep(3000);
    }
    const continue3 = page.locator("button").filter({ hasText: /Continue/i }).first();
    if (await continue3.isVisible()) {
      await continue3.click();
      await sleep(1200);
    }

    // Step 4: Save Credentials
    const saveBtn = page.locator("button").filter({ hasText: /Save Credentials/i }).first();
    if (await saveBtn.isVisible()) {
      await saveBtn.click();
      await sleep(2200);
    }
    const continue4 = page.locator("button").filter({ hasText: /Continue to Pricing/i }).first();
    if (await continue4.isVisible()) {
      await continue4.click();
      await sleep(1200);
    }

    // Step 5: Plan selection (auto-detects region)
    await sleep(3000);

    // ── Screen 4: YouTube Connect (/youtube) ──────────────────────────────
    console.log("Screen 4: YouTube Connect page");
    await context.unroute("**/api/subscription/status");
    await context.route("**/api/subscription/status", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(MOCK_SUB_TRIAL_ACTIVE) })
    );
    await context.route("**/api/youtube/status", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(MOCK_YOUTUBE_STATUS) })
    );
    await context.route("**/api/youtube/connect", (r) =>
      r.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          authUrl: "https://accounts.google.com/o/oauth2/v2/auth?client_id=demo&scope=https://www.googleapis.com/auth/youtube.upload&response_type=code",
        }),
      })
    );

    await page.goto(`${BASE_URL}/youtube`, { waitUntil: "networkidle" });
    await sleep(3000);

    await page.evaluate(() => window.scrollTo({ top: 300, behavior: "smooth" }));
    await sleep(1200);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    await sleep(1000);

    const connectBtn = page.locator('[data-testid="button-connect-youtube"]');
    if (await connectBtn.isVisible()) {
      await connectBtn.click();
      await sleep(2500);
    }

    const authInput = page.locator('[data-testid="input-auth-code"]');
    if (await authInput.isVisible()) {
      await authInput.click();
      await sleep(800);
      await authInput.fill("4/0AY0e-g7DEMO_AUTH_CODE_FOR_VERIFICATION_REVIEW");
      await sleep(2000);
    }

    const submitBtn = page.locator('[data-testid="button-submit-code"]');
    if (await submitBtn.isVisible()) {
      await submitBtn.hover();
      await sleep(1500);
    }

    console.log("Recording complete.");
    await sleep(1000);

  } finally {
    const videoFile = await page.video()?.path();
    await context.close();
    await browser.close();

    if (videoFile && fs.existsSync(videoFile)) {
      if (videoFile !== VIDEO_PATH) {
        fs.renameSync(videoFile, VIDEO_PATH);
      }
      console.log(`Video saved to: ${VIDEO_PATH}`);
    } else {
      const files = fs
        .readdirSync(OUTPUT_DIR)
        .filter((f) => f.endsWith(".webm") && f !== "onboarding-demo.webm")
        .map((f) => ({ name: f, mtime: fs.statSync(path.join(OUTPUT_DIR, f)).mtime }))
        .sort((a, b) => b.mtime - a.mtime);

      if (files.length > 0) {
        fs.renameSync(path.join(OUTPUT_DIR, files[0].name), VIDEO_PATH);
        console.log(`Video saved to: ${VIDEO_PATH}`);
      } else {
        console.error("No video file found.");
        process.exit(1);
      }
    }
  }
}

run().catch((err) => {
  console.error("Recording failed:", err);
  process.exit(1);
});
