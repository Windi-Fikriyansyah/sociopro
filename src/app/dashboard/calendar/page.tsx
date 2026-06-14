import { getPosts } from "@/lib/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateShort } from "@/lib/utils";
import { cancelPost, retryPost } from "../actions";
import Link from "next/link";
import { CalendarDays, XCircle, RefreshCw } from "lucide-react";

export default async function CalendarPage() {
  const posts = await getPosts();

  const grouped = posts.reduce(
    (acc, p) => {
      if (!acc[p.status]) acc[p.status] = [];
      acc[p.status].push(p);
      return acc;
    },
    {} as Record<string, any[]>,
  );

  return (
    <div>
      <PageHeader
        title="Kalender Konten"
        description="Lihat dan kelola jadwal posting Anda"
        action={
          <Link href="/dashboard/composer">
            <Button>Buat Konten Baru</Button>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {["scheduled", "published", "draft", "failed", "cancelled"].map(
          (status) => {
            const items = grouped[status] ?? [];
            const statusLabels: Record<string, string> = {
              scheduled: "Terjadwal",
              published: "Terpublikasi",
              draft: "Draft",
              failed: "Gagal",
              cancelled: "Dibatalkan",
            };
            const badgeVariant: Record<string, "secondary" | "success" | "destructive" | "warning" | "outline"> = {
              scheduled: "secondary",
              published: "success",
              draft: "outline",
              failed: "destructive",
              cancelled: "warning",
            };

            return (
              <Card key={status}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    {statusLabels[status] || status}
                    <Badge variant={badgeVariant[status]}>{items.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 max-h-[400px] overflow-y-auto scrollbar-thin">
                  {items.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Tidak ada.</p>
                  ) : (
                    items.map((p: any) => (
                      <div
                        key={p.id}
                        className="rounded-lg border border-border p-3 text-sm"
                      >
                        <p className="line-clamp-2">{p.content}</p>
                        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                          <CalendarDays className="h-3 w-3" />
                          {p.scheduled_for
                            ? formatDate(p.scheduled_for)
                            : "—"}
                          {p.status === "scheduled" && (
                            <form
                              action={cancelPost.bind(null, p.id)}
                              className="ml-auto"
                            >
                              <button
                                type="submit"
                                className="text-destructive hover:underline"
                              >
                                <XCircle className="h-3 w-3 inline" /> Batal
                              </button>
                            </form>
                          )}
                          {p.status === "failed" && (
                            <form
                              action={retryPost.bind(null, p.id)}
                              className="ml-auto"
                            >
                              <button
                                type="submit"
                                className="text-primary hover:underline"
                              >
                                <RefreshCw className="h-3 w-3 inline" /> Retry
                              </button>
                            </form>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          },
        )}
      </div>
    </div>
  );
}
