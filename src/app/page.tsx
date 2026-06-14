import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  MessageSquare,
  Calendar,
  Users,
  Send,
  BarChart3,
  KeyRound,
  Check,
} from "lucide-react";
import { PLATFORMS } from "@/lib/platforms";
import { formatRupiah } from "@/lib/utils";

const features = [
  { icon: Calendar, title: "Auto Posting Multi-Platform", desc: "Buat satu konten, jadwalkan ke Instagram, TikTok, Facebook, X, dan lainnya sekaligus." },
  { icon: MessageSquare, title: "AI Reply Komentar & DM", desc: "Balas komentar dan DM otomatis 24/7 dalam Bahasa Indonesia yang natural." },
  { icon: Send, title: "WhatsApp Broadcast", desc: "Kirim pesan massal terpersonalisasi ke ribuan kontak dengan kepatuhan penuh." },
  { icon: Users, title: "CRM Mini Auto-Save", desc: "Setiap interaksi otomatis tersimpan jadi kontak. Tidak ada prospek yang hilang." },
  { icon: KeyRound, title: "Manajemen Multi API Key", desc: "Hubungkan banyak API key zernio.com, 2 akun per key, terorganisir rapi." },
  { icon: BarChart3, title: "Dashboard Analytics", desc: "Monitor performa semua akun dalam satu halaman terpusat." },
];

const plans = [
  { name: "Starter", price: 199000, items: ["1 API Key", "2 akun sosmed", "100 posting/bulan", "500 AI reply komentar"] },
  { name: "Professional", price: 499000, items: ["3 API Key", "6 akun sosmed", "1.000 posting/bulan", "5.000 AI reply"], featured: true },
  { name: "Business", price: 1499000, items: ["10 API Key", "20 akun sosmed", "Unlimited posting", "Unlimited AI reply"] },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2 font-bold text-lg">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-5 w-5" />
            </div>
            SocialAI Pro
          </div>
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost">Masuk</Button>
            </Link>
            <Link href="/register">
              <Button>Coba Gratis</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 py-20 text-center">
        <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-accent-foreground">
          <Sparkles className="h-4 w-4" /> Didukung AI untuk pasar Indonesia
        </div>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          Kelola semua media sosial bisnismu dari{" "}
          <span className="text-primary">satu dashboard</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          Auto posting terjadwal, AI reply komentar & DM, broadcast WhatsApp, dan
          CRM mini — semua otomatis, semua dalam Bahasa Indonesia.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/register">
            <Button size="lg">Mulai Sekarang — Gratis 14 Hari</Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline">
              Masuk ke Dashboard
            </Button>
          </Link>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
          {PLATFORMS.filter((p) => p.phase === 1).map((p) => (
            <span
              key={p.id}
              className={`rounded-full px-3 py-1 text-xs font-medium ${p.bg} ${p.color}`}
            >
              {p.label}
            </span>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">Semua yang kamu butuhkan</h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">Harga terjangkau</h2>
        <p className="mt-2 text-center text-muted-foreground">
          Pilih paket sesuai skala bisnis Anda
        </p>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`relative rounded-xl border bg-card p-6 shadow-sm ${
                p.featured ? "border-primary ring-2 ring-primary" : "border-border"
              }`}
            >
              {p.featured && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                  Paling Populer
                </span>
              )}
              <h3 className="font-semibold">{p.name}</h3>
              <div className="mt-2 text-3xl font-bold">
                {formatRupiah(p.price)}
                <span className="text-sm font-normal text-muted-foreground">/bln</span>
              </div>
              <ul className="mt-6 space-y-2 text-sm">
                {p.items.map((it) => (
                  <li key={it} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600" /> {it}
                  </li>
                ))}
              </ul>
              <Link href="/register" className="mt-6 block">
                <Button className="w-full" variant={p.featured ? "default" : "outline"}>
                  Pilih {p.name}
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto border-t border-border py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} SocialAI Pro · Platform API: zernio.com · Target Market: Indonesia
      </footer>
    </div>
  );
}
