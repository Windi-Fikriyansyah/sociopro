import { getConversations, getComments, getAISettings } from "@/lib/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, timeAgo } from "@/lib/utils";
import { PLATFORM_MAP } from "@/lib/platforms";
import { CommentRow, ConversationRow } from "./inbox-client";
import { MessageSquare, Mail } from "lucide-react";

export default async function InboxPage() {
  const [conversations, comments, aiSettings] = await Promise.all([
    getConversations(),
    getComments(),
    getAISettings(),
  ]);

  const modeLabel =
    aiSettings?.comment_mode === "auto"
      ? "Otomatis"
      : aiSettings?.comment_mode === "semi"
        ? "Semi-otomatis"
        : "Manual";

  return (
    <div>
      <PageHeader
        title="Unified Inbox"
        description="Semua komentar, DM, dan chat WhatsApp dalam satu tempat"
      />

      <Card className="mb-6">
        <CardContent className="flex items-center gap-4 p-4 text-sm">
          <span className="text-muted-foreground">
            Mode AI Reply: <Badge variant="accent">{modeLabel}</Badge>
          </span>
          <span className="text-muted-foreground">
            Tone: <Badge variant="secondary">{aiSettings?.tone || "semi-formal"}</Badge>
          </span>
          <span className="text-muted-foreground">
            Bahasa: {aiSettings?.language === "auto" ? "Deteksi otomatis" : aiSettings?.language === "id" ? "Indonesia" : "Inggris"}
          </span>
        </CardContent>
      </Card>

      <Tabs defaultValue="comments">
        <TabsList>
          <TabsTrigger value="comments">
            <MessageSquare className="mr-1 h-4 w-4" /> Komentar ({comments.length})
          </TabsTrigger>
          <TabsTrigger value="messages">
            <Mail className="mr-1 h-4 w-4" /> DM / Chat ({conversations.length})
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
              <CommentRow key={c.id} comment={c} />
            ))
          )}
        </TabsContent>

        <TabsContent value="messages" className="space-y-3">
          {conversations.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                Belum ada percakapan DM.
              </CardContent>
            </Card>
          ) : (
            conversations.map((conv: any) => (
              <ConversationRow key={conv.id} conversation={conv} />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
