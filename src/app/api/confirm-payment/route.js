export const runtime = "nodejs";

import Stripe from "stripe";
import fs from "fs";
import path from "path";

function ensureDataFiles() {
  const dataDir = path.join(process.cwd(), "data");
  const countPath = path.join(dataDir, "count.json");
  const processedPath = path.join(dataDir, "processed.json");

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
  }

  if (!fs.existsSync(countPath)) {
    fs.writeFileSync(countPath, JSON.stringify({ count: 0 }, null, 2));
  }

  if (!fs.existsSync(processedPath)) {
    fs.writeFileSync(processedPath, JSON.stringify({ sessions: [] }, null, 2));
  }

  return { countPath, processedPath };
}

export async function POST(req) {
  if (process.env.VERCEL_ENV === "preview") {
    return Response.json(
      { error: "Payment confirmation is disabled in Preview deployments." },
      { status: 403 }
    );
  }

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const { sessionId } = await req.json();

    if (!sessionId) {
      return Response.json({ error: "Falta sessionId" }, { status: 400 });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== "paid") {
      return Response.json(
        { error: "El pago no está completado" },
        { status: 400 }
      );
    }

    const { countPath, processedPath } = ensureDataFiles();

    const countJson = JSON.parse(fs.readFileSync(countPath, "utf-8"));
    const processedJson = JSON.parse(fs.readFileSync(processedPath, "utf-8"));

    if (!processedJson.sessions.includes(sessionId)) {
      countJson.count += 1;
      processedJson.sessions.push(sessionId);

      fs.writeFileSync(countPath, JSON.stringify(countJson, null, 2));
      fs.writeFileSync(processedPath, JSON.stringify(processedJson, null, 2));
    }

    return Response.json({
      ok: true,
      count: countJson.count,
    });
  } catch (error) {
    console.error("CONFIRM PAYMENT ERROR:", error);
    return Response.json(
      { error: error.message || "No se pudo confirmar el pago" },
      { status: 500 }
    );
  }
}