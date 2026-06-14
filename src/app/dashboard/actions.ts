"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ZernioClient } from "@/lib/zernio";
import { encrypt, decrypt, maskKey } from "@/lib/crypto";
import { logAudit } from "@/lib/auth";

// ─── Helper ────────────────────────────────────────────────────────────
async function getUserId(): Promise<string> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return user.id;
}

// ─── API Keys ───────────────────────────────────────────────────────────

export async function addApiKey(label: string, key: string) {
  const userId = await getUserId();

  // Validate against zernio
  const client = new ZernioClient(key);
  const valid = await client.validate();
  if (!valid) throw new Error("API key tidak valid. Periksa kembali key Anda.");

  // Create a default zernio profile
  let profileId: string | undefined;
  try {
    const profiles = await client.listProfiles();
    if (profiles.length === 0) {
      const p = await client.createProfile("SocialAI Pro - " + label);
      profileId = p._id;
    } else {
      profileId = profiles[0]._id;
    }
  } catch {}

  const encrypted = encrypt(key);
  const preview = maskKey(key);

  const supabase = await createClient();
  const { error } = await supabase.from("api_keys").insert({
    user_id: userId,
    label,
    key_encrypted: encrypted,
    key_preview: preview,
    zernio_profile_id: profileId,
  });

  if (error) throw new Error(error.message);
  await logAudit(userId, "api_key_added", { label });
  revalidatePath("/dashboard/api-keys");
}

export async function deleteApiKey(id: string) {
  const userId = await getUserId();
  const supabase = await createClient();

  const { count } = await supabase
    .from("social_accounts")
    .select("*", { head: true, count: "exact" })
    .eq("api_key_id", id);

  if (count && count > 0) {
    throw new Error(`Hapus ${count} akun sosial yang terhubung dulu.`);
  }

  await supabase.from("api_keys").delete().eq("id", id).eq("user_id", userId);
  await logAudit(userId, "api_key_deleted", { id });
  revalidatePath("/dashboard/api-keys");
}

export async function toggleApiKey(id: string, newStatus: "active" | "inactive") {
  const userId = await getUserId();
  const supabase = await createClient();
  await supabase
    .from("api_keys")
    .update({ status: newStatus })
    .eq("id", id)
    .eq("user_id", userId);
  revalidatePath("/dashboard/api-keys");
}

// ─── Social Accounts ────────────────────────────────────────────────────

export async function connectAccount(apiKeyId: string, platform: string) {
  const userId = await getUserId();
  const supabase = await createClient();

  // Get the key and check slot
  const { data: keyRow } = await supabase
    .from("api_keys")
    .select("id, zernio_profile_id")
    .eq("id", apiKeyId)
    .eq("user_id", userId)
    .single();

  if (!keyRow) throw new Error("API Key tidak ditemukan.");
  if (!keyRow.zernio_profile_id) throw new Error("API Key belum memiliki profil zernio.");

  const { count } = await supabase
    .from("social_accounts")
    .select("*", { head: true, count: "exact" })
    .eq("api_key_id", apiKeyId);

  if (count && count >= 2) throw new Error("API key sudah penuh (maksimal 2 akun).");

  // Get the decrypted key
  const { data: encRow } = await supabase
    .from("api_keys")
    .select("key_encrypted")
    .eq("id", apiKeyId)
    .single();

  if (!encRow) throw new Error("Encrypted key not found.");
  const decrypted = decrypt(encRow.key_encrypted);
  const client = new ZernioClient(decrypted);

  // Get zernio connect URL (OAuth)
  const authUrl = await client.getConnectUrl(platform as any, keyRow.zernio_profile_id);

  return { redirectUrl: authUrl, apiKeyId };
}

export async function disconnectAccount(id: string) {
  const userId = await getUserId();
  const supabase = await createClient();
  await supabase
    .from("social_accounts")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  await logAudit(userId, "account_disconnected", { id });
  revalidatePath("/dashboard/accounts");
}

// ─── Posts ──────────────────────────────────────────────────────────────

