"use client";

import { useState } from "react";
import { createBroadcast, sendBroadcast } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, Send, Loader2 } from "lucide-react";

export function BroadcastForm({
  accounts,
}: {
  accounts: { id: string; username?: string; display_name?: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError("");
    try {
      const data = new FormData(e.currentTarget);
      await createBroadcast(data);
      setOpen(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Broadcast Baru</Button>
      <DialogContent onClose={() => setOpen(false)}>
        <DialogHeader>
          <DialogTitle>Buat Broadcast WhatsApp</DialogTitle>
          <DialogDescription>
            Pesan akan dikirim ke segmen kontak yang dipilih.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nama Kampanye</Label>
            <Input id="name" name="name" required placeholder="Promo Akhir Tahun" />
          </div>
          {accounts.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="accountId">Akun WhatsApp</Label>
              <Select name="accountId">
                <option value="">Pilih akun…</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.display_name || a.username || a.id}</option>
                ))}
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="message">Pesan</Label>
            <Textarea id="message" name="message" rows={4} required
              placeholder="Halo {{nama}}, ada promo spesial untuk Anda!" />
            <p className="text-xs text-muted-foreground">
              Gunakan {"{{nama}}"}, {"{{kota}}"}, {"{{produk}}"} untuk personalisasi.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tags">Segmen (tag)</Label>
            <Input id="tags" name="tags" placeholder="vip, pelanggan-aktif (pisahkan dengan koma)" />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Menyimpan…" : "Simpan Draft"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SendBroadcastBtn({ id }: { id: string }) {
  const [pending, setPending] = useState(false);

  async function handleSend() {
    setPending(true);
    try {
      await sendBroadcast(id);
    } finally {
      setPending(false);
    }
  }

  return (
    <Button size="sm" onClick={handleSend} disabled={pending}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
      Kirim
    </Button>
  );
}
