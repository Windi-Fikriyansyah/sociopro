"use client";

import { useState } from "react";
import { updateContactStatus, addContactNote } from "../actions";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StickyNote } from "lucide-react";

const statusOptions = [
  { value: "baru", label: "Baru" },
  { value: "diproses", label: "Diproses" },
  { value: "deal", label: "Deal" },
  { value: "tidak_tertarik", label: "Tidak Tertarik" },
];

export function ContactStatusBtn({ id, current }: { id: string; current: string }) {
  const [value, setValue] = useState(current);

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newVal = e.target.value;
    setValue(newVal);
    try { await updateContactStatus(id, newVal); } catch {}
  }

  return (
    <Select value={value} onChange={handleChange} className="w-32">
      {statusOptions.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </Select>
  );
}

export function ContactNotesBtn({ id, notes }: { id: string; notes?: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(notes || "");

  async function handleSave() {
    try {
      await addContactNote(id, text);
      setOpen(false);
    } catch {}
  }

  return (
    <div className="inline-flex">
      <Button variant="ghost" size="icon" onClick={() => setOpen(true)}>
        <StickyNote className="h-4 w-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Catatan Kontak</DialogTitle>
          </DialogHeader>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="Tambah catatan..." />
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button onClick={handleSave}>Simpan</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
