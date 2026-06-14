"use client";

import { useState } from "react";
import { createPost } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Loader2 } from "lucide-react";

export function ComposerForm({
  accounts,
  timezones,
}: {
  accounts: { id: string; platform: string; label: string }[];
  timezones: { value: string; label: string }[];
}) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError("");
    setSuccess(false);
    try {
      await createPost(new FormData(e.currentTarget));
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || "Gagal membuat posting.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="content">Konten</Label>
        <Textarea
          id="content"
          name="content"
          rows={5}
          required
          placeholder="Tulis konten Anda di sini... Akan dipublikasikan ke semua platform yang dipilih."
        />
      </div>

      <div className="space-y-2">
        <Label>Target Akun</Label>
        <div className="grid grid-cols-2 gap-2">
          {accounts.map((a) => (
            <label key={a.id} className="flex items-center gap-2 rounded-md border border-input px-3 py-2 text-sm hover:bg-secondary cursor-pointer">
              <input type="checkbox" name="accountIds" value={a.id} className="rounded border-gray-300" />
              {a.label}
            </label>
          ))}
        </div>
        {accounts.length === 0 && (
          <p className="text-sm text-muted-foreground">Hubungkan akun sosial media terlebih dahulu.</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="scheduledFor">Jadwalkan (opsional)</Label>
          <Input id="scheduledFor" name="scheduledFor" type="datetime-local" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="timezone">Zona Waktu</Label>
          <Select name="timezone">
            {timezones.map((tz) => (
              <option key={tz.value} value={tz.value}>{tz.label}</option>
            ))}
          </Select>
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {success && <p className="text-sm text-green-600">Posting berhasil dibuat!</p>}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending || accounts.length === 0}>
          {pending ? <><Loader2 className="h-4 w-4 animate-spin" /> Menyimpan…</> : "Simpan"}
        </Button>
        <Button
          type="submit"
          variant="outline"
          name="publishNow"
          value="true"
          disabled={pending || accounts.length === 0}
        >
          Publikasikan Sekarang
        </Button>
      </div>
    </form>
  );
}
