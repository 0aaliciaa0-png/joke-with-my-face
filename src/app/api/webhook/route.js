export const runtime = "nodejs";

import Stripe from "stripe";
import fs from "fs";
import path from "path";

export async function POST(req) {
  if (process.env.VERCEL_ENV === "preview") {
    return new Response("Preview webhook ignored", { status: 200 });
  }

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const body = await req.text();
    const sig = req.headers.get("stripe-signature");

    let event;

    try {
      event = stripe.webhooks.constructEvent(
        body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      console.error("WEBHOOK SIGNATURE ERROR:", err.message);
      return new Response(`Webhook signature error: ${err.message}`, {
        status: 400,
      });
    }

    if (event.type === "checkout.session.completed") {
      const filePath = path.join(process.cwd(), "data", "count.json");

      if (!fs.existsSync(filePath)) {
        throw new Error(`count.json no existe en: ${filePath}`);
      }

      const file = fs.readFileSync(filePath, "utf-8");

      if (!file || file.trim() === "") {
        throw new Error("count.json está vacío");
      }

      const json = JSON.parse(file);

      if (typeof json.count !== "number") {
        throw new Error("count.json no tiene un campo count numérico");
      }

      json.count += 1;

      fs.writeFileSync(filePath, JSON.stringify(json, null, 2));
    }

    return new Response("ok", { status: 200 });
  } catch (error) {
    console.error("WEBHOOK FATAL ERROR:", error);
    return new Response(
      `Webhook fatal error: ${error.message || "desconocido"}`,
      { status: 500 }
    );
  }
}