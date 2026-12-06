// ============================================================================
// MAINAPP LOCAL JSON AUTH
// Location: src/MainApp/data/local-auth.ts
// Purpose: Server-side users and token-based sessions in local-auth.json.
// Runtime file: src/MainApp/data/local-auth.json (created on first use).
// ============================================================================

import "server-only";
import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";

const scrypt = promisify(scryptCallback);
const FILE_PATH = path.join(process.cwd(), "src", "MainApp", "data", "local-auth.json");
const SESSION_COOKIE = "mainapp_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;

export type UserRole = "public" | "user" | "admin" | "super_admin";
export interface MainAppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}
interface StoredUser extends MainAppUser { password_hash: string; password_salt: string; }
interface StoredSession { token_hash: string; user_id: string; created_at: string; expires_at: string; }
interface AuthFile { users: StoredUser[]; sessions: StoredSession[]; }

const globalAuth = globalThis as typeof globalThis & { __mainAppAuthQueue?: Promise<void> };
let queue = globalAuth.__mainAppAuthQueue ?? Promise.resolve();
globalAuth.__mainAppAuthQueue = queue;

async function locked<T>(fn: () => Promise<T>): Promise<T> {
  const previous = queue;
  let release!: () => void;
  queue = new Promise<void>((resolve) => { release = resolve; });
  globalAuth.__mainAppAuthQueue = queue;
  await previous;
  try { return await fn(); } finally { release(); }
}

async function readFileData(): Promise<AuthFile> {
  await mkdir(path.dirname(FILE_PATH), { recursive: true });
  try {
    const value: unknown = JSON.parse(await readFile(FILE_PATH, "utf8"));
    if (!value || typeof value !== "object" || !Array.isArray((value as AuthFile).users) || !Array.isArray((value as AuthFile).sessions)) {
      throw new Error("local-auth.json must contain users and sessions arrays.");
    }
    return value as AuthFile;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      if (error instanceof SyntaxError) throw new Error("local-auth.json contains invalid JSON.");
      throw error;
    }
    const initial: AuthFile = { users: [], sessions: [] };
    await writeFileData(initial);
    return initial;
  }
}

async function writeFileData(data: AuthFile): Promise<void> {
  await mkdir(path.dirname(FILE_PATH), { recursive: true });
  const temp = `${FILE_PATH}.${randomUUID()}.tmp`;
  try {
    await writeFile(temp, JSON.stringify(data, null, 2), { encoding: "utf8", mode: 0o600, flag: "wx" });
    await rename(temp, FILE_PATH);
  } catch (error) {
    await unlink(temp).catch(() => undefined);
    throw error;
  }
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
function safeUser(user: StoredUser): MainAppUser {
  const superAdminEmail = (process.env.MAINAPP_SUPER_ADMIN_EMAIL ?? (process.env.NODE_ENV === "development" ? (process.env.MAINAPP_ADMIN_EMAIL ?? "admin@local.test") : "")).trim().toLowerCase();
  const role = superAdminEmail && user.email.toLowerCase() === superAdminEmail ? "super_admin" : user.role;
  return { id: user.id, name: user.name, email: user.email, role };
}
function roleRank(role: UserRole): number {
  return ({ public: 0, user: 1, admin: 2, super_admin: 3 })[role];
}
async function passwordHash(password: string, salt: string): Promise<string> {
  return (await scrypt(password, salt, 64) as Buffer).toString("hex");
}
async function setSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  await locked(async () => {
    const data = await readFileData();
    data.sessions = data.sessions.filter((session) => Date.parse(session.expires_at) > now.getTime());
    data.sessions.push({ token_hash: hashToken(token), user_id: userId, created_at: now.toISOString(), expires_at: new Date(now.getTime() + SESSION_TTL_MS).toISOString() });
    await writeFileData(data);
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_TTL_MS / 1000 });
}

