/**
 * Thin REST client for the zernio.com API.
 * Each user supplies their own API key (stored encrypted in our DB), so we
 * instantiate the client per-key rather than relying on a global env var.
 *
 * Docs: https://docs.zernio.com  (Base URL: https://zernio.com/api/v1)
 */

const BASE_URL = process.env.ZERNIO_API_URL || "https://zernio.com/api/v1";

export type ZernioPlatform =
  | "twitter"
  | "instagram"
  | "facebook"
  | "linkedin"
  | "tiktok"
  | "youtube"
  | "pinterest"
  | "reddit"
  | "bluesky"
  | "threads"
  | "googlebusiness"
  | "telegram"
  | "snapchat"
  | "whatsapp"
  | "discord";

export interface ZernioAccount {
  _id: string;
  platform: ZernioPlatform;
  username?: string;
  name?: string;
  profileId?: string;
  avatarUrl?: string;
  status?: string;
}

export interface ZernioProfile {
  _id: string;
  name: string;
  description?: string;
}

export interface ZernioPost {
  _id: string;
  content: string;
  status: "draft" | "scheduled" | "published" | "failed";
  scheduledFor?: string;
  platforms: { platform: string; accountId: string }[];
}

export interface ZernioConversation {
  _id: string;
  platform: ZernioPlatform;
  accountId: string;
  participantName?: string;
  participantUsername?: string;
  participantId?: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unread?: boolean;
}

export interface ZernioMessage {
  _id: string;
  conversationId: string;
  text: string;
  direction: "inbound" | "outbound";
  createdAt: string;
  senderName?: string;
}

export interface ZernioComment {
  _id: string;
  postId: string;
  platform: ZernioPlatform;
  text: string;
  authorName?: string;
  authorUsername?: string;
  createdAt: string;
}

// ─── Webhook types ──────────────────────────────────────────────────────

export interface ZernioWebhook {
  _id: string;
  name: string;
  url: string;
  secret?: string;
  events: string[];
  isActive: boolean;
  lastFiredAt?: string;
  failureCount: number;
  customHeaders?: Record<string, string>;
}

export interface ZernioWebhookPayload {
  event: string;
  eventId: string;
  createdAt: string;
  [key: string]: unknown;
}

export interface WebhookPayloadMessageReceived extends ZernioWebhookPayload {
  event: "message.received";
  conversation: {
    _id: string;
    platform: string;
    accountId: string;
    participantName?: string;
    participantUsername?: string;
    participantId?: string;
  };
  message: {
    _id: string;
    text: string;
    direction: "inbound" | "outbound";
    createdAt: string;
    senderName?: string;
  };
}

export interface WebhookPayloadCommentReceived extends ZernioWebhookPayload {
  event: "comment.received";
  comment: {
    _id: string;
    postId: string;
    platform: string;
    text: string;
    authorName?: string;
    authorUsername?: string;
    createdAt: string;
  };
}

export interface WebhookPayloadConversationStarted extends ZernioWebhookPayload {
  event: "conversation.started";
  conversation: {
    _id: string;
    platform: string;
    accountId: string;
    participantName?: string;
    participantUsername?: string;
    participantId?: string;
    contactId?: string;
  };
}

export class ZernioError extends Error {
  status: number;
  body: unknown;
  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = "ZernioError";
    this.status = status;
    this.body = body;
  }
}

