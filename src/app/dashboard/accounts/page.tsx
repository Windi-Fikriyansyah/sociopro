import { getApiKeys, getSocialAccounts } from "@/lib/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PLATFORMS, PLATFORM_MAP, MAX_ACCOUNTS_PER_KEY } from "@/lib/platforms";
import { formatDate } from "@/lib/utils";
import { ConnectAccountForm, DisconnectBtn } from "./accounts-client";
import { Share2 } from "lucide-react";

const MESSAGES: Record<string, string> = {
  ok: "Akun sosial media berhasil dihubungkan!",
  quota_full: "Gagal: API Key sudah penuh (maksimal 2 akun).",
  duplicate: "Akun ini sudah terhubung sebelumnya.",
  key_not_found: "API Key tidak ditemukan.",
  save_failed: "Gagal menyimpan akun. Coba lagi.",
  server_error: "Terjadi kesalahan server. Coba lagi.",
};

export default async function AccountsPage(props: { searchParams?: Promise<Record<string, string>> }) {
  const [accounts, apiKeys] = await Promise.all([getSocialAccounts(), getApiKeys()]);
  const searchParams = await props.searchParams;
  const msg = searchParams?.error ? MESSAGES[searchParams.error] : searchParams?.connected === "ok" ? MESSAGES.ok : null;

  const activeKeys = apiKeys.filter((k: any) => k.status === "active");
  const availableSlots: { id: string; label: string; slots: string }[] = [];

  for (const k of activeKeys) {
    const connected = (k as any).social_accounts?.[0]?.count ?? 0;
    availableSlots.push({
      id: k.id,
      label: k.label,
      slots: `${connected}/${MAX_ACCOUNTS_PER_KEY}`,
    });
  }

  return (
    <div>
      <PageHeader
        title="Akun Sosial Media"
        description="Kelola koneksi akun sosial media Anda"
        action={
          <ConnectAccountForm apiKeys={availableSlots} />
        }
      />

      {msg && (
        <div className={`mb-4 rounded-lg border px-4 py-3 text-sm ${msg === MESSAGES.ok ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800"}`}>
          {msg}
        </div>
      )}

      {accounts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent">
              <Share2 className="h-6 w-6 text-accent-foreground" />
            </div>
            <p className="font-medium">Belum ada akun terhubung</p>
            <p className="text-sm text-muted-foreground">
              Hubungkan akun sosial media Anda untuk mulai auto posting dan AI reply.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {accounts.map((acct: any) => {
            const platform = PLATFORM_MAP[acct.platform];
            return (
              <Card key={acct.id}>
                <CardContent className="flex items-center justify-between p-5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${platform?.bg ?? "bg-secondary"}`}>
                      <span className={`text-lg font-bold ${platform?.color ?? "text-foreground"}`}>
                        {platform?.label?.charAt(0) ?? "?"}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{acct.display_name || acct.username || acct.platform}</span>
                        <Badge variant={acct.status === "connected" ? "success" : "secondary"}>
                          {acct.status}
                        </Badge>
                        {platform && <span className={`text-xs ${platform.color}`}>{platform.label}</span>}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {acct.username && `@${acct.username} · `}
                        API Key: {acct.api_keys?.label ?? "-"} · {formatDate(acct.created_at)}
                      </p>
                    </div>
                  </div>
                  <DisconnectBtn id={acct.id} platform={platform?.label ?? acct.platform} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
