import { NextRequest, NextResponse } from "next/server";
import { createLicenseKeyFromUserId } from "@/lib/account-server";
import { createEmptyUserUsage } from "@/drizzle/schema";
import { isRateLimited } from "@/lib/auth-rate-limit";
import { captureServerEvent } from "@/lib/server-analytics";
import { openConnectCode } from "@/lib/plugin-connect";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_IP = 20;

const EXPIRED_ERROR =
  "This sign-in link has expired or was already used. Choose Sign in with browser again.";

// Step 3 of the browser sign-in (see lib/plugin-connect.ts): the plugin trades
// the one-time code and its verifier for a license key.
export async function POST(req: NextRequest) {
  try {
    let body: { code?: unknown; verifier?: unknown };
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const code = typeof body.code === "string" ? body.code : "";
    const verifier = typeof body.verifier === "string" ? body.verifier : "";
    if (!code || !verifier) {
      return NextResponse.json(
        { success: false, error: "Code and verifier are required" },
        { status: 400 }
      );
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    if (isRateLimited(`plugin-connect:ip:${ip}`, MAX_ATTEMPTS_PER_IP, WINDOW_MS)) {
      await captureServerEvent("plugin_browser_signin_failed", { reason: "rate_limited" });
      return NextResponse.json(
        { success: false, error: "Too many attempts. Please try again later." },
        { status: 429 }
      );
    }

    const opened = openConnectCode(code, verifier);
    if ("reason" in opened) {
      await captureServerEvent("plugin_browser_signin_failed", { reason: opened.reason });
      return NextResponse.json(
        { success: false, error: EXPIRED_ERROR },
        { status: 400 }
      );
    }

    const { userId } = opened;
    const licenseKeyResult = await createLicenseKeyFromUserId(userId);
    if ("error" in licenseKeyResult) {
      await captureServerEvent("plugin_browser_signin_failed", { reason: "license_key_error" });
      return NextResponse.json(
        { success: false, error: licenseKeyResult.error },
        { status: 500 }
      );
    }

    await createEmptyUserUsage(userId);
    await captureServerEvent("plugin_browser_signin_succeeded", {}, userId);

    return NextResponse.json({
      success: true,
      licenseKey: licenseKeyResult.key.key,
      userId,
    });
  } catch (error) {
    console.error(
      "Error during plugin browser sign-in:",
      error instanceof Error ? error.name : "unknown"
    );
    return NextResponse.json(
      { success: false, error: "An error occurred during sign in" },
      { status: 500 }
    );
  }
}
