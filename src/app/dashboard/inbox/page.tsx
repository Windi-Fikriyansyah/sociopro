"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { syncInbox, getInboxData, sendAIReply } from "../actions";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { timeAgo } from "@/lib/utils";
import { PLATFORM_MAP } from "@/lib/platforms";
import { MessageSquare, Mail, Bot, User, RefreshCw, Webhook } from "lucide-react";
import { generateAIReply } from "@/lib/ai";

function CommentRow({ comment, onReplied }: { comment: any; onReplied: () => void }) {
  const [reply, setReply] = useState(comment.ai_reply || "");
  const [showReply, setShowReply] = useState(false);
  const [pending, setPending] = useState(false);
  const [generating, setGenerating] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reply.trim()) return;
    setPending(true);
    try {
      await sendAIReply("comment", comment.id, reply);
      onReplied();
    } finally {
      setPending(false);
    }
  }

  async function handleGenerate() {
    setGenerating(true);
    try {
      const aiReply = await generateAIReply({
        incoming: comment.body,
        businessContext: undefined,
        knowledge: undefined,
        tone: "semi-formal",
        language: "auto",
      });
      setReply(aiReply);
    } finally {
      setGenerating(false);
    }
  }

  const platform = PLATFORM_MAP[comment.platform];

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${platform?.bg ?? "bg-secondary"}`}>
            <MessageSquare className={`h-4 w-4 ${platform?.color}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm">{comment.author_name || comment.author_username || "Anonim"}</span>
              {platform && <span className={`text-xs ${platform.color}`}>{platform.label}</span>}
              <span className="text-xs text-muted-foreground ml-auto">
                {timeAgo(comment.created_at)}
              </span>
            </div>
            <p className="mt-1 text-sm">{comment.body}</p>

            {comment.reply_status === "replied" && comment.ai_reply ? (
              <div className="mt-2 rounded-lg bg-accent p-3 text-sm">
                <div className="flex items-center gap-1 text-xs text-accent-foreground mb-1">
                  <Bot className="h-3 w-3" /> AI Reply
                </div>
                {comment.ai_reply}
              </div>
            ) : (
              showReply && (
                <form onSubmit={handleSubmit} className="mt-2 space-y-2">
                  <Textarea
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Tulis balasan..."
                    rows={2}
                  />
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" disabled={pending || !reply.trim()}>
                      {pending ? "Mengirim…" : "Balas"}
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={handleGenerate} disabled={generating}>
                      {generating ? "Menulis…" : "Generate AI"}
                    </Button>
                  </div>
                </form>
              )
            )}

            {comment.reply_status !== "replied" && !showReply && (
              <button
                onClick={() => setShowReply(true)}
                className="mt-2 text-xs text-primary hover:underline"
              >
                Balas komentar
              </button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ConversationRow({ conversation }: { conversation: any }) {
  const platform = PLATFORM_MAP[conversation.platform];

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${platform?.bg ?? "bg-secondary"}`}>
            <User className={`h-4 w-4 ${platform?.color}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm">
                {conversation.participant_name || conversation.participant_username || "Unknown"}
              </span>
              {platform && <span className={`text-xs ${platform.color}`}>{platform.label}</span>}
              <Badge
                variant={
                  conversation.status === "needs_human"
                    ? "destructive"
                    : conversation.is_ai_handled
                      ? "accent"
                      : "secondary"
                }
                className="text-[10px]"
              >
                {conversation.status === "needs_human"
                  ? "Perlu Human"
                  : conversation.is_ai_handled
                    ? "AI Handle"
                    : "Baru"}
              </Badge>
              <span className="text-xs text-muted-foreground ml-auto">
                {timeAgo(conversation.last_message_at)}
              </span>
            </div>
            {conversation.last_message && (
              <p className="mt-1 text-sm text-muted-foreground truncate">
                {conversation.last_message}
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function InboxPage() {
  const [convs, setConvs] = useState<any[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [syncing, setSyncing] = useState(false);
  const mountedRef = useRef(true);

  const refreshLocal = useCallback(async () => {
    try {
      const result = await getInboxData();
      if (mountedRef.current) {
        setConvs(result.conversations);
        setComments(result.comments);
      }
    } catch {
      // silent
    }
  }, []);

  const doSyncWithZernio = useCallback(async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const result = await syncInbox();
      if (mountedRef.current) {
        setConvs(result.conversations);
        setComments(result.comments);
        setLastSync(new Date());
      }
    } catch {
      // silent
    } finally {
      if (mountedRef.current) setSyncing(false);
    }
  }, [syncing]);

  useEffect(() => {
    // Initial load from local DB
    refreshLocal();
    // Poll local DB every 30s (no zernio API calls)
    const interval = setInterval(refreshLocal, 30_000);
    return () => {
      mountedRef.current = false;
      clearInterval(interval);
    };
  }, [refreshLocal]);

  return (
    <div>
      <PageHeader
        title="Unified Inbox"
        description="Semua komentar, DM, dan chat WhatsApp dalam satu tempat"
      />

      <div className="mb-4 flex items-center gap-3 text-xs text-muted-foreground">
        <Button variant="ghost" size="sm" onClick={doSyncWithZernio} disabled={syncing} className="h-7 px-2">
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Menyinkronkan…" : "Sync dari zernio"}
        </Button>
        <Webhook className="h-3.5 w-3.5 text-green-500" />
        <span className="text-green-600">Webhook aktif — data realtime dari zernio</span>
        {lastSync && (
          <>
            <span className="text-muted-foreground/50">|</span>
            <span>Sync manual: {lastSync.toLocaleTimeString("id-ID")}</span>
          </>
        )}
      </div>

      <Tabs defaultValue="comments">
        <TabsList>
          <TabsTrigger value="comments">
            <MessageSquare className="mr-1 h-4 w-4" /> Komentar ({comments.length})
          </TabsTrigger>
          <TabsTrigger value="messages">
            <Mail className="mr-1 h-4 w-4" /> DM / Chat ({convs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="comments" className="space-y-3">
          {comments.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                Belum ada komentar masuk.
              </CardContent>
            </Card>
          ) : (
            comments.map((c: any) => (
              <CommentRow key={c.id} comment={c} onReplied={refreshLocal} />
            ))
          )}
        </TabsContent>

        <TabsContent value="messages" className="space-y-3">
          {convs.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                Belum ada percakapan DM.
              </CardContent>
            </Card>
          ) : (
            convs.map((conv: any) => (
              <ConversationRow key={conv.id} conversation={conv} />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
