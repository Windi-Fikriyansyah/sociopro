import { getAISettings } from "@/lib/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SettingsForm } from "./settings-client";

export default async function SettingsPage() {
  const settings = await getAISettings();

  return (
    <div>
      <PageHeader
        title="AI & Pengaturan"
        description="Konfigurasi AI reply, tone brand, dan preferensi lainnya"
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>AI Reply Komentar & DM</CardTitle></CardHeader>
          <CardContent>
            <SettingsForm settings={settings} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Info Akun & Paket</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="rounded-lg border p-4">
              <p className="font-medium">Tentang SocialAI Pro</p>
              <p className="mt-1 text-muted-foreground">
                Platform auto posting dan AI reply untuk media sosial bisnis Indonesia.
                Terintegrasi dengan zernio.com API.
              </p>
            </div>
            <div className="rounded-lg border p-4">
              <p className="font-medium">Butuh Bantuan?</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Hubungi tim support kami untuk pertanyaan seputar penggunaan platform.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
