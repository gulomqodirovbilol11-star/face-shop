import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function apiError(
  message: string,
  status: number = 400,
  code: string = "BAD_REQUEST",
  details?: unknown
) {
  return NextResponse.json(
    {
      error: message,
      code,
      ...(details !== undefined ? { details } : {}),
    },
    { status }
  );
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    const first = err.errors[0];
    return apiError(
      first?.message || "Kiritilgan ma'lumot noto'g'ri",
      400,
      "VALIDATION_ERROR",
      err.flatten().fieldErrors
    );
  }
  console.error("[FACE_SHOP API ERROR]", err);
  return apiError("Serverda ichki xatolik yuz berdi", 500, "INTERNAL_ERROR");
}
