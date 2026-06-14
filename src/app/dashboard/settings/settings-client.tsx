"use client";

import { useState } from "react";
import { saveAISettings } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export function SettingsForm({ settings }: { settings: any }) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError("");
    setSuccess(false);
    try {
      await saveAISettings(new FormData(e.currentTarget));
      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="comment_mode">Mode Reply Komentar</Label>
        <Select
          name="comment_mode"
          defaultValue={settings?.comment_mode || "semi"}
        >
          <option value="auto">Otomatis penuh</option>
          <option value="semi">Semi-otomatis (perlu approve)</option>
          <option value="manual">Manual dengan saran AI</option>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="dm_mode">Mode Reply DM</Label>
        <Select
          name="dm_mode"
          defaultValue={settings?.dm_mode || "semi"}
        >
          <option value="auto">Otomatis penuh</option>
          <option value="semi">Semi-otomatis (perlu approve)</option>
          <option value="manual">Manual dengan saran AI</option>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="language">Bahasa</Label>
        <Select name="language" defaultValue={settings?.language || "auto"}>
          <option value="auto">Deteksi otomatis</option>
          <option value="id">Bahasa Indonesia</option>
          <option value="en">English</option>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tone">Tone Brand</Label>
        <Select name="tone" defaultValue={settings?.tone || "semi-formal"}>
          <option value="formal">Formal</option>
          <option value="semi-formal">Semi-formal</option>
          <option value="santai">Santai</option>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="persona">Nama Bot / Persona (opsional)</Label>
        <Input
          id="persona"
          name="persona"
          defaultValue={settings?.persona || ""}
          placeholder="Mis: Siska (Asisten AI)"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="welcome_message">Pesan Sambutan DM</Label>
        <Textarea
          id="welcome_message"
          name="welcome_message"
          defaultValue={
            settings?.welcome_message ||
            "Halo! Terima kasih sudah menghubungi kami. Ada yang bisa kami bantu?"
          }
          rows={2}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="business_hours_start">Jam Buka</Label>
          <Input
            id="business_hours_start"
            name="business_hours_start"
            type="time"
            defaultValue={settings?.business_hours_start || "08:00"}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="business_hours_end">Jam Tutup</Label>
          <Input
            id="business_hours_end"
            name="business_hours_end"
            type="time"
            defaultValue={settings?.business_hours_end || "17:00"}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reply_delay_minutes">Delay Reply (menit)</Label>
        <Input
          id="reply_delay_minutes"
          name="reply_delay_minutes"
          type="number"
          min={0}
          max={60}
          defaultValue={settings?.reply_delay_minutes || 5}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {success && <p className="text-sm text-green-600">Pengaturan berhasil disimpan!</p>}

      <Button type="submit" disabled={pending}>
        {pending ? "Menyimpan…" : "Simpan Pengaturan"}
      </Button>
    </form>
  );
}
