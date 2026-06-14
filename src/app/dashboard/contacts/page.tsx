import { getContacts } from "@/lib/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatDate, formatNumber } from "@/lib/utils";
import { PLATFORM_MAP } from "@/lib/platforms";
import { Users, Download } from "lucide-react";
import { ContactStatusBtn, ContactNotesBtn } from "./contacts-client";

export default async function ContactsPage() {
  const contacts = await getContacts();

  const statusCounts: Record<string, number> = {};
  for (const c of contacts) {
    statusCounts[c.lead_status] = (statusCounts[c.lead_status] || 0) + 1;
  }

  return (
    <div>
      <PageHeader
        title="Kontak (CRM Mini)"
        description="Database kontak otomatis dari semua interaksi"
      />

      <div className="mb-6 grid grid-cols-4 gap-3">
        {[
          { label: "Semua", count: contacts.length },
          { label: "baru", labelDisplay: "Baru" },
          { label: "diproses", labelDisplay: "Diproses" },
          { label: "deal", labelDisplay: "Deal" },
          { label: "tidak_tertarik", labelDisplay: "Tidak Tertarik" },
        ].map(
          (s) =>
            s.label && (
              <Card key={s.label}>
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold">
                    {s.label === "Semua"
                      ? contacts.length
                      : statusCounts[s.label] || 0}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {s.labelDisplay || s.label}
                  </p>
                </CardContent>
              </Card>
            ),
        )}
      </div>

      {contacts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12">
            <Users className="h-8 w-8 text-muted-foreground" />
            <p className="font-medium">Belum ada kontak</p>
            <p className="text-sm text-muted-foreground">
              Kontak akan otomatis tersimpan saat ada komentar, DM, atau chat WhatsApp masuk.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Semua Kontak ({contacts.length})</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-2 font-medium">Nama / Username</th>
                  <th className="pb-2 font-medium">Platform</th>
                  <th className="pb-2 font-medium">Label</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Skor</th>
                  <th className="pb-2 font-medium">Terakhir Interaksi</th>
                  <th className="pb-2 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((c: any) => {
                  const pm = PLATFORM_MAP[c.platform];
                  const statusLabel: Record<string, string> = {
                    baru: "Baru",
                    diproses: "Diproses",
                    deal: "Deal",
                    tidak_tertarik: "Tidak Tertarik",
                  };
                  return (
                    <tr key={c.id} className="border-b last:border-0">
                      <td className="py-3">
                        <div className="font-medium">{c.name || c.username || "-"}</div>
                        {c.phone && <div className="text-xs text-muted-foreground">{c.phone}</div>}
                      </td>
                      <td className="py-3">
                        {pm && <span className={`text-xs ${pm.color}`}>{pm.label}</span>}
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1">
                          {(c.tags ?? []).map((t: string) => (
                            <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>
                          ))}
                        </div>
                      </td>
                      <td className="py-3">
                        <ContactStatusBtn id={c.id} current={c.lead_status} />
                      </td>
                      <td className="py-3">
                        {c.priority_score > 0 && (
                          <span className={
                            c.priority_score > 70 ? "text-green-600 font-medium" : c.priority_score > 40 ? "text-amber-600" : "text-muted-foreground"
                          }>
                            {c.priority_score}
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-xs text-muted-foreground">
                        {formatDate(c.last_interaction_at)}
                      </td>
                      <td className="py-3">
                        <ContactNotesBtn id={c.id} notes={c.notes} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
