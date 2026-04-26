import { ZodError, type z } from "zod";

export async function parseRequest<TSchema extends z.ZodTypeAny>(
  req: Request,
  schema: TSchema,
): Promise<
  | { ok: true; data: z.infer<TSchema> }
  | { ok: false; response: Response }
> {
  try {
    const rawBody = await req.text();
    const payload = rawBody.trim().length > 0 ? JSON.parse(rawBody) : {};
    return { ok: true, data: schema.parse(payload) };
  } catch (error) {
    if (error instanceof ZodError) {
      return {
        ok: false,
        response: Response.json(
          {
            error: {
              message: error.issues[0]?.message ?? "Invalid request",
              code: "VALIDATION_ERROR",
            },
          },
          { status: 400 },
        ),
      };
    }

    return {
      ok: false,
      response: Response.json(
        { error: { message: "Bad request", code: "BAD_REQUEST" } },
        { status: 400 },
      ),
    };
  }
}

export function notFound(message: string) {
  return Response.json({ error: { message, code: "NOT_FOUND" } }, { status: 404 });
}

export function idempotencyKey(
  req: Request,
  body: { idempotency_key?: string | null },
): string | undefined {
  return body.idempotency_key ?? req.headers.get("idempotency-key") ?? undefined;
}
