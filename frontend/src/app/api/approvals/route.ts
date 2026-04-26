import { db, meta } from "@/lib/data-source";
import { listPMAgentApprovals } from "@/lib/pm-agent/persistence";

export async function GET() {
  const byId = new Map(
    [...listPMAgentApprovals(), ...db.listApprovals()].map((approval) => [
      approval.approval_id,
      approval,
    ]),
  );
  const data = Array.from(byId.values()).sort((a, b) =>
    b.requested_at.localeCompare(a.requested_at),
  );
  return Response.json({ data, meta: meta() });
}
