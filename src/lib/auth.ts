import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Get the authenticated user or redirect to login. Use in protected pages. */
export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { user, supabase };
}

/** Record a sensitive action in the audit log. */
export async function logAudit(
  userId: string,
  action: string,
  detail?: Record<string, unknown>,
) {
  const supabase = await createClient();
  await supabase.from("audit_log").insert({ user_id: userId, action, detail });
}
