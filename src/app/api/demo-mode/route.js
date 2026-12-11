export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(
    { enabled: process.env.VERCEL_ENV === "preview" },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
