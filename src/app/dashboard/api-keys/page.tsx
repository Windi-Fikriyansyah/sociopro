import { getApiKeys } from "@/lib/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MAX_ACCOUNTS_PER_KEY } from "@/lib/platforms";
import { formatDate } from "@/lib/utils";
import { KeyRound, Plus } from "lucide-react";
import { DeleteApiKeyBtn, ToggleApiKeyBtn, AddApiKeyForm, TestConnectionBtn, CopyWebhookUrl } from "./api-keys-client";

export default async function ApiKeysPage() {
  const keys = await getApiKeys();
  const canAddMore = true; // no server-side limit per user

  return (
    <div>
      <PageHeader
        title="Manajemen API Key"
        description="Setiap API key zernio.com dapat terhubung ke maksimal 2 akun sosial media"
        action={
          <AddApiKeyForm />
        }
      />

      {keys.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <KeyRound className="h-6 w-6" />
            </div>
            <p className="font-medium">Belum ada API Key</p>
            <p className="text-sm text-muted-foreground">
              Tambahkan API key zernio.com Anda untuk mulai menghubungkan akun sosial media.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {keys.map((k: any) => {
            const connected = k.social_accounts?.[0]?.count ?? 0;
            const slots = `${connected}/${MAX_ACCOUNTS_PER_KEY}`;
            return (
              <Card key={k.id}>
                <CardContent className="flex items-center justify-between p-5">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{k.label}</span>
                      <Badge variant={k.status === "active" ? "success" : "secondary"}>
                        {k.status === "active" ? "Aktif" : "Nonaktif"}
                      </Badge>
                      <Badge variant={connected >= MAX_ACCOUNTS_PER_KEY ? "warning" : "outline"}>
                        {slots}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground font-mono">{k.key_preview}</p>
                    <p className="text-xs text-muted-foreground">Ditambahkan {formatDate(k.created_at)}</p>
                    {k.webhook_id && (
                      <div className="mt-1 flex items-center gap-1">
                        <span className="text-[10px] text-green-500 font-semibold">Webhook:</span>
                        <CopyWebhookUrl id={k.id} />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <TestConnectionBtn id={k.id} />
                    <ToggleApiKeyBtn id={k.id} current={k.status} />
                    <DeleteApiKeyBtn id={k.id} label={k.label} hasAccounts={connected > 0} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
