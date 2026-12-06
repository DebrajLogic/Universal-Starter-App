import "server-only";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";

import { auth } from "@/MainApp/server";

const GUEST_CART_COOKIE = "ecommerce_guest_cart";
const GUEST_CART_MAX_AGE = 60 * 60 * 24 * 365;

// Share one cart owner rule between cart and checkout without crossing features.
export async function getCartIdentity(createGuestSession = false): Promise<{
  ownerId: string | null;
  userId: string | null;
  guestOwnerId: string | null;
}> {
  const [user, jar] = await Promise.all([
    auth.getCurrentUser(),
    cookies(),
  ]);
  let token = jar.get(GUEST_CART_COOKIE)?.value;

  if (!token && createGuestSession && !user) {
    token = randomUUID();
    jar.set(GUEST_CART_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: GUEST_CART_MAX_AGE,
    });
  }

  const guestOwnerId = token ? "guest:" + token : null;

  return {
    ownerId: user?.id ?? guestOwnerId,
    userId: user?.id ?? null,
    guestOwnerId,
  };
}
