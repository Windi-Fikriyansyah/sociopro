"use client";

import { useState } from "react";
import { connectAccount, disconnectAccount } from "../actions";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PLATFORMS } from "@/lib/platforms";
import { Unlink } from "lucide-react";

export function ConnectAccountForm({
  apiKeys,
}: {
  apiKeys: { id: string; label: string; slots: string }[];
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError("");

    const data = new FormData(e.currentTarget);
    const selectedKeyId = String(data.get("apiKeyId") || "");
    const platform = String(data.get("platform") || "");

    if (!selectedKeyId || !platform) {
      setError("Pilih API Key dan platform.");
      setPending(false);
      return;
    }

    try {
      const authUrl = await connectAccount(selectedKeyId, platform);
      // Redirect user to zernio OAuth — after auth, zernio redirects back to our callback
      window.location.href = authUrl;
    } catch (err: any) {
      setError(err.message || "Gagal menghubungkan akun.");
      setPending(false);
    }
  }

  const hasAvailableKeys = apiKeys.length > 0 && apiKeys.some(k => k.slots !== "2/2");

  return (
    <div>
      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor="apiKeyId" className="text-xs">API Key</Label>
          <Select name="apiKeyId" id="apiKeyId" required className="min-w-[160px]">
            <option value="">Pilih API Key…</option>
            {apiKeys.map((k) => {
              const full = k.slots === "2/2";
              return (
                <option key={k.id} value={k.id} disabled={full}>
                  {k.label} ({k.slots}){full ? " — Penuh" : ""}
                </option>
              );
            })}
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="platform" className="text-xs">Platform</Label>
          <Select name="platform" id="platform" required className="min-w-[140px]">
            <option value="">Pilih…</option>
            {PLATFORMS.filter((p) => p.phase === 1).map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </Select>
        </div>
        <Button type="submit" disabled={pending || !hasAvailableKeys}>
          {pending ? "Mengarahkan…" : "Hubungkan"}
        </Button>
      </form>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function DisconnectBtn({ id, platform }: { id: string; platform: string }) {
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);

  async function handleDisconnect() {
    setPending(true);
    try {
      await disconnectAccount(id);
      setOpen(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="inline-flex">
      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setOpen(true)}>
        <Unlink className="h-4 w-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Putuskan Koneksi</DialogTitle>
            <DialogDescription>
              Yakin ingin memutuskan koneksi akun {platform}? Posting dan AI reply tidak akan berfungsi untuk akun ini.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button variant="destructive" onClick={handleDisconnect} disabled={pending}>
              {pending ? "Memproses…" : "Putuskan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
