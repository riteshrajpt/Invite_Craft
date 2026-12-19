import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { InvitationStyle, LanguageCode } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(paise: number, currency = 'INR'): string {
  const amount = paise / 100;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `₹${amount}`;
  }
}

export function formatDateReadable(dateStr: string, lang: 'en' | 'hi' = 'en'): string {
  if (!dateStr) return lang === 'hi' ? 'तिथि शीघ्र' : 'Date TBD';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function formatShortDate(isoStr: string): string {
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return isoStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function generateSlug(base: string): string {
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 26);
  const rand = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(rand);
  } else {
    for (let i = 0; i < rand.length; i++) rand[i] = Math.floor(Math.random() * 256);
  }
  const token = Array.from(rand)
    .map((b) => b.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 10);
  return `${clean || 'invite'}-${token}`;
}

export function generateId(prefix = 'ic'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function sanitizeText(value: string, maxLen = 500): string {
  return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

export function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getStyleLabel(style: InvitationStyle): string {
  const labels: Record<InvitationStyle, string> = {
    minimal: 'Minimal',
    royal: 'Royal',
    traditional_indian: 'Traditional Indian',
    modern: 'Modern',
    floral: 'Floral',
    luxury: 'Luxury',
    cartoon: 'Cartoon',
    rustic: 'Rustic',
    festive: 'Festive',
  };
  return labels[style] ?? style;
}

export function getLanguageLabel(lang: LanguageCode): string {
  const labels: Record<LanguageCode, string> = {
    en: 'English',
    hi: 'Hindi',
    'en-hi': 'English & Hindi',
  };
  return labels[lang] ?? lang;
}

export function buildWhatsAppShareUrl(text: string, url?: string): string {
  const combined = url ? `${text}\n\n${url}` : text;
  return `https://wa.me/?text=${encodeURIComponent(combined)}`;
}

export function buildFacebookShareUrl(url: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

export function readFileAsDataUrl(file: File, maxSizeMb = 5): Promise<string> {
  return new Promise((resolve, reject) => {
    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      reject(new Error('Please upload a PNG, JPG, or WebP image.'));
      return;
    }
    if (file.size > maxSizeMb * 1024 * 1024) {
      reject(new Error(`Image must be smaller than ${maxSizeMb} MB.`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}
