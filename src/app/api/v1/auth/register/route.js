import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import User from "@/models/User";
import { connectDb } from "@/lib/db";
import { signToken } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  password: z.string().min(6),
  adminCode: z.string().trim().optional(),
});

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { name, email, password, adminCode } = parsed.data;
  await connectDb();

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return NextResponse.json({ error: "Email already used" }, { status: 409 });
  }

  const role =
    adminCode && process.env.ADMIN_CODE && adminCode === process.env.ADMIN_CODE
      ? "admin"
      : "user";

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase(),
    passwordHash,
    role,
  });

  const token = signToken({
    sub: user._id.toString(),
    role: user.role,
    email: user.email,
  });

  return NextResponse.json(
    {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    },
    { status: 201 }
  );
}
