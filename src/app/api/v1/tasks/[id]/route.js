import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import Task from "@/models/Task";
import { getAuthUser } from "@/lib/auth";

const updateSchema = z.object({
  title: z.string().trim().min(2).optional(),
  detail: z.string().trim().max(500).optional(),
  done: z.boolean().optional(),
});

function canAccess(user, task) {
  if (user.role === 'admin') return true;
  return task.owner.toString() === user._id.toString();
}

export async function GET(request, { params }) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const task = await Task.findById(id);
  if (!task) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!canAccess(user, task)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ item: task });
}

export async function PATCH(request, { params }) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const updates = parsed.data;
  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No changes" }, { status: 400 });
  }

  const task = await Task.findById(id);
  if (!task) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!canAccess(user, task)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  Object.assign(task, updates);
  await task.save();

  return NextResponse.json({ item: task });
}

export async function DELETE(request, { params }) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const task = await Task.findById(id);
  if (!task) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!canAccess(user, task)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await task.deleteOne();

  return NextResponse.json({ ok: true });
}
