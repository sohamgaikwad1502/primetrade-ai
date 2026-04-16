import { NextResponse } from "next/server";
import { z } from "zod";
import Task from "@/models/Task";
import { getAuthUser } from "@/lib/auth";

const createSchema = z.object({
  title: z.string().trim().min(2),
  detail: z.string().trim().max(500).optional(),
});

export async function GET(request) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const filter = user.role === "admin" ? {} : { owner: user._id };
  const items = await Task.find(filter).sort({ createdAt: -1 });
  return NextResponse.json({ items });
}

export async function POST(request) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid input', fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { title, detail } = parsed.data;
  const task = await Task.create({
    title: title.trim(),
    detail: detail?.trim(),
    owner: user._id,
  });

  return NextResponse.json({ item: task }, { status: 201 });
}
