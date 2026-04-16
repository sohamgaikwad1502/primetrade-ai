import jwt from "jsonwebtoken";
import User from "@/models/User";
import { connectDb } from "@/lib/db";

const secret = process.env.JWT_SECRET;

export function signToken(payload) {
  if (!secret) throw new Error("JWT_SECRET missing");
  return jwt.sign(payload, secret, { expiresIn: "2h" });
}

export function verifyToken(token) {
  if (!secret) throw new Error("JWT_SECRET missing");
  return jwt.verify(token, secret);
}

export function tokenFromHeader(request) {
  const auth = request.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return "";
  return auth.slice(7).trim();
}

export async function getAuthUser(request) {
  const token = tokenFromHeader(request);
  if (!token) return null;
  try {
    const payload = verifyToken(token);
    await connectDb();
    const user = await User.findById(payload.sub);
    return user || null;
  } catch {
    return null;
  }
}
