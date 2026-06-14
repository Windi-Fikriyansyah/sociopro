import { getBroadcasts, getSocialAccounts } from "@/lib/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatNumber } from "@/lib/utils";
import { BroadcastForm, SendBroadcastBtn } from "./broadcast-client";
import { Send, Plus } from "lucide-react";

export default async function BroadcastPage() {
  const [broadcasts, accounts] = await Promise.all([getBroadcasts(), getSocialAccounts()]);
  const waAccounts = accounts.filter((a: any) => a.platform === "whatsapp" && a.status === "connected");

  return (
    <div>
      <PageHeader
        title="Broadcast WhatsApp"
        description="Kirim pesan massal terjadwal ke kontak WhatsApp"
        action={<BroadcastForm accounts={waAccounts} />}
      />

      {broadcasts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12">
            <Send className="h-8 w-8 text-muted-foreground" />
            <p className="font-medium">Belum ada broadcast</p>
            <p className="text-sm text-muted-foreground">
              Buat broadcast WhatsApp pertama Anda.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {broadcasts.map((b: any) => (
            <Card key={b.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{b.name}</span>
                      <Badge
                        variant={
                          b.status === "sent"
                            ? "success"
                            : b.status === "sending"
                              ? "accent"
                              : b.status === "failed"
                                ? "destructive"
                                : "secondary"
                        }
                      >
                        {b.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                      {b.message}
                    </p>
                    <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
                      <span>Total: {formatNumber(b.total_recipients)}</span>
                      <span>Terkirim: {formatNumber(b.delivered)}</span>
                      <span>Dibaca: {formatNumber(b.read_count)}</span>
                      <span>Dibalas: {formatNumber(b.replied)}</span>
                      <span>Gagal: {formatNumber(b.failed)}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {b.scheduled_at
                        ? `Terjadwal: ${formatDate(b.scheduled_at)}`
                        : `Dibuat: ${formatDate(b.created_at)}`}
                    </p>
                  </div>
                  {b.status === "draft" && (
                    <SendBroadcastBtn id={b.id} />
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
