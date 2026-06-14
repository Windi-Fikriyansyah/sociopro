"use client";

import { useState } from "react";
import { sendAIReply } from "../actions";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { timeAgo, formatDate } from "@/lib/utils";
import { PLATFORM_MAP } from "@/lib/platforms";
import { MessageSquare, SendHorizonal, Bot, User } from "lucide-react";
import { generateAIReply } from "@/lib/ai";

export function CommentRow({ comment }: { comment: any }) {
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

export function ConversationRow({ conversation }: { conversation: any }) {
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
