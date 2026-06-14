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
import { Plus, Unlink, ExternalLink } from "lucide-react";

export function ConnectAccountForm({
  apiKeys,
}: {
  apiKeys: { id: string; label: string; slots: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"form" | "redirect">("form");
  const [redirectUrl, setRedirectUrl] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError("");

    const data = new FormData(e.currentTarget);
    const apiKeyId = String(data.get("apiKeyId") || "");
    const platform = String(data.get("platform") || "");

    if (!apiKeyId || !platform) {
      setError("Pilih API Key dan platform.");
      setPending(false);
      return;
    }

    try {
      const result = await connectAccount(apiKeyId, platform);
      if (result.redirectUrl) {
        setRedirectUrl(result.redirectUrl);
        setStep("redirect");
      }
    } catch (err: any) {
      setError(err.message || "Gagal menghubungkan akun.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setStep("form"); }}>
      <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Hubungkan Akun</Button>
      <DialogContent onClose={() => setOpen(false)}>
        {step === "redirect" ? (
          <>
            <DialogHeader>
              <DialogTitle>Autentikasi OAuth</DialogTitle>
              <DialogDescription>
                Buka tautan berikut untuk mengizinkan akses akun sosial media Anda melalui zernio.com.
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-lg border bg-muted p-4 break-all text-sm">
              {redirectUrl}
            </div>
            <DialogFooter>
              <a href={redirectUrl} target="_blank" rel="noopener noreferrer">
                <Button><ExternalLink className="h-4 w-4" /> Buka Tautan</Button>
              </a>
              <Button variant="outline" onClick={() => { setStep("form"); setOpen(false); }}>Tutup</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Hubungkan Akun Sosial Media</DialogTitle>
              <DialogDescription>
                Pilih API Key yang akan digunakan dan platform tujuan.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="apiKeyId">API Key</Label>
                <Select name="apiKeyId" required>
                  <option value="">Pilih API Key…</option>
                  {apiKeys.map((k) => (
                    <option key={k.id} value={k.id}>{k.label} ({k.slots})</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="platform">Platform</Label>
                <Select name="platform" required>
                  <option value="">Pilih platform…</option>
                  {PLATFORMS.filter((p) => p.phase === 1).map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </Select>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
                <Button type="submit" disabled={pending}>
                  {pending ? "Memproses…" : "Lanjutkan OAuth"}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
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
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setOpen(true)}>
        <Unlink className="h-4 w-4" />
      </Button>
      <DialogContent onClose={() => setOpen(false)}>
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
  );
}
