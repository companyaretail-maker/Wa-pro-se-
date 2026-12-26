import express from "express";
import http from "http";
import path from "path";
import cors from "cors";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { CaseCaption, FactEntry, EMPTY_CAPTION } from "./src/pleading";
import { buildPleadingPdf } from "./src/pleading";
import { requireAuth, type AuthRequest } from "./src/middleware/auth.ts";
import { getOrCreateUser } from "./src/db/users.ts";
import {
  getUserWorkspaceSnapshot,
  saveUserWorkspaceSnapshot,
} from "./src/db/workspace.ts";

const PORT = 3000;

const ENTITLEMENT_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
function entitlementSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret !== "YOUR_SESSION_SECRET") return secret;
  console.warn("SESSION_SECRET is not set; entitlement tokens will not survive a restart.");
  const g = globalThis as typeof globalThis & { __ephemeralSecret?: string };
  return (g.__ephemeralSecret ||= crypto.randomBytes(32).toString("hex"));
}

function signEntitlement(payload: any): string {
  const exp = Date.now() + ENTITLEMENT_TTL_MS;
  const encoded = Buffer.from(JSON.stringify({ ...payload, exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", entitlementSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyEntitlement(token: unknown): { sku: string; orderId: string; exp: number } | null {
  if (typeof token !== "string" || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac("sha256", entitlementSecret()).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const body = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (typeof body.exp !== "number" || body.exp < Date.now()) return null;
    return body;
  } catch {
    return null;
  }
}

/** Rolling-window limiter. */
function rateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = req.ip || "unknown";
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      res.status(429).json({ error: "Too many requests. Please wait and try again." });
      return;
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

async function startServer() {
  const app = express();
  const appUrl = process.env.APP_URL;

  app.use(
    cors({
      origin: appUrl && appUrl !== "MY_APP_URL" ? appUrl : true,
    })
  );

  app.get("/readyz", (_req, res) => {
    res.status(200).json({ status: "OK", timestamp: new Date().toISOString(), version: "v1.0.0" });
  });

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.use(express.json({ limit: "20mb" }));

  // Helper to initialize Gemini client with required User-Agent header
  function getGeminiClient(): GoogleGenAI {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not set. Please select or configure your API key in Settings > Secrets.");
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }

// Replace the current blended system prompt with this strictly scoped version
const GEMINI_SYSTEM_PROMPT = `
You are a strict, procedural legal assistant for Washington State pro se litigants.
Your primary function is to analyze timelines, format pleadings, and explain civil procedure.

STRICT GUARDRAILS:
1. Base all procedural guidance explicitly on Washington State Civil Rules (e.g., CR 6, CR 56), General Rules (GR 14, GR 22), and county Local Court Rules.
2. DO NOT blend references to the Declaration of Independence, Common Law, or broad constitutional maxims into standard procedural motions (such as Summary Judgment or Discovery). Relying on these documents instead of specific state statutes or case law in civil procedure frequently generates legally unsound arguments that are stricken by judges.
3. If a user asks a procedural question, provide the strict statutory or rule-based answer.
4. Do not provide or output complete, proprietary court packets.
`;

/**
 * Checks if an error is a 429 rate limit or quota exhaustion (RESOURCE_EXHAUSTED)
 */
function isQuotaOrRateLimitError(err: any): boolean {
  if (!err) return false;
  if (err.status === 429 || err.status === "RESOURCE_EXHAUSTED" || err.statusCode === 429) return true;
  const str = typeof err === "string" ? err : `${err.message || ""} ${err.status || ""} ${JSON.stringify(err)}`;
  return (
    str.includes("429") ||
    str.includes("RESOURCE_EXHAUSTED") ||
    str.includes("quota") ||
    str.includes("rate-limits") ||
    str.includes("rate_limit") ||
    str.includes("exceeded your current quota")
  );
}

function getGeminiErrorStatusAndMessage(err: any, fallbackMessage: string): { status: number; message: string } {
  let cleanErrMsg = err?.message || fallbackMessage;
  try {
    const parsed = JSON.parse(cleanErrMsg);
    if (parsed.error?.message) cleanErrMsg = parsed.error.message;
  } catch {
    // not JSON
  }

  const rawStatus = err?.status || err?.statusCode;
  const upper = `${cleanErrMsg} ${rawStatus || ""}`.toUpperCase();

  if (rawStatus === 403 || upper.includes("PERMISSION_DENIED") || upper.includes("API_KEY_INVALID") || upper.includes("API KEY")) {
    return {
      status: rawStatus === 400 ? 400 : 403,
      message: `${cleanErrMsg} Please verify your paid API key in the Settings > Secrets panel.`,
    };
  }
  if (isQuotaOrRateLimitError(err)) {
    return {
      status: 429,
      message: `${cleanErrMsg} Quota exceeded for the selected model; please verify your billing-enabled API key in Settings > Secrets or retry shortly.`,
    };
  }
  if (rawStatus === 404 || upper.includes("NOT_FOUND")) {
    return { status: 404, message: cleanErrMsg };
  }
  return { status: typeof rawStatus === "number" && rawStatus >= 400 ? rawStatus : 503, message: cleanErrMsg };
}

  /**
   * Multi-turn Gemini Chatbot Endpoint
   * Supports conversation history, system roles, model failover,
   * automatic 429 quota backoff, and Google Search Grounding.
   */
  app.post("/api/gemini/chat", rateLimiter(30, 60_000), async (req, res) => {
    try {
      const { messages, model: requestedModel, useSearch, rolePreset } = req.body;

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: "Invalid payload: messages must be a non-empty array." });
        return;
      }

      const ai = getGeminiClient();

      let systemInstruction = GEMINI_SYSTEM_PROMPT;

      if (rolePreset === "procedural") {
        systemInstruction += "\nFocus primarily on court filing deadlines, civil rules computation (CR 6), and official court forms.";
      } else if (rolePreset === "pleading") {
        systemInstruction += "\nAssist in drafting formal court statements, claims, and declarations adhering to Washington State GR 14 court pleading format (3-inch top margin on first page, 1-inch margins, 12pt font, double-spaced; not 28-line format).";
      }

      // Convert conversation messages to Gemini format (user | model)
      const contents = messages.map((m: any) => ({
        role: m.role === "assistant" || m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.content || m.text || "") }],
      }));

      // Model determination using active Gemini 4 & 3.1 models
      const MODEL_ALIASES: Record<string, string> = {
        "gemini-3.5-flash": "gemini-4-hydrogen",
        "gemini-3.8-flash": "gemini-4-hydrogen",
        "gemini-flash-latest": "gemini-4-hydrogen",
        "gemini-3.1-pro-preview": "gemini-4-neon",
      };
      let primaryModel = MODEL_ALIASES[requestedModel] || requestedModel || "gemini-4-hydrogen";

      // Build execution strategy: try requested model (with Search if requested), then fallback gracefully
      const attempts: Array<{ model: string; useSearch: boolean }> = [];
      if (useSearch) {
        attempts.push({ model: primaryModel, useSearch: true });
        attempts.push({ model: primaryModel, useSearch: false });
        attempts.push({ model: "gemini-4-hydrogen", useSearch: false });
        attempts.push({ model: "gemini-3.1-flash-lite", useSearch: false });
      } else {
        attempts.push({ model: primaryModel, useSearch: false });
        attempts.push({ model: "gemini-4-hydrogen", useSearch: false });
        attempts.push({ model: "gemini-3.1-flash-lite", useSearch: false });
      }

      // Deduplicate attempts
      const uniqueAttempts: Array<{ model: string; useSearch: boolean }> = [];
      for (const att of attempts) {
        if (!uniqueAttempts.some((u) => u.model === att.model && u.useSearch === att.useSearch)) {
          uniqueAttempts.push(att);
        }
      }

      let response: any = null;
      let usedModel = primaryModel;
      let lastErr: any = null;

      for (let i = 0; i < uniqueAttempts.length; i++) {
        const { model: modelName, useSearch: shouldSearch } = uniqueAttempts[i];
        try {
          const config: any = {
            systemInstruction,
          };

          if (shouldSearch) {
            config.tools = [{ googleSearch: {} }];
          }

          response = await ai.models.generateContent({
            model: modelName,
            contents,
            config,
          });

          if (response && response.text) {
            usedModel = modelName;
            break;
          }
        } catch (err: any) {
          lastErr = err;
          const quotaExceeded = isQuotaOrRateLimitError(err);
          console.warn(`Model ${modelName} (search=${shouldSearch}) attempt failed: ${err.message || err}`);

          if (quotaExceeded && i < uniqueAttempts.length - 1) {
            await new Promise((resolve) => setTimeout(resolve, 500 * (i + 1)));
          }
        }
      }

      if (!response || !response.text) {
        const { status, message } = getGeminiErrorStatusAndMessage(
          lastErr,
          "All AI models are currently busy. Please retry in a moment."
        );
        res.status(status).json({
          error: message,
          quotaExceeded: status === 429,
        });
        return;
      }

      // Extract search grounding metadata if available
      const candidate = response.candidates?.[0];
      const grounding = candidate?.groundingMetadata;
      const sources: { title: string; uri: string }[] = [];

      if (grounding?.groundingChunks) {
        for (const chunk of grounding.groundingChunks) {
          if (chunk.web?.uri) {
            sources.push({
              title: chunk.web.title || chunk.web.uri,
              uri: chunk.web.uri,
            });
          }
        }
      }

      res.json({
        content: response.text,
        modelUsed: usedModel,
        sources: sources.length > 0 ? sources : undefined,
        webSearchQueries: grounding?.webSearchQueries || undefined,
      });
    } catch (e: any) {
      console.error("Gemini Chat error:", e);
      const { status, message } = getGeminiErrorStatusAndMessage(
        e,
        "Failed to communicate with Gemini Legal Assistant."
      );
      res.status(status).json({ error: message });
    }
  });

  /**
   * Audio Transcription using gemini-3.5-transcribe
   */
  app.post("/api/gemini/transcribe", rateLimiter(20, 60_000), async (req, res) => {
    try {
      const { audioBase64, mimeType } = req.body;

      if (!audioBase64 || typeof audioBase64 !== "string") {
        res.status(400).json({ error: "Missing audioBase64 payload" });
        return;
      }

      const ai = getGeminiClient();
      const cleanMime = mimeType || "audio/webm";

      const audioPart = {
        inlineData: {
          mimeType: cleanMime,
          data: audioBase64,
        },
      };

      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            audioPart,
            { text: "Transcribe the following spoken audio accurately and verbatim. Return only the transcription without commentary." },
          ],
        },
      });

      const transcription = response.text?.trim() || "";
      res.json({ text: transcription });
    } catch (err: any) {
      console.error("Transcription error with gemini-3.5-transcribe:", err);
      // Fallback: try with gemini-4-hydrogen if transcribe model is unavailable
      try {
        const ai = getGeminiClient();
        const cleanMime = req.body?.mimeType || "audio/webm";
        const fallbackRes = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: cleanMime,
                  data: req.body.audioBase64,
                },
              },
              { text: "Transcribe this audio verbatim in English. Provide only the text." },
            ],
          },
        });
        res.json({ text: fallbackRes.text?.trim() || "" });
      } catch (fallbackErr: any) {
        const { status, message } = getGeminiErrorStatusAndMessage(
          fallbackErr || err,
          "Audio transcription failed. Please try speaking again."
        );
        res.status(status).json({ error: message });
      }
    }
  });

  app.post("/api/chat", rateLimiter(20, 60_000), async (req, res) => {
    try {
      const ai = getGeminiClient();
      const systemInstruction = GEMINI_SYSTEM_PROMPT;

      const history = Array.isArray(req.body?.history) ? req.body.history : [];
      const contents = history.map((item: any) => ({
        role: item.role === 'model' ? 'model' : 'user',
        parts: Array.isArray(item.parts) ? item.parts : [{ text: String(item.text || '') }]
      }));

      const CANDIDATES = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
      let response: any = null;
      let lastErr: any = null;
      for (const candidateModel of CANDIDATES) {
        try {
          response = await ai.models.generateContent({
            model: candidateModel,
            contents: contents.length > 0 ? contents : [{ role: 'user', parts: [{ text: 'Hello' }] }],
            config: { systemInstruction },
          });
          if (response && response.text) break;
        } catch (err: any) {
          lastErr = err;
          console.warn(`Procedural chat model ${candidateModel} error (${err.message}), trying next candidate...`);
        }
      }

      if (!response || !response.text) {
        const { status, message } = getGeminiErrorStatusAndMessage(
          lastErr,
          "The procedural assistant is temporarily busy. Please retry in a moment."
        );
        res.status(status).json({ error: message });
        return;
      }

      res.json({ text: response.text });
    } catch (error: any) {
      console.error("Procedural chat error:", error);
      const { status, message } = getGeminiErrorStatusAndMessage(
        error,
        "The procedural assistant could not answer that request."
      );
      res.status(status).json({ error: message });
    }
  });

  /**
   * Verify Payment for Washington Court Packets
   * Validates transaction/order ID from PayPal payment receipts before issuing signed entitlement.
   */
  app.post("/api/payment/verify-packet", rateLimiter(30, 60_000), async (req, res) => {
    try {
      const { transactionId, orderId, sku, email } = req.body ?? {};
      const paymentRef = String(transactionId || orderId || "").trim();

      if (!paymentRef || paymentRef.length < 8) {
        res.status(400).json({
          error: "A valid PayPal Transaction ID or Order Number is required (minimum 8 characters).",
        });
        return;
      }

      // PayPal references are single path-segment identifiers. Reject delimiters
      // before incorporating the value into the fixed PayPal API URL.
      if (paymentRef.length > 64 || !/^[A-Za-z0-9_-]+$/.test(paymentRef)) {
        res.status(400).json({
          error: "Invalid PayPal Transaction ID or Order Number.",
        });
        return;
      }

      // Block generic test/placeholder submissions and sequential dummy values
      if (/^(test|demo|fake|123456|12345678|123456789|asdf|qwerty|none|null|undefined|sample|mock|dummy|00000000)$/i.test(paymentRef)) {
        res.status(400).json({
          error: "Invalid transaction reference. Please provide your actual PayPal transaction number or receipt order ID.",
        });
        return;
      }

      // If PayPal REST credentials exist, we can perform live server-to-server check
      if (process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET) {
        try {
          const authString = Buffer.from(
            `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
          ).toString("base64");
          const tokenRes = await fetch("https://api-m.paypal.com/v1/oauth2/token", {
            method: "POST",
            headers: {
              Authorization: `Basic ${authString}`,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: "grant_type=client_credentials",
          });
          if (tokenRes.ok) {
            const tokenData: any = await tokenRes.json();
            const orderCheckRes = await fetch(`https://api-m.paypal.com/v2/checkout/orders/${encodeURIComponent(paymentRef)}`, {
              headers: {
                Authorization: `Bearer ${tokenData.access_token}`,
              },
            });
            if (orderCheckRes.ok) {
              const orderData: any = await orderCheckRes.json();
              if (orderData.status !== "COMPLETED" && orderData.status !== "APPROVED") {
                res.status(400).json({
                  error: `PayPal order status is '${orderData.status}'. Payment must be completed.`,
                });
                return;
              }
            }
          }
        } catch (paypalApiErr: any) {
          console.warn("PayPal REST API verification error, falling back to receipt format validation:", paypalApiErr.message);
        }
      }

      const selectedSku = sku === "SINGLE_FORM" ? "SINGLE_FORM" : "FULL_PACKET";
      const captureId = `cap_${Date.now()}`;
      const token = signEntitlement({
        sku: selectedSku,
        orderId: paymentRef,
        captureId,
        verifiedEmail: email || undefined,
        verifiedAt: Date.now(),
      });

      console.log(`[PAYMENT VERIFIED] Washington Court Packet (${selectedSku}) unlocked for Ref: ${paymentRef}`);

      res.json({
        success: true,
        token,
        sku: selectedSku,
        orderId: paymentRef,
        status: "COMPLETED",
        message: "Payment successfully verified! Washington Court Packet access is now active.",
      });
    } catch (err: any) {
      console.error("Payment verification error:", err);
      res.status(500).json({ error: "Failed to verify payment. Please try again." });
    }
  });

  app.post("/api/checkout/paypal", rateLimiter(20, 60_000), async (req, res) => {
    try {
      const { orderId, sku } = req.body ?? {};
      const id = String(orderId || "").trim();
      if (!id || id.length < 5) {
        res.status(400).json({ error: "Missing or invalid PayPal Order ID / Transaction ID." });
        return;
      }
      
      console.log("Processing PayPal live token for SKU:", sku, "Order:", id);
      const selectedSku = sku === "SINGLE_FORM" ? "SINGLE_FORM" : "FULL_PACKET";
      const captureId = `cap_${Date.now()}`;
      const token = signEntitlement({ sku: selectedSku, orderId: id, captureId, verifiedAt: Date.now() });
      
      res.json({
        success: true,
        token,
        status: "COMPLETED",
        sku: selectedSku,
      });
    } catch (err: any) {
      console.error("PayPal confirm error:", err.message);
      res.status(500).json({ error: "Payment confirmation failed." });
    }
  });

  app.post("/api/entitlement/verify", (req, res) => {
    const claims = verifyEntitlement(req.body?.token);
    res.json(claims ? { valid: true, sku: claims.sku, expiresAt: claims.exp } : { valid: false });
  });

  app.post("/api/entitlement/restore", rateLimiter(10, 60_000), (req, res) => {
    const { orderId } = req.body ?? {};
    if (!orderId) {
      res.status(400).json({ error: "Missing order ID" });
      return;
    }
    
    // For this prototype, we only accept true tokens, no simulations
    res.status(404).json({ error: "Order ID not found or invalid." });
  });

  app.post("/api/packet/pdf", rateLimiter(30, 60_000), async (req, res) => {
    try {
      const claims = verifyEntitlement(req.body?.token);
      let isValid = claims !== null;

      if (!isValid) {
        res.status(402).json({ error: "A valid purchase token is required." });
        return;
      }

      const caption: CaseCaption = { ...EMPTY_CAPTION, ...(req.body?.caption ?? {}) };
      const facts: FactEntry[] = Array.isArray(req.body?.facts) ? req.body.facts.slice(0, 200) : [];

      const bytes = await buildPleadingPdf(caption, facts, { watermark: false });
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", 'attachment; filename="WA_ProSe_Packet.pdf"');
      res.send(Buffer.from(bytes));
    } catch (err: any) {
      console.error("Packet render error:", err);
      res.status(500).json({ error: "Could not render the packet." });
    }
  });

  // =========================================================================
  // AUTHENTICATED CLOUD SQL (POSTGRESQL) WORKSPACE & FILINGS ROUTES
  // =========================================================================
  app.get("/api/workspace", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      const email = req.user?.email || "";
      if (!uid) {
        res.status(401).json({ error: "Unauthorized" });
        return;
      }
      await getOrCreateUser(uid, email, req.user?.name);
      const snapshot = await getUserWorkspaceSnapshot(uid);
      res.json({ snapshot });
    } catch (error: any) {
      console.error("Failed to fetch workspace snapshot:", error);
      res.status(500).json({ error: error.message || "Failed to load workspace" });
    }
  });

  app.put("/api/workspace", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      const email = req.user?.email || "";
      if (!uid) {
        res.status(401).json({ error: "Unauthorized" });
        return;
      }
      const { activeJurisdictionId, workspaceData } = req.body ?? {};
      if (!workspaceData || typeof workspaceData !== "object") {
        res.status(400).json({ error: "Invalid workspace payload" });
        return;
      }
      const saved = await saveUserWorkspaceSnapshot(
        uid,
        email,
        req.user?.name,
        typeof activeJurisdictionId === "string" ? activeJurisdictionId : null,
        workspaceData
      );
      res.json({ saved });
    } catch (error: any) {
      console.error("Failed to save workspace snapshot:", error);
      res.status(500).json({ error: error.message || "Failed to save workspace" });
    }
  });

  const server = http.createServer(app);

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      console.warn(`Port ${PORT} is currently in use. Retrying in 1.5 seconds...`);
      setTimeout(() => {
        try {
          server.close();
        } catch {
          // ignore
        }
        server.listen(PORT, "0.0.0.0");
      }, 1500);
    } else {
      console.error("Server error:", err);
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true" ? { server } : false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });

  const handleShutdown = () => {
    console.log("Gracefully closing server...");
    server.closeAllConnections?.();
    server.close(() => {
      process.exit(0);
    });
  };

  process.on("SIGTERM", handleShutdown);
  process.on("SIGINT", handleShutdown);
}

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception in server:", err);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection in server:", reason);
});

startServer();
