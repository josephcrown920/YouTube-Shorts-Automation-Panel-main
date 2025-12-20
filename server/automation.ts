import { exec, spawn } from "child_process";
import path from "path";
import fs from "fs";
import { promisify } from "util";

const execAsync = promisify(exec);

interface AutomationStatus {
  running: boolean;
  startTime?: Date;
  processId?: number;
  lastError?: string;
}

let automationProcess: ReturnType<typeof spawn> | null = null;
let automationStatus: AutomationStatus = { running: false };

export async function startAutomation(): Promise<AutomationStatus> {
  if (automationStatus.running) {
    return automationStatus;
  }

  try {
    const scriptPath = path.join(process.cwd(), "automation", "youtube_automation.py");

    if (!fs.existsSync(scriptPath)) {
      throw new Error(`Automation script not found at ${scriptPath}`);
    }

    // Check for Google credentials in environment
    if (!process.env.GOOGLE_CREDENTIALS_JSON) {
      throw new Error(
        "GOOGLE_CREDENTIALS_JSON environment variable not set. Please add your Google OAuth credentials."
      );
    }

    // Start the Python automation script
    automationProcess = spawn("python3", [scriptPath], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        PYTHONUNBUFFERED: "1",
      },
      stdio: ["inherit", "pipe", "pipe"],
    });

    automationProcess.stdout?.on("data", (data) => {
      console.log(`[Automation] ${data.toString()}`);
    });

    automationProcess.stderr?.on("data", (data) => {
      console.error(`[Automation Error] ${data.toString()}`);
    });

    automationProcess.on("error", (err) => {
      automationStatus.running = false;
      automationStatus.lastError = err.message;
      console.error("Failed to start automation:", err);
    });

    automationProcess.on("exit", (code) => {
      automationStatus.running = false;
      console.log(`Automation process exited with code ${code}`);
    });

    automationStatus = {
      running: true,
      startTime: new Date(),
      processId: automationProcess.pid,
    };

    console.log("YouTube automation started");
    return automationStatus;
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    automationStatus = {
      running: false,
      lastError: error,
    };
    throw err;
  }
}

export async function stopAutomation(): Promise<AutomationStatus> {
  if (!automationProcess || !automationStatus.running) {
    return automationStatus;
  }

  return new Promise((resolve) => {
    if (automationProcess) {
      automationProcess.kill("SIGTERM");

      const timeout = setTimeout(() => {
        if (automationProcess) {
          automationProcess.kill("SIGKILL");
        }
      }, 5000);

      automationProcess.on("exit", () => {
        clearTimeout(timeout);
        automationStatus.running = false;
        automationProcess = null;
        resolve(automationStatus);
      });
    }
  });
}

export function getAutomationStatus(): AutomationStatus {
  return automationStatus;
}