export const localJsonAuth = {
  async getCurrentUser(): Promise<MainAppUser | null> {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    return locked(async () => {
      const data = await readFileData();
      const now = Date.now();
      data.sessions = data.sessions.filter((session) => Date.parse(session.expires_at) > now);
      const session = data.sessions.find((item) => item.token_hash === hashToken(token));
      if (!session) return null;
      const user = data.users.find((item) => item.id === session.user_id);
      return user ? safeUser(user) : null;
    });
  },

  async register(name: string, email: string, password: string): Promise<MainAppUser> {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2 || cleanName.length > 60) throw new Error("Name must be between 2 and 60 characters.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error("Enter a valid email address.");
    if (password.length < 8 || password.length > 128) throw new Error("Password must be 8 to 128 characters.");
    const salt = randomBytes(16).toString("hex");
    const password_hash = await passwordHash(password, salt);
    const user = await locked(async () => {
      const data = await readFileData();
      if (data.users.some((item) => item.email === cleanEmail)) throw new Error("An account with this email already exists.");
      const adminEmail = (process.env.MAINAPP_ADMIN_EMAIL ?? (process.env.NODE_ENV === "development" ? "admin@local.test" : "")).trim().toLowerCase();
      const superAdminEmail = (process.env.MAINAPP_SUPER_ADMIN_EMAIL ?? (process.env.NODE_ENV === "development" ? (process.env.MAINAPP_ADMIN_EMAIL ?? "admin@local.test") : "")).trim().toLowerCase();
      const role: UserRole = superAdminEmail && cleanEmail === superAdminEmail ? "super_admin" : adminEmail && cleanEmail === adminEmail ? "admin" : "user";
      const created: StoredUser = { id: randomUUID(), name: cleanName, email: cleanEmail, role, password_hash, password_salt: salt };
      data.users.push(created);
      await writeFileData(data);
      return safeUser(created);
    });
    await setSession(user.id);
    return user;
  },

  async login(email: string, password: string): Promise<MainAppUser> {
    const cleanEmail = email.trim().toLowerCase();
    const user = await locked(async () => {
      const data = await readFileData();
      return data.users.find((item) => item.email === cleanEmail) ?? null;
    });
    if (!user) throw new Error("Email or password is incorrect.");
    const attempted = Buffer.from(await passwordHash(password, user.password_salt), "hex");
    const expected = Buffer.from(user.password_hash, "hex");
    if (attempted.length !== expected.length || !timingSafeEqual(attempted, expected)) throw new Error("Email or password is incorrect.");
    await setSession(user.id);
    return safeUser(user);
  },

  async logout(): Promise<void> {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (token) {
      await locked(async () => {
        const data = await readFileData();
        data.sessions = data.sessions.filter((item) => item.token_hash !== hashToken(token));
        await writeFileData(data);
      });
    }
    jar.delete(SESSION_COOKIE);
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    if (newPassword.length < 8 || newPassword.length > 128) throw new Error("New password must be 8 to 128 characters.");
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (!token) throw new Error("Sign in again before changing your password.");
    await locked(async () => {
      const data = await readFileData();
      const session = data.sessions.find((item) => item.token_hash === hashToken(token) && Date.parse(item.expires_at) > Date.now());
      if (!session) throw new Error("Your session has expired. Sign in again.");
      const index = data.users.findIndex((item) => item.id === session.user_id);
      if (index < 0) throw new Error("Your account could not be found.");
      const user = data.users[index];
      const attempted = Buffer.from(await passwordHash(currentPassword, user.password_salt), "hex");
      const expected = Buffer.from(user.password_hash, "hex");
      if (attempted.length !== expected.length || !timingSafeEqual(attempted, expected)) throw new Error("Your current password is incorrect.");
      const salt = randomBytes(16).toString("hex");
      data.users[index] = { ...user, password_salt: salt, password_hash: await passwordHash(newPassword, salt) };
      await writeFileData(data);
    });
  },

  async deleteAccount(): Promise<void> {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;

    if (!token) {
      throw new Error("Sign in again before deleting your account.");
    }

    await locked(async () => {
      const data = await readFileData();
      const now = Date.now();
      const session = data.sessions.find(
        (item) =>
          item.token_hash === hashToken(token) &&
          Date.parse(item.expires_at) > now,
      );

      if (!session) {
        throw new Error("Your session has expired. Sign in again.");
      }

      const storedUser = data.users.find(
        (item) => item.id === session.user_id,
      );

      if (!storedUser) {
        throw new Error("Your account could not be found.");
      }

      // Clear every app-owned record before removing the login record.
      // Keep the auth lock while cleanup runs so this session cannot be
      // replaced or deleted midway through the account-closing process.
      await import("../../AUTH/account_cleanup_bootstrap");
      const { runAccountCleanups } = await import(
        "../../AUTH/account_cleanup"
      );

      const cleanupUser = safeUser(storedUser);
      if (cleanupUser.role === "public") {
        throw new Error("This account does not have a valid user role.");
      }
      await runAccountCleanups(cleanupUser);

      const latest = await readFileData();
      const stillValid = latest.sessions.some(
        (item) =>
          item.token_hash === hashToken(token) &&
          item.user_id === storedUser.id &&
          Date.parse(item.expires_at) > Date.now(),
      );

      if (!stillValid) {
        throw new Error("Your session expired during cleanup. Sign in again.");
      }

      latest.users = latest.users.filter(
        (item) => item.id !== storedUser.id,
      );
      latest.sessions = latest.sessions.filter(
        (item) => item.user_id !== storedUser.id,
      );

      await writeFileData(latest);
    });

    jar.delete(SESSION_COOKIE);
  },

  hasAccess(userRole: UserRole | null | undefined, requiredRole: UserRole): boolean {
    if (!userRole) return requiredRole === "public";
    return roleRank(userRole) >= roleRank(requiredRole);
  }
};

export default localJsonAuth;
