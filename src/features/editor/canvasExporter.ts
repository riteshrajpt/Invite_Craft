import type {
  ExportDimension,
  InvitationFieldValues,
  StyleOverrides,
  Template,
} from '@/types';
import { formatDateReadable } from '@/utils';
import { resolvePalette } from '@/features/templates/paletteUtils';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function getHeadingFont(family?: StyleOverrides['fontFamily'], fallback?: StyleOverrides['fontFamily']) {
  const f = family ?? fallback ?? 'display';
  if (f === 'script') return '"Great Vibes", "Playfair Display", "Noto Serif Devanagari", cursive';
  if (f === 'serif') return '"Cormorant Garamond", "Noto Serif Devanagari", Georgia, serif';
  if (f === 'devanagari') return '"Noto Serif Devanagari", "Playfair Display", Georgia, serif';
  if (f === 'sans') return '"Inter", "Noto Sans Devanagari", system-ui, sans-serif';
  return '"Playfair Display", "Noto Serif Devanagari", Georgia, serif';
}

export async function renderInvitationToBlob(options: {
  template: Template;
  values: InvitationFieldValues;
  overrides?: StyleOverrides;
  dimension: ExportDimension;
  format: 'png' | 'jpg';
  watermark: boolean;
}): Promise<Blob> {
  const { template, values, overrides, dimension, format, watermark } = options;

  // Ensure webfonts (including Hindi Devanagari) are loaded before drawing
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const width = 1080;
  const height = dimension === '1080x1350' ? 1350 : 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const palette = resolvePalette(template, overrides);
  const headingFont = getHeadingFont(overrides?.fontFamily, template.definition.defaultFontFamily);
  const bodyFont = '"Inter", "Noto Sans Devanagari", system-ui, sans-serif';
  const scale = overrides?.textScale ?? 1;
  const cx = width / 2;

  // 1. Background
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, width, height);

  // Subtle paper texture dots
  ctx.fillStyle = `${palette.accent}18`;
  for (let x = 24; x < width; x += 44) {
    for (let y = 24; y < height; y += 44) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // 2. Signature border & motif per template artworkKind
  const kind = template.definition.artworkKind;
  if (kind === 'summit-editorial-keynote') {
    ctx.fillStyle = palette.surface;
    ctx.fillRect(0, 0, width, height * 0.34);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(0, height * 0.34, width, 12);
  } else {
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 48, 48, width - 96, height - 96, kind === 'blush-garden-brunch' ? 220 : 28);
    ctx.stroke();

    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.6;
    drawRoundedRect(ctx, 68, 68, width - 136, height - 136, kind === 'blush-garden-brunch' ? 200 : 18);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Royal arch accent for haveli / jaipur
  if (kind === 'royal-emerald-haveli' || kind === 'jaipur-palace-courtyard') {
    ctx.beginPath();
    ctx.moveTo(100, height - 130);
    ctx.lineTo(100, 380);
    ctx.quadraticCurveTo(100, 140, cx, 108);
    ctx.quadraticCurveTo(width - 100, 140, width - 100, 380);
    ctx.lineTo(width - 100, height - 130);
    ctx.closePath();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.65;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Engagement rings
  if (kind === 'written-in-gold') {
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx - 42, 230, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 42, 230, 56, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 3. Optional top blessing & milestone
  ctx.textAlign = 'center';
  let cursorY = kind === 'written-in-gold' ? 350 : kind === 'summit-editorial-keynote' ? 140 : 190;

  if (values.blessingLine) {
    ctx.fillStyle = palette.accent;
    ctx.font = `600 30px ${bodyFont}`;
    ctx.fillText(values.blessingLine, cx, cursorY);
    cursorY += 54;
  }

  if (values.milestone) {
    ctx.fillStyle = kind === 'summit-editorial-keynote' ? '#FAF7F2' : palette.muted;
    ctx.font = `500 26px ${bodyFont}`;
    ctx.fillText(values.milestone.toUpperCase(), cx, cursorY);
    cursorY += 56;
  }

  // 4. Optional user photo
  if (overrides?.photoDataUrl && template.definition.supportsPhoto) {
    try {
      const img = await loadImage(overrides.photoDataUrl);
      const frameW = Math.min(440, width * 0.42);
      const frameH = template.definition.photoShape === 'circle' ? frameW : frameW * 1.12;
      const fx = cx - frameW / 2;
      const fy = cursorY + 12;

      ctx.save();
      if (template.definition.photoShape === 'circle') {
        ctx.beginPath();
        ctx.arc(cx, fy + frameH / 2, frameW / 2, 0, Math.PI * 2);
      } else if (template.definition.photoShape === 'arch') {
        ctx.beginPath();
        ctx.moveTo(fx, fy + frameH);
        ctx.lineTo(fx, fy + frameW / 2);
        ctx.arc(cx, fy + frameW / 2, frameW / 2, Math.PI, 0);
        ctx.lineTo(fx + frameW, fy + frameH);
        ctx.closePath();
      } else {
        drawRoundedRect(ctx, fx, fy, frameW, frameH, 24);
      }
      ctx.clip();

      const zoom = overrides.photoZoom ?? 1;
      const ratio = Math.max(frameW / img.width, frameH / img.height) * zoom;
      const drawW = img.width * ratio;
      const drawH = img.height * ratio;
      const offsetX = ((overrides.photoOffsetX ?? 0) / 100) * frameW;
      const offsetY = ((overrides.photoOffsetY ?? 0) / 100) * frameH;
      ctx.drawImage(img, cx - drawW / 2 + offsetX, fy + frameH / 2 - drawH / 2 + offsetY, drawW, drawH);
      ctx.restore();

      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 4;
      if (template.definition.photoShape === 'circle') {
        ctx.beginPath();
        ctx.arc(cx, fy + frameH / 2, frameW / 2, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        drawRoundedRect(ctx, fx, fy, frameW, frameH, 24);
        ctx.stroke();
      }
      cursorY = fy + frameH + 64;
    } catch {
      // Skip image cleanly if decoding fails
    }
  } else {
    cursorY += dimension === '1080x1920' ? 110 : 40;
  }

  // 5. Event title & primary names
  ctx.fillStyle = kind === 'summit-editorial-keynote' ? '#FAF7F2' : palette.muted;
  ctx.font = `500 32px ${bodyFont}`;
  ctx.fillText(values.eventTitle, cx, cursorY);
  cursorY += 96;

  ctx.fillStyle =
    kind === 'summit-editorial-keynote'
      ? '#FAF7F2'
      : kind === 'royal-emerald-haveli'
      ? palette.accent
      : palette.primary;
  const nameSize = Math.round(108 * scale);
  ctx.font = `600 ${nameSize}px ${headingFont}`;
  const nameLines = wrapText(ctx, values.primaryNames, width - 190, 2);
  for (const line of nameLines) {
    ctx.fillText(line, cx, cursorY);
    cursorY += nameSize * 1.12;
  }

  if (values.secondaryNames) {
    ctx.fillStyle = kind === 'summit-editorial-keynote' ? palette.accent : palette.muted;
    ctx.font = `italic 30px ${headingFont}`;
    ctx.fillText(values.secondaryNames, cx, cursorY + 12);
    cursorY += 56;
  }

  // Decorative divider
  cursorY += 18;
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 120, cursorY);
  ctx.lineTo(cx + 120, cursorY);
  ctx.stroke();
  cursorY += 68;

  // 6. Message
  ctx.fillStyle = palette.text;
  ctx.font = `400 32px ${bodyFont}`;
  const msgLines = wrapText(ctx, values.message, width - 220, 4);
  for (const line of msgLines) {
    ctx.fillText(line, cx, cursorY);
    cursorY += 48;
  }

  // 7. Date, Time, Venue, Host anchored near bottom
  const footerY = height - (dimension === '1080x1920' ? 420 : 300);
  ctx.fillStyle = kind === 'royal-emerald-haveli' ? palette.accent : palette.primary;
  ctx.font = `600 42px ${headingFont}`;
  ctx.fillText(formatDateReadable(values.date, overrides?.languageMode ?? 'en'), cx, footerY);

  ctx.fillStyle = palette.text;
  ctx.font = `500 32px ${bodyFont}`;
  ctx.fillText(values.time, cx, footerY + 54);

  if (values.secondaryEventLabel && values.secondaryEventTime) {
    ctx.fillStyle = palette.muted;
    ctx.font = `400 26px ${bodyFont}`;
    ctx.fillText(`${values.secondaryEventLabel} · ${values.secondaryEventTime}`, cx, footerY + 100);
  }

  ctx.fillStyle = palette.primary;
  ctx.font = `600 34px ${bodyFont}`;
  ctx.fillText(values.venue, cx, footerY + 162);

  ctx.fillStyle = palette.muted;
  ctx.font = `400 26px ${bodyFont}`;
  const addrLines = wrapText(ctx, values.address, width - 220, 2);
  addrLines.forEach((line, idx) => {
    ctx.fillText(line, cx, footerY + 206 + idx * 36);
  });

  if (values.hostDetails) {
    ctx.fillStyle = palette.accent;
    ctx.font = `500 24px ${bodyFont}`;
    ctx.fillText(values.hostDetails, cx, height - 110);
  }

  // 8. Watermark if unpaid
  if (watermark) {
    ctx.save();
    ctx.translate(cx, height / 2);
    ctx.rotate(-0.48);
    ctx.font = `700 48px ${bodyFont}`;
    ctx.fillStyle = 'rgba(35, 60, 52, 0.24)';
    ctx.fillText('INVITECRAFT PREVIEW', 0, -240);
    ctx.fillText('INVITECRAFT PREVIEW', 0, 0);
    ctx.fillText('INVITECRAFT PREVIEW', 0, 240);
    ctx.restore();
  }

  const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const quality = format === 'jpg' ? 0.94 : undefined;

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to export invitation image'));
      },
      mime,
      quality,
    );
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
