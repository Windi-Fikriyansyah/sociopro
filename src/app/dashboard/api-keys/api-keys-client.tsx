"use client";

import { useState } from "react";
import { addApiKey, deleteApiKey, toggleApiKey } from "../actions";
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
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Trash2, Loader2, X, ChevronDown, ChevronUp } from "lucide-react";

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
      {!show ? (
        <Button onClick={() => setShow(true)}>
          <Plus className="h-4 w-4" /> Tambah API Key
        </Button>
      ) : (
        <Card className="border-primary">
          <CardContent className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold">Tambah API Key zernio.com</h3>
              <button onClick={() => setShow(false)} className="rounded-md p-1 text-muted-foreground hover:bg-secondary">
                <X className="h-4 w-4" />
              </button>
            </div>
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
              <div className="flex gap-2">
                <Button type="submit" disabled={pending}>
                  {pending ? <><Loader2 className="h-4 w-4 animate-spin" /> Memvalidasi…</> : "Simpan"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setShow(false)}>
                  Batal
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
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
        <DialogContent onClose={() => setOpen(false)}>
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
