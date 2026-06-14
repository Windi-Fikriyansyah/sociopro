import { getSocialAccounts } from "@/lib/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PLATFORM_MAP } from "@/lib/platforms";
import { TIMEZONES } from "@/lib/utils";
import { ComposerForm } from "./composer-client";

export default async function ComposerPage() {
  const accounts = await getSocialAccounts();
  const connectedAccounts = accounts.filter((a: any) => a.status === "connected");

  return (
    <div>
      <PageHeader title="Buat Konten" description="Buat satu konten, publikasikan ke banyak platform sekaligus" />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader><CardTitle>Composer Baru</CardTitle></CardHeader>
            <CardContent>
              <ComposerForm
                accounts={connectedAccounts.map((a: any) => ({
                  id: a.id,
                  platform: a.platform,
                  label: `${a.display_name || a.username || a.platform} (${PLATFORM_MAP[a.platform]?.label ?? a.platform})`,
                }))}
                timezones={TIMEZONES}
              />
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader><CardTitle>Akun Aktif</CardTitle></CardHeader>
            <CardContent>
              {connectedAccounts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Belum ada akun terhubung.{" "}
                  <a href="/dashboard/accounts" className="underline text-primary">Hubungkan akun</a> dulu.
                </p>
              ) : (
                <div className="space-y-2">
                  {connectedAccounts.map((a: any) => {
                    const pm = PLATFORM_MAP[a.platform];
                    return (
                      <div key={a.id} className="flex items-center gap-2 text-sm">
                        <span className={`h-2 w-2 rounded-full ${pm?.bg ?? "bg-secondary"}`} />
                        <span className={pm?.color}>{pm?.label ?? a.platform}</span>
                        <span className="text-muted-foreground">@{a.username || a.display_name}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
