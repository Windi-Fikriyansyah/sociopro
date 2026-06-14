import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { decrypt } from "@/lib/crypto";
import { ZernioClient } from "@/lib/zernio";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key: apiKeyId } = await params;
  const url = new URL(req.url);
  const { searchParams } = url;

  if (!apiKeyId) {
    return NextResponse.redirect(new URL("/dashboard/accounts?error=callback_invalid", url.origin));
  }

  try {
    const supabase = createAdminClient();

    // Look up the user from the API key — no cookie/session needed
    const { data: apiKey } = await supabase
      .from("api_keys")
      .select("user_id, key_encrypted")
      .eq("id", apiKeyId)
      .single();

    if (!apiKey) {
      return NextResponse.redirect(new URL("/dashboard/accounts?error=key_not_found", url.origin));
    }

    const userId = apiKey.user_id;

    // Try to parse params zernio appends to redirect_url
    const platform = searchParams.get("connected");
    const zernioAccountId = searchParams.get("accountId");
    const username = searchParams.get("username") || "";
    const displayName = searchParams.get("displayName") || searchParams.get("name") || "";

    // If zernio gave us the accountId directly, save it
    if (platform && zernioAccountId) {
      const { error } = await supabase.from("social_accounts").insert({
        user_id: userId,
        api_key_id: apiKeyId,
        platform,
        zernio_account_id: zernioAccountId,
        username: username || null,
        display_name: displayName || null,
      });

      if (!error) {
        return NextResponse.redirect(new URL("/dashboard/accounts?connected=ok", url.origin));
      }

      if (error.message?.includes("duplicate") || error.message?.includes("unique")) {
        return NextResponse.redirect(new URL("/dashboard/accounts?error=duplicate", url.origin));
      }
      if (error.message?.includes("enforce_account_quota") || error.message?.includes("sudah penuh")) {
        return NextResponse.redirect(new URL("/dashboard/accounts?error=quota_full", url.origin));
      }
      // Fall through to manual sync on other errors
    }

    // Fallback: sync accounts from zernio directly
    const decrypted = decrypt(apiKey.key_encrypted);
    const client = new ZernioClient(decrypted);

    const [zernioAccounts, existing] = await Promise.all([
      client.listAccounts(),
      supabase.from("social_accounts").select("zernio_account_id").eq("api_key_id", apiKeyId),
    ]);

    const existingIds = new Set((existing.data || []).map((a: any) => a.zernio_account_id));
    const newAccounts = zernioAccounts.filter((a) => !existingIds.has(a._id));

    if (newAccounts.length === 0) {
      return NextResponse.redirect(new URL("/dashboard/accounts?connected=ok", url.origin));
    }

    const inserts = newAccounts.map((a) => ({
      user_id: userId,
      api_key_id: apiKeyId,
      platform: a.platform,
      zernio_account_id: a._id,
      username: a.username || null,
      display_name: a.name || null,
    }));

    const { error } = await supabase.from("social_accounts").insert(inserts);
    if (error) {
      return NextResponse.redirect(new URL("/dashboard/accounts?error=save_failed", url.origin));
    }

    return NextResponse.redirect(new URL("/dashboard/accounts?connected=ok", url.origin));
  } catch {
    return NextResponse.redirect(new URL("/dashboard/accounts?error=server_error", url.origin));
  }
}
