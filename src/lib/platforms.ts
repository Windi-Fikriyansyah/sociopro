import type { ZernioPlatform } from "@/lib/zernio";

export interface PlatformMeta {
  id: string; // our enum value
  zernio: ZernioPlatform; // value used in zernio API
  label: string;
  phase: 1 | 2 | 3;
  color: string; // tailwind text color class
  bg: string; // tailwind bg class
  posting: boolean;
  replyComment: boolean;
  replyDM: boolean;
}

export const PLATFORMS: PlatformMeta[] = [
  { id: "instagram", zernio: "instagram", label: "Instagram", phase: 1, color: "text-pink-600", bg: "bg-pink-100", posting: true, replyComment: true, replyDM: true },
  { id: "tiktok", zernio: "tiktok", label: "TikTok", phase: 1, color: "text-neutral-900", bg: "bg-neutral-100", posting: true, replyComment: true, replyDM: true },
  { id: "facebook", zernio: "facebook", label: "Facebook", phase: 1, color: "text-blue-600", bg: "bg-blue-100", posting: true, replyComment: true, replyDM: true },
  { id: "twitter", zernio: "twitter", label: "X (Twitter)", phase: 1, color: "text-neutral-900", bg: "bg-neutral-100", posting: true, replyComment: true, replyDM: true },
  { id: "youtube", zernio: "youtube", label: "YouTube", phase: 1, color: "text-red-600", bg: "bg-red-100", posting: true, replyComment: true, replyDM: false },
  { id: "whatsapp", zernio: "whatsapp", label: "WhatsApp Business", phase: 1, color: "text-green-600", bg: "bg-green-100", posting: true, replyComment: true, replyDM: true },
  { id: "linkedin", zernio: "linkedin", label: "LinkedIn", phase: 2, color: "text-sky-700", bg: "bg-sky-100", posting: true, replyComment: true, replyDM: true },
  { id: "threads", zernio: "threads", label: "Threads", phase: 2, color: "text-neutral-900", bg: "bg-neutral-100", posting: true, replyComment: true, replyDM: false },
  { id: "pinterest", zernio: "pinterest", label: "Pinterest", phase: 3, color: "text-red-700", bg: "bg-red-100", posting: true, replyComment: false, replyDM: false },
];

export const PLATFORM_MAP: Record<string, PlatformMeta> = Object.fromEntries(
  PLATFORMS.map((p) => [p.id, p]),
);

export function platformLabel(id: string): string {
  return PLATFORM_MAP[id]?.label ?? id;
}

export const MAX_ACCOUNTS_PER_KEY = 2;
