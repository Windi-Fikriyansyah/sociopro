import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { decrypt as decryptCrypto } from "@/lib/crypto";
import {
  verifyZernioSignature,
  WebhookPayloadMessageReceived,
  WebhookPayloadCommentReceived,
  WebhookPayloadConversationStarted,
} from "@/lib/zernio";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key: apiKeyId } = await params;
  if (!apiKeyId) {
    return NextResponse.json({ error: "missing api key id" }, { status: 400 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-zernio-signature");

  const supabase = createAdminClient();

  // Look up the API key + webhook secret
  const { data: apiKey } = await supabase
    .from("api_keys")
    .select("id, user_id, webhook_secret_encrypted")
    .eq("id", apiKeyId)
    .single();

  if (!apiKey) {
    return NextResponse.json({ error: "api key not found" }, { status: 404 });
  }

  // Verify signature if a secret is configured
  if (apiKey.webhook_secret_encrypted) {
    const secret = decryptCrypto(apiKey.webhook_secret_encrypted);
    if (!verifyZernioSignature(rawBody, secret, signature)) {
      return NextResponse.json({ error: "invalid signature" }, { status: 401 });
    }
  }

  // Parse payload
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const event = payload.event as string;
  const userId = apiKey.user_id;

  try {
    switch (event) {
      case "conversation.started": {
        const p = payload as unknown as WebhookPayloadConversationStarted;
        const conv = p.conversation;

        // Find the social_account for this zernio account
        const { data: socialAccount } = await supabase
          .from("social_accounts")
          .select("id")
          .eq("zernio_account_id", conv.accountId)
          .eq("user_id", userId)
          .maybeSingle();

        const { data: existing } = await supabase
          .from("conversations")
          .select("id")
          .eq("zernio_conversation_id", conv._id)
          .eq("user_id", userId)
          .maybeSingle();

        if (existing) {
          await supabase
            .from("conversations")
            .update({
              participant_name: conv.participantName ?? null,
              participant_username: conv.participantUsername ?? null,
            })
            .eq("id", existing.id);
        } else {
          await supabase.from("conversations").insert({
            user_id: userId,
            social_account_id: socialAccount?.id ?? null,
            platform: conv.platform,
            zernio_conversation_id: conv._id,
            participant_name: conv.participantName ?? null,
            participant_username: conv.participantUsername ?? null,
            status: "open",
          });
        }
        break;
      }

      case "message.received": {
        const p = payload as unknown as WebhookPayloadMessageReceived;
        const conv = p.conversation;
        const msg = p.message;

        // Upsert conversation
        const { data: socialAccount } = await supabase
          .from("social_accounts")
          .select("id")
          .eq("zernio_account_id", conv.accountId)
          .eq("user_id", userId)
          .maybeSingle();

        const { data: convRow } = await supabase
          .from("conversations")
          .select("id")
          .eq("zernio_conversation_id", conv._id)
          .eq("user_id", userId)
          .maybeSingle();

        let conversationId: string;
        if (convRow) {
          conversationId = convRow.id;
          await supabase
            .from("conversations")
            .update({
              last_message: msg.text,
              last_message_at: msg.createdAt,
              participant_name: conv.participantName ?? undefined,
              participant_username: conv.participantUsername ?? undefined,
            })
            .eq("id", conversationId);
        } else {
          const { data: newConv } = await supabase
            .from("conversations")
            .insert({
              user_id: userId,
              social_account_id: socialAccount?.id ?? null,
              platform: conv.platform,
              zernio_conversation_id: conv._id,
              participant_name: conv.participantName ?? null,
              participant_username: conv.participantUsername ?? null,
              last_message: msg.text,
              last_message_at: msg.createdAt,
              status: "open",
            })
            .select("id")
            .single();
          if (!newConv) break;
          conversationId = newConv.id;
        }

        // Insert message
        await supabase.from("messages").insert({
          user_id: userId,
          conversation_id: conversationId,
          direction: msg.direction,
          body: msg.text,
          is_ai: false,
          created_at: msg.createdAt,
        });

        break;
      }

      case "comment.received": {
        const p = payload as unknown as WebhookPayloadCommentReceived;
        const c = p.comment;

        const { data: existing } = await supabase
          .from("comments")
          .select("id")
          .eq("zernio_comment_id", c._id)
          .eq("user_id", userId)
          .maybeSingle();

        if (!existing) {
          await supabase.from("comments").insert({
            user_id: userId,
            platform: c.platform,
            zernio_comment_id: c._id,
            zernio_post_id: c.postId ?? null,
            author_name: c.authorName ?? null,
            author_username: c.authorUsername ?? null,
            body: c.text,
            created_at: c.createdAt,
            reply_status: "pending",
          });
        }
        break;
      }

      case "webhook.test":
        // Just acknowledge test events
        break;

      default:
        // Unknown event — still return 200 to acknowledge delivery
        break;
    }
  } catch (err) {
    console.error("zernio webhook error:", err);
    // Return 200 even on internal errors so zernio doesn't keep retrying
  }

  return NextResponse.json({ ok: true });
}
