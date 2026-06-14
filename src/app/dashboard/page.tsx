import { getApiKeys, getPosts, getSocialAccounts, getContacts, getBroadcasts, getComments, getConversations } from "@/lib/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/utils";
import { KeyRound, Share2, PenSquare, Users, Send } from "lucide-react";

export default async function DashboardPage() {
  const [apiKeys, posts, accounts, contacts, broadcasts] = await Promise.all([
    getApiKeys(), getPosts(), getSocialAccounts(), getContacts(), getBroadcasts(),
  ]);

  const stats = [
    { icon: KeyRound, label: "API Key", value: apiKeys.length },
    { icon: Share2, label: "Akun Terhubung", value: accounts.length },
    { icon: PenSquare, label: "Total Posting", value: posts.length },
    { icon: Send, label: "Broadcast", value: broadcasts.length },
    { icon: Users, label: "Kontak Tersimpan", value: contacts.length },
  ];

  const recentPosts = posts.slice(0, 5);
  const pendingComments = 0; // placeholder

  return (
    <div>
      <PageHeader title="Dashboard" description="Ringkasan performa akun Anda" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center gap-3 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <s.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{formatNumber(s.value)}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Posting Terbaru</CardTitle></CardHeader>
          <CardContent>
            {recentPosts.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada posting. Buat konten pertama Anda!</p>
            ) : (
              <div className="space-y-3">
                {recentPosts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between">
                    <p className="truncate text-sm max-w-[250px]">{p.content}</p>
                    <Badge variant={p.status === "published" ? "success" : p.status === "failed" ? "destructive" : "secondary"}>
                      {p.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Aktivasi Cepat</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            {apiKeys.length === 0 && (
              <p className="rounded-lg bg-accent p-3 text-accent-foreground">
                Mulai dengan menambahkan{" "}
                <a href="/dashboard/api-keys" className="font-medium underline">API Key zernio.com</a>
              </p>
            )}
            {apiKeys.length > 0 && accounts.length === 0 && (
              <p className="rounded-lg bg-accent p-3 text-accent-foreground">
                API Key Anda siap.{" "}
                <a href="/dashboard/accounts" className="font-medium underline">Hubungkan akun sosial media</a>
              </p>
            )}
            {accounts.length > 0 && (
              <p className="rounded-lg bg-accent p-3 text-accent-foreground">
                Semua siap!{" "}
                <a href="/dashboard/composer" className="font-medium underline">Buat posting pertama</a>
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
