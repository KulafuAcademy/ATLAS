import { parseAttemptsQuery } from "@/lib/dashboard/query";
import { queryAttempts } from "@/lib/dashboard/server";
import { requireStaff } from "@/lib/staff-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { response } = await requireStaff();
  if (response) return response;
  const query = parseAttemptsQuery(request.url);
  if (!query) return Response.json({ error: "Invalid item, sound focus, limit or date range." }, { status: 400 });
  try {
    const rows = await queryAttempts(query);
    return Response.json({ rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("dashboard attempts failed", error);
    return Response.json({ error: "Could not load attempts." }, { status: 502 });
  }
}