export async function createPost(formData: FormData) {
  const userId = await getUserId();
  const supabase = await createClient();

  const content = String(formData.get("content") || "");
  const scheduledFor = String(formData.get("scheduledFor") || "");
  const publishNow = formData.get("publishNow") === "true";
  const timezone = String(formData.get("timezone") || "Asia/Jakarta");
  const accountIdsRaw = String(formData.get("accountIds") || "");
  const accountIds = accountIdsRaw.split(",").filter(Boolean);

  if (!content) throw new Error("Konten tidak boleh kosong.");
  if (accountIds.length === 0) throw new Error("Pilih minimal 1 akun.");

  const newStatus = publishNow ? "publishing" : scheduledFor ? "scheduled" : "draft";

  // Insert in our DB first
  const { data: post, error } = await supabase
    .from("posts")
    .insert({
      user_id: userId,
      content,
      scheduled_for: scheduledFor || null,
      timezone,
      target_accounts: accountIds,
      status: newStatus,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Post via zernio if scheduled or publish-now
  if (scheduledFor || publishNow) {
    try {
      // For each account, post via zernio
      const { data: accounts } = await supabase
        .from("social_accounts")
        .select("id, api_key_id, platform, zernio_account_id")
        .in("id", accountIds);

      if (accounts) {
        // Group accounts by api_key_id
        const byKey: Record<string, { platform: string; accountId: string }[]> = {};
        for (const acct of accounts) {
          if (!byKey[acct.api_key_id]) byKey[acct.api_key_id] = [];
          byKey[acct.api_key_id].push({
            platform: acct.platform,
            accountId: acct.zernio_account_id,
          });
        }

        for (const [keyId, platforms] of Object.entries(byKey)) {
          const { data: enc } = await supabase
            .from("api_keys")
            .select("key_encrypted")
            .eq("id", keyId)
            .single();

          if (enc) {
            const decrypted = decrypt(enc.key_encrypted);
            const client = new ZernioClient(decrypted);
            const postPayload: any = {
              content,
              timezone,
              platforms: platforms.map((p) => ({
                platform: p.platform,
                accountId: p.accountId,
              })),
            };
            if (publishNow) {
              postPayload.publishNow = true;
            } else if (scheduledFor) {
              postPayload.scheduledFor = new Date(scheduledFor).toISOString();
            }
            const result = await client.createPost(postPayload);

            if (result?._id) {
              await supabase
                .from("posts")
                .update({ zernio_post_id: result._id, status: publishNow ? "published" : "scheduled" })
                .eq("id", post.id);
            }
          }
        }
      }
    } catch (err: any) {
      await supabase
        .from("posts")
        .update({ status: "failed", error_message: err.message })
        .eq("id", post.id);
    }
  }

  await logAudit(userId, "post_created", { postId: post.id, content: content.slice(0, 100) });
  revalidatePath("/dashboard/composer");
  revalidatePath("/dashboard/calendar");
}

export async function cancelPost(id: string) {
  const userId = await getUserId();
  const supabase = await createClient();
  await supabase
    .from("posts")
    .update({ status: "cancelled" })
    .eq("id", id)
    .eq("user_id", userId);
  revalidatePath("/dashboard/calendar");
}

export async function retryPost(id: string) {
  const userId = await getUserId();
  const supabase = await createClient();

  const { data: post } = await supabase
    .from("posts")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (!post) throw new Error("Post not found");

  // Retry logic similar to create
  try {
    const { data: accounts } = await supabase
      .from("social_accounts")
      .select("id, api_key_id, platform, zernio_account_id")
      .in("id", post.target_accounts);

    if (accounts) {
      const byKey: Record<string, { platform: string; accountId: string }[]> = {};
      for (const acct of accounts) {
        if (!byKey[acct.api_key_id]) byKey[acct.api_key_id] = [];
        byKey[acct.api_key_id].push({
          platform: acct.platform,
          accountId: acct.zernio_account_id,
        });
      }

      for (const [keyId, platforms] of Object.entries(byKey)) {
        const { data: enc } = await supabase
          .from("api_keys")
          .select("key_encrypted")
          .eq("id", keyId)
          .single();

        if (enc) {
          const decrypted = decrypt(enc.key_encrypted);
          const client = new ZernioClient(decrypted);
          const result = await client.createPost({
            content: post.content,
            scheduledFor: post.scheduled_for,
            timezone: post.timezone,
              platforms: platforms.map((p) => ({
                platform: p.platform,
                accountId: p.accountId,
            })),
          });

          if (result?._id) {
            await supabase
              .from("posts")
              .update({ zernio_post_id: result._id, status: "scheduled", error_message: null, retry_count: post.retry_count + 1 })
              .eq("id", post.id);
          }
        }
      }
    }
  } catch (err: any) {
    await supabase
      .from("posts")
      .update({ retry_count: post.retry_count + 1 })
      .eq("id", post.id);
  }

  revalidatePath("/dashboard/calendar");
}

// ─── AI Reply ───────────────────────────────────────────────────────────

export async function sendAIReply(
  type: "comment" | "message",
  id: string,
  reply: string,
) {
  const userId = await getUserId();
  const supabase = await createClient();

  if (type === "comment") {
    await supabase
      .from("comments")
      .update({ ai_reply: reply, reply_status: "replied" })
      .eq("id", id)
      .eq("user_id", userId);
  } else {
    // message inline reply — save in messages
    const { data: msg } = await supabase
      .from("messages")
      .select("conversation_id")
      .eq("id", id)
      .single();

    if (msg) {
      await supabase.from("messages").insert({
        user_id: userId,
        conversation_id: msg.conversation_id,
        direction: "outbound",
        body: reply,
        is_ai: true,
      });
    }
  }

  revalidatePath("/dashboard/inbox");
}

// ─── Broadcast ──────────────────────────────────────────────────────────

export async function createBroadcast(formData: FormData) {
  const userId = await getUserId();
  const supabase = await createClient();

  const name = String(formData.get("name") || "");
  const message = String(formData.get("message") || "");
  const accountId = String(formData.get("accountId") || "");
  const tags = String(formData.get("tags") || "");

  if (!name || !message) throw new Error("Nama dan pesan wajib diisi.");

  const { data: broadcast, error } = await supabase
    .from("broadcasts")
    .insert({
      user_id: userId,
      social_account_id: accountId || null,
      name,
      message,
      segment_tags: tags ? tags.split(",").map((t) => t.trim()) : [],
      status: "draft",
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/broadcast");
}

export async function sendBroadcast(id: string) {
  const userId = await getUserId();
  const supabase = await createClient();

  const { data: bc } = await supabase
    .from("broadcasts")
    .select("*, social_accounts!inner(api_key_id, zernio_account_id)")
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (!bc) throw new Error("Broadcast not found");

  try {
    const { data: enc } = await supabase
      .from("api_keys")
      .select("key_encrypted")
      .eq("id", (bc.social_accounts as any).api_key_id)
      .single();

    if (enc) {
      const decrypted = decrypt(enc.key_encrypted);
      const client = new ZernioClient(decrypted);

      const result = await client.createBroadcast({
        profileId: "", // zernio profile not needed for send
        accountId: (bc.social_accounts as any).zernio_account_id,
        platform: "whatsapp",
        name: bc.name,
        message: bc.message,
      });

      await supabase
        .from("broadcasts")
        .update({ zernio_broadcast_id: result._id, status: "sending" })
        .eq("id", id);

      await client.sendBroadcast(result._id);

      await supabase
        .from("broadcasts")
        .update({ status: "sent" })
        .eq("id", id);
    }
  } catch (err: any) {
    await supabase
      .from("broadcasts")
      .update({ status: "failed" })
      .eq("id", id);
  }

  revalidatePath("/dashboard/broadcast");
}

// ─── Contacts ───────────────────────────────────────────────────────────

export async function updateContactStatus(id: string, leadStatus: string) {
  const userId = await getUserId();
  const supabase = await createClient();
  await supabase
    .from("contacts")
    .update({ lead_status: leadStatus })
    .eq("id", id)
    .eq("user_id", userId);
  revalidatePath("/dashboard/contacts");
}

export async function addContactNote(id: string, notes: string) {
  const userId = await getUserId();
  const supabase = await createClient();
  await supabase
    .from("contacts")
    .update({ notes })
    .eq("id", id)
    .eq("user_id", userId);
  revalidatePath("/dashboard/contacts");
}

// ─── Knowledge Base ─────────────────────────────────────────────────────

export async function addKnowledge(title: string, content: string) {
  const userId = await getUserId();
  const supabase = await createClient();
  const { error } = await supabase.from("knowledge_base").insert({
    user_id: userId,
    title,
    content,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/knowledge");
}

export async function deleteKnowledge(id: string) {
  const userId = await getUserId();
  const supabase = await createClient();
  await supabase.from("knowledge_base").delete().eq("id", id).eq("user_id", userId);
  revalidatePath("/dashboard/knowledge");
}

// ─── AI Settings ────────────────────────────────────────────────────────

export async function saveAISettings(formData: FormData) {
  const userId = await getUserId();
  const supabase = await createClient();

  const settings = {
    comment_mode: formData.get("comment_mode") as string,
    dm_mode: formData.get("dm_mode") as string,
    language: formData.get("language") as string,
    tone: formData.get("tone") as string,
    persona: formData.get("persona") as string || null,
    welcome_message: formData.get("welcome_message") as string,
    business_hours_start: formData.get("business_hours_start") as string,
    business_hours_end: formData.get("business_hours_end") as string,
    reply_delay_minutes: parseInt(String(formData.get("reply_delay_minutes") || "5")),
  };

  const { error } = await supabase
    .from("ai_settings")
    .upsert({ user_id: userId, ...settings });

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/settings");
}
