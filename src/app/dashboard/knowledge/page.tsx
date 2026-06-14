import { getKnowledgeBase } from "@/lib/queries";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { BookOpen } from "lucide-react";
import { KnowledgeForm, DeleteKnowledgeBtn } from "./knowledge-client";

export default async function KnowledgePage() {
  const items = await getKnowledgeBase();

  return (
    <div>
      <PageHeader
        title="Knowledge Base"
        description="Dokumen dan informasi yang digunakan AI untuk merespons pelanggan"
        action={<KnowledgeForm />}
      />

      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12">
            <BookOpen className="h-8 w-8 text-muted-foreground" />
            <p className="font-medium">Belum ada dokumen</p>
            <p className="text-sm text-muted-foreground">
              Tambahkan FAQ, katalog produk, atau SOP layanan sebagai konteks AI.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((kb: any) => (
            <Card key={kb.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-muted-foreground" />
                      <span className="font-semibold">{kb.title}</span>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap line-clamp-4">
                      {kb.content}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Ditambahkan {formatDate(kb.created_at)}
                    </p>
                  </div>
                  <DeleteKnowledgeBtn id={kb.id} title={kb.title} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
