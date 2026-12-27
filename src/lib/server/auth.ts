import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";

export type SessionUser = { id: string; email?: string | null; name?: string | null };

export async function getUser(): Promise<SessionUser | null> {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const auth = createServerAuth({ baseUrl: `${url}/auth`, publishableKey: key, cookies: await cookies() });
  const { data } = await auth.getUser();
  if (!data.user) return null;
  return { id: data.user.id, email: data.user.email, name: (data.user as { name?: string }).name };
}

/** For pages: send signed-out visitors to the login page. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/** For route handlers: a JSON 401 instead of a redirect. */
export async function userOr401(): Promise<SessionUser | Response> {
  const user = await getUser();
  return user ?? Response.json({ error: "Please sign in again." }, { status: 401 });
}
