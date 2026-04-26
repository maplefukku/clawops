import { NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { db, meta } from "@/lib/mock-db";

const PMMessageRequestZ = z.object({
  prompt: z.string().trim().min(1).max(4000),
});

export async function POST(req: NextRequest) {
  let parsed: z.infer<typeof PMMessageRequestZ>;
  try {
    parsed = PMMessageRequestZ.parse(await req.json());
  } catch (err) {
    if (err instanceof ZodError) {
      return Response.json(
        {
          error: {
            message: err.issues[0]?.message ?? "Invalid request",
            code: "VALIDATION_ERROR",
          },
        },
        { status: 400 },
      );
    }
    return Response.json(
      { error: { message: "Bad request", code: "BAD_REQUEST" } },
      { status: 400 },
    );
  }

  const data = db.appendPMConversation(parsed.prompt);
  return Response.json({ data, meta: meta() });
}
