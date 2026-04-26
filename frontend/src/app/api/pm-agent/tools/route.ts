import { NextRequest } from "next/server";
import { meta } from "@/lib/mock-db";
import { listPMAgentTools } from "@/lib/pm-agent/tool-registry";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const actionType = req.nextUrl.searchParams.get("action_type") ?? undefined;
  const data = listPMAgentTools({ actionType });
  return Response.json({
    data,
    meta: meta({
      warnings: ["PM Agent tool registry is metadata-only; no tools execute from this endpoint."],
    }),
  });
}
