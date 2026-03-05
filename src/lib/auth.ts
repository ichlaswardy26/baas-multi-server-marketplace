import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";

// Session cookie name
export const SESSION_COOKIE = "dashboard_session";

export interface SessionUser {
  id: number;
  email: string;
  role: "admin" | "vendor";
  vendorId: number | null;
}

// Hash password
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

// Verify password
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Create session (in production, use proper session storage)
const sessions = new Map<string, SessionUser>();

export async function createSession(userId: number): Promise<string> {
  const sessionId = uuidv4();
  
  const [user] = await db
    .select()
    .from(schema.dashboardUsers)
    .where(eq(schema.dashboardUsers.id, userId));
  
  if (!user) {
    throw new Error("User not found");
  }
  
  const sessionUser: SessionUser = {
    id: user.id,
    email: user.email,
    role: user.role as "admin" | "vendor",
    vendorId: user.vendorId,
  };
  
  sessions.set(sessionId, sessionUser);
  return sessionId;
}

export async function getSession(sessionId: string): Promise<SessionUser | null> {
  return sessions.get(sessionId) || null;
}

export async function destroySession(sessionId: string): Promise<void> {
  sessions.delete(sessionId);
}

// Authenticate user
export async function authenticateUser(
  email: string,
  password: string
): Promise<SessionUser | null> {
  const [user] = await db
    .select()
    .from(schema.dashboardUsers)
    .where(eq(schema.dashboardUsers.email, email));
  
  if (!user || !user.isActive) {
    return null;
  }
  
  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    return null;
  }
  
  return {
    id: user.id,
    email: user.email,
    role: user.role as "admin" | "vendor",
    vendorId: user.vendorId,
  };
}

// Create dashboard user (admin or vendor)
export async function createDashboardUser(
  email: string,
  password: string,
  role: "admin" | "vendor",
  vendorId?: number
): Promise<number> {
  const passwordHash = await hashPassword(password);
  
  const [user] = await db
    .insert(schema.dashboardUsers)
    .values({
      email,
      passwordHash,
      role,
      vendorId: vendorId || null,
      isActive: true,
    })
    .returning();
  
  return user.id;
}

// Get dashboard user by email
export async function getDashboardUserByEmail(email: string) {
  const [user] = await db
    .select()
    .from(schema.dashboardUsers)
    .where(eq(schema.dashboardUsers.email, email));
  
  return user || null;
}
