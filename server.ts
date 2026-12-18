import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  : null;

const PRIVACY_ASSISTANT_INSTRUCTION = `Tu es l'assistant spécialisé en confidentialité et hygiène numérique de ClairAlias, une application française conçue pour aider les utilisateurs d'iOS et d'iCloud+ à trier, désactiver ou supprimer par lots leurs adresses « Masquer mon e-mail » (Hide My Email).

Règles fondamentales de tes réponses :
1. Réponds toujours en français, de manière claire, précise, structurée et concise (sans jargon inutile).
2. Ne prétends jamais qu'une application tierce peut se connecter directement à Apple ID par API officielle : explique honnêtement qu'Apple ne propose aucune API publique pour Hide My Email, et que demander le mot de passe Apple ID ou les cookies de session sur un serveur tiers serait dangereux.
3. Explique comment l'approche locale de ClairAlias protège les données : les alias restent dans le navigateur (localStorage), l'export se fait via un snippet lisible exécuté par l'utilisateur directement sur icloud.com/icloudplus/ (endpoint interne hme/list), et la désactivation/suppression groupée passe par un script auditable avec mode simulation (DRY_RUN) exécuté localement dans le navigateur connecté à iCloud.
4. Rappelle la différence essentielle sur iOS / iCloud+ :
   - Désactiver un alias : arrête immédiatement la réception d'e-mails, mais l'adresse reste réservée et réactivable dans Réglages > iCloud > Masquer mon e-mail. Utile pour vérifier si un service manque avant de supprimer.
   - Supprimer un alias : action définitive après désactivation, l'adresse est supprimée et les e-mails rebondissent.
5. Lorsque l'utilisateur te fournit une liste de domaines ou libellés (jamais d'adresses personnelles), aide-le à classer :
   - À conserver impérativement (banques, impôts, santé, administration, comptes principaux).
   - À désactiver d'abord (e-commerce occasionnel, anciens abonnements, services douteux).
   - À supprimer (essais gratuits expirés, concours, Wi-Fi publics, newsletters indésirables).`;

interface ChatMessagePayload {
  role: "user" | "assistant";
  content: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/chat", async (req, res) => {
    if (!ai) {
      res.status(503).json({
        error:
          "Clé API Gemini non configurée côté serveur. Vérifiez les paramètres Secrets.",
      });
      return;
    }

    const body = req.body as {
      messages?: ChatMessagePayload[];
    };

    const messages = Array.isArray(body?.messages) ? body.messages : [];
    if (messages.length === 0) {
      res.status(400).json({ error: "Le message ne peut pas être vide." });
      return;
    }

    const sanitized = messages
      .filter(
        (m) =>
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          m.content.trim().length > 0
      )
      .slice(-20);

    if (sanitized.length === 0) {
      res.status(400).json({ error: "Historique de conversation invalide." });
      return;
    }

    try {
      const inputTurns = sanitized.map((m) =>
        m.role === "user"
          ? {
              type: "user_input" as const,
              content: [{ type: "text" as const, text: m.content.trim() }],
            }
          : {
              type: "model_output" as const,
              content: [{ type: "text" as const, text: m.content.trim() }],
            }
      );

      let lastErr: unknown = null;
      let reply: string | undefined;

      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const interaction = await ai.interactions.create({
            model: "gemini-4-hydrogen",
            input: inputTurns,
            system_instruction: PRIVACY_ASSISTANT_INSTRUCTION,
            generation_config: {
              thinking_level: "low",
            },
            store: false,
          });
          reply = interaction.output_text?.trim();
          lastErr = null;
          break;
        } catch (err: unknown) {
          lastErr = err;
          const msg = err instanceof Error ? err.message : String(err);
          const isTransient =
            msg.includes("503") ||
            msg.includes("429") ||
            msg.includes("UNAVAILABLE") ||
            msg.includes("high demand");
          if (!isTransient || attempt === 2) break;
          await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        }
      }

      if (lastErr) {
        throw lastErr;
      }

      if (!reply) {
        res.status(502).json({
          error: "L'assistant n'a renvoyé aucune réponse exploitable.",
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const rawMsg =
        err instanceof Error
          ? err.message
          : "Erreur inattendue lors de l'appel à l'assistant.";
      const friendlyMsg = rawMsg.includes("503") || rawMsg.includes("high demand")
        ? "Le service IA est momentanément saturé. Réessayez dans quelques secondes."
        : rawMsg;
      res.status(500).json({ error: friendlyMsg });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });

    app.use(async (req, res, next) => {
      if (req.url === "/@vite/client" || req.url?.startsWith("/@vite/client?")) {
        try {
          const transformed = await vite.transformRequest("/@vite/client");
          if (transformed?.code) {
            const safeCode = transformed.code.replace(
              "transport.connect(createHMRHandler(handleMessage));",
              "/* HMR WebSocket disabled in preview */"
            );
            res.setHeader("Content-Type", "application/javascript");
            res.end(safeCode);
            return;
          }
        } catch {
          // Fall through to vite.middlewares
        }
      }
      next();
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*all", (_req, res) => {
      const indexFile = path.join(distPath, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build introuvable. Exécutez npm run build.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ClairAlias server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
