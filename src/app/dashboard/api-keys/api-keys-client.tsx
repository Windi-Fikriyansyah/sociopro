"use client";

import { useState } from "react";
import { addApiKey, deleteApiKey, toggleApiKey, testZernioConnection } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, Loader2, Copy, Check } from "lucide-react";

export function AddApiKeyForm() {
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError("");
    const data = new FormData(e.currentTarget);
    try {
      await addApiKey(String(data.get("label") || ""), String(data.get("key") || ""));
      setShow(false);
    } catch (err: any) {
      setError(err.message || "Gagal menyimpan API key.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <Button onClick={() => setShow(true)}>
        <Plus className="h-4 w-4" /> Tambah API Key
      </Button>
      <Dialog open={show} onOpenChange={setShow}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah API Key zernio.com</DialogTitle>
            <DialogDescription>Masukkan API key dari zernio.com untuk menghubungkan akun sosial media.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex gap-3">
              <div className="flex-1 space-y-2">
                <Label htmlFor="label">Label</Label>
                <Input id="label" name="label" required placeholder="Mis: Brand A, Klien B" />
              </div>
              <div className="flex-[2] space-y-2">
                <Label htmlFor="key">API Key</Label>
                <Input id="key" name="key" required placeholder="sk_..." className="font-mono" />
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter className="flex gap-2">
              <Button type="submit" disabled={pending}>
                {pending ? <><Loader2 className="h-4 w-4 animate-spin" /> Memvalidasi…</> : "Simpan"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setShow(false)}>
                Batal
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function TestConnectionBtn({ id }: { id: string }) {
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "fail">("idle");
  const [message, setMessage] = useState("");

  async function handleTest() {
    setStatus("loading");
    setMessage("");
    try {
      const res = await testZernioConnection(id);
      setStatus(res.ok ? "ok" : "fail");
      setMessage(res.message);
    } catch (err: any) {
      setStatus("fail");
      setMessage(err.message || "Gagal terhubung.");
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="ghost"
        size="sm"
        onClick={handleTest}
        disabled={status === "loading"}
        className="text-xs"
      >
        {status === "loading" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : status === "ok" ? (
          <span className="text-green-600">&#10003;</span>
        ) : status === "fail" ? (
          <span className="text-destructive">&#10007;</span>
        ) : (
          <span className="text-muted-foreground">&#8635;</span>
        )}
        {status === "loading" ? "Mengetes…" : "Test"}
      </Button>
      {message && (
        <span className={`text-xs ${status === "ok" ? "text-green-600" : "text-destructive"}`}>
          {message}
        </span>
      )}
    </div>
  );
}

export function DeleteApiKeyBtn({
  id,
  label,
  hasAccounts,
}: {
  id: string;
  label: string;
  hasAccounts: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setPending(true);
    setError("");
    try {
      await deleteApiKey(id);
      setOpen(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="text-destructive"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus API Key</DialogTitle>
            <DialogDescription>
              {hasAccounts
                ? `Hapus dulu akun sosial yang terhubung dengan "${label}" sebelum menghapus API Key.`
                : `Yakin ingin menghapus "${label}"? Tindakan ini tidak bisa dibatalkan.`}
            </DialogDescription>
          </DialogHeader>
          {error && <p className="text-sm text-destructive">{error}</p>}
          {!hasAccounts && (
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
              <Button variant="destructive" onClick={handleDelete} disabled={pending}>
                {pending ? "Menghapus…" : "Hapus"}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ToggleApiKeyBtn({
  id,
  current,
}: {
  id: string;
  current: string;
}) {
  const [pending, setPending] = useState(false);

  async function handleToggle() {
    setPending(true);
    const newStatus = current === "active" ? "inactive" : "active";
    try {
      await toggleApiKey(id, newStatus);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <Switch
        checked={current === "active"}
        onCheckedChange={handleToggle}
        disabled={pending}
      />
    </div>
  );
}

export function CopyWebhookUrl({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);

  const base = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
  const url = `${base}/api/webhooks/zernio/${id}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  }

  return (
    <div className="flex items-center gap-1">
      <span className="font-mono text-[10px] text-muted-foreground truncate max-w-[200px]">
        {url}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="shrink-0 text-muted-foreground hover:text-foreground"
        title="Salin URL webhook"
      >
        {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
      </button>
    </div>
  );
}
