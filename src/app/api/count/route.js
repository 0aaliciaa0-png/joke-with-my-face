export const runtime = "nodejs";

import fs from "fs";
import path from "path";

export async function GET() {
  if (process.env.VERCEL_ENV === "preview") {
    return new Response(JSON.stringify({ count: 0 }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  }

  try {
    const filePath = path.join(process.cwd(), "data", "count.json");

    if (!fs.existsSync(filePath)) {
      return new Response(JSON.stringify({ count: 0 }), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
      });
    }

    const file = fs.readFileSync(filePath, "utf-8");
    const json = JSON.parse(file || '{"count":0}');

    return new Response(JSON.stringify({ count: json.count ?? 0 }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("COUNT API ERROR:", error);
    return new Response(JSON.stringify({ count: 0 }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  }
}