export class ZernioClient {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private async request<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
      cache: "no-store",
    });

    const text = await res.text();
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }

    if (!res.ok) {
      const msg =
        (body as { message?: string; error?: string })?.message ||
        (body as { error?: string })?.error ||
        `zernio request failed (${res.status})`;
      throw new ZernioError(msg, res.status, body);
    }
    return body as T;
  }

  /**
   * Validate the API key by hitting an authenticated, lightweight endpoint.
   * Returns true if the key is accepted by zernio.
   */
  async validate(): Promise<boolean> {
    try {
      await this.listProfiles();
      return true;
    } catch (err) {
      if (err instanceof ZernioError && (err.status === 401 || err.status === 403)) {
        return false;
      }
      // Network or other errors bubble up so the caller can surface them.
      throw err;
    }
  }

  // --- Profiles ---
  async listProfiles(): Promise<ZernioProfile[]> {
    const data = await this.request<{ profiles: ZernioProfile[] }>("/profiles");
    return data.profiles ?? [];
  }

  async createProfile(name: string, description?: string): Promise<ZernioProfile> {
    const data = await this.request<{ profile: ZernioProfile }>("/profiles", {
      method: "POST",
      body: JSON.stringify({ name, description }),
    });
    return data.profile;
  }

  // --- Accounts ---
  async listAccounts(): Promise<ZernioAccount[]> {
    const data = await this.request<{ accounts: ZernioAccount[] }>("/accounts");
    return data.accounts ?? [];
  }

  // --- Connect (OAuth) ---
  async getConnectUrl(
    platform: ZernioPlatform,
    profileId: string,
    redirectUrl?: string,
  ): Promise<string> {
    let qs = `profileId=${encodeURIComponent(profileId)}`;
    if (redirectUrl) qs += `&redirect_url=${encodeURIComponent(redirectUrl)}`;
    const data = await this.request<{ authUrl?: string; auth_url?: string }>(
      `/connect/${platform}?${qs}`,
    );
    return (data.authUrl || data.auth_url) as string;
  }

  async disconnectAccount(accountId: string): Promise<void> {
    await this.request(`/accounts/${accountId}`, { method: "DELETE" });
  }

  // --- Posts ---
  async createPost(input: {
    content: string;
    scheduledFor?: string;
    timezone?: string;
    publishNow?: boolean;
    platforms: { platform: string; accountId: string }[];
    mediaUrls?: string[];
    title?: string;
  }): Promise<ZernioPost> {
    const data = await this.request<{ post: ZernioPost }>("/posts", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return data.post;
  }

  async listPosts(status?: string): Promise<ZernioPost[]> {
    const q = status ? `?status=${status}` : "";
    const data = await this.request<{ posts: ZernioPost[] }>(`/posts${q}`);
    return data.posts ?? [];
  }

  async deletePost(id: string): Promise<void> {
    await this.request(`/posts/${id}`, { method: "DELETE" });
  }

  async retryPost(id: string): Promise<void> {
    await this.request(`/posts/${id}/retry`, { method: "POST" });
  }

  // --- Inbox: conversations / messages ---
  async listConversations(platform?: string): Promise<ZernioConversation[]> {
    const q = platform ? `?platform=${platform}` : "";
    const data = await this.request<{ conversations: ZernioConversation[] }>(
      `/inbox/conversations${q}`,
    );
    return data.conversations ?? [];
  }

  async listMessages(conversationId: string): Promise<ZernioMessage[]> {
    const data = await this.request<{ messages: ZernioMessage[] }>(
      `/inbox/conversations/${conversationId}/messages`,
    );
    return data.messages ?? [];
  }

  async sendMessage(conversationId: string, message: string): Promise<void> {
    await this.request(`/inbox/conversations/${conversationId}/messages`, {
      method: "POST",
      body: JSON.stringify({ message }),
    });
  }

  // --- Inbox: comments ---
  async listComments(): Promise<ZernioComment[]> {
    const data = await this.request<{ comments: ZernioComment[] }>(
      "/inbox/comments",
    );
    return data.comments ?? [];
  }

  async replyComment(
    postId: string,
    commentId: string,
    message: string,
  ): Promise<void> {
    await this.request(`/inbox/posts/${postId}/reply`, {
      method: "POST",
      body: JSON.stringify({ commentId, message }),
    });
  }

  // --- Broadcasts ---
  async createBroadcast(input: {
    profileId: string;
    accountId: string;
    platform: string;
    name: string;
    message?: string;
    templateName?: string;
  }): Promise<{ _id: string }> {
    const data = await this.request<{ broadcast: { _id: string } }>(
      "/broadcasts",
      { method: "POST", body: JSON.stringify(input) },
    );
    return data.broadcast;
  }

  async sendBroadcast(id: string): Promise<void> {
    await this.request(`/broadcasts/${id}/send`, { method: "POST" });
  }

  async scheduleBroadcast(id: string, scheduledAt: string): Promise<void> {
    await this.request(`/broadcasts/${id}/schedule`, {
      method: "POST",
      body: JSON.stringify({ scheduledAt }),
    });
  }

  // ─── Webhooks ─────────────────────────────────────────────────────────

  async createWebhook(input: {
    name: string;
    url: string;
    events: string[];
    secret?: string;
    isActive?: boolean;
  }): Promise<{ webhook: ZernioWebhook }> {
    return this.request("/webhooks/settings", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async listWebhooks(): Promise<ZernioWebhook[]> {
    const data = await this.request<{ webhooks: ZernioWebhook[] }>(
      "/webhooks/settings",
    );
    return data.webhooks ?? [];
  }

  async updateWebhook(
    id: string,
    input: {
      name?: string;
      url?: string;
      events?: string[];
      secret?: string;
      isActive?: boolean;
    },
  ): Promise<{ webhook: ZernioWebhook }> {
    return this.request(`/webhooks/settings`, {
      method: "PUT",
      body: JSON.stringify({ _id: id, ...input }),
    });
  }

  async deleteWebhook(id: string): Promise<void> {
    await this.request(`/webhooks/settings`, {
      method: "DELETE",
      body: JSON.stringify({ _id: id }),
    });
  }

  async testWebhook(webhookId: string): Promise<void> {
    await this.request("/webhooks/test", {
      method: "POST",
      body: JSON.stringify({ webhookId }),
    });
  }
}

/**
 * Verify an `X-Zernio-Signature` header value against a raw request body.
 * Returns true when the HMAC-SHA256 digest (lowercase hex) matches.
 */
export function verifyZernioSignature(
  rawBody: string,
  secret: string,
  signatureHeader: string | null,
): boolean {
  if (!signatureHeader) return false;
  const encoder = new TextEncoder();
  const keyBytes = encoder.encode(secret);
  const msgBytes = encoder.encode(rawBody);

  // Node.js 16+ / Edge / Web crypto all support SubtleCrypto.
  // We use the synchronous Node.js API here because this runs on the server.
  const { createHmac } = require("node:crypto") as typeof import("node:crypto");
  const expected = createHmac("sha256", keyBytes).update(msgBytes).digest("hex");
  return expected === signatureHeader;
}
