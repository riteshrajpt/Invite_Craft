import React from 'react';
import type {
  ExportDimension,
  InvitationFieldValues,
  StyleOverrides,
  Template,
} from '@/types';
import { formatDateReadable, cn } from '@/utils';
import { resolvePalette } from './paletteUtils';

function getFontCss(family?: StyleOverrides['fontFamily'], defaultFamily?: StyleOverrides['fontFamily']) {
  const chosen = family ?? defaultFamily ?? 'display';
  switch (chosen) {
    case 'script':
      return '"Great Vibes", "Playfair Display", "Noto Serif Devanagari", cursive';
    case 'serif':
      return '"Cormorant Garamond", "Noto Serif Devanagari", Georgia, serif';
    case 'devanagari':
      return '"Noto Serif Devanagari", "Playfair Display", Georgia, serif';
    case 'sans':
      return '"Inter", "Noto Sans Devanagari", system-ui, sans-serif';
    case 'display':
    default:
      return '"Playfair Display", "Noto Serif Devanagari", Georgia, serif';
  }
}

interface Props {
  template: Template;
  values: InvitationFieldValues;
  overrides?: StyleOverrides;
  dimension?: ExportDimension;
  watermark?: boolean;
  className?: string;
}

export const InvitationArtwork: React.FC<Props> = ({
  template,
  values,
  overrides,
  dimension,
  watermark = false,
  className,
}) => {
  const dim = dimension ?? template.definition.defaultDimension;
  const aspectClass = dim === '1080x1350' ? 'aspect-[4/5]' : 'aspect-[9/16]';
  const palette = resolvePalette(template, overrides);
  const headingFont = getFontCss(overrides?.fontFamily, template.definition.defaultFontFamily);
  const scale = overrides?.textScale ?? 1;
  const kind = template.definition.artworkKind;
  const photoUrl = overrides?.photoDataUrl;
  const photoZoom = overrides?.photoZoom ?? 1;
  const photoX = overrides?.photoOffsetX ?? 0;
  const photoY = overrides?.photoOffsetY ?? 0;

  const formattedDate = formatDateReadable(values.date, overrides?.languageMode ?? 'en');

  const renderPhotoFrame = (shape: 'arch' | 'circle' | 'rounded' | 'rect', sizeClass: string, borderColor: string) => {
    const shapeCls =
      shape === 'arch'
        ? 'rounded-t-full rounded-b-lg'
        : shape === 'circle'
        ? 'rounded-full'
        : shape === 'rounded'
        ? 'rounded-2xl'
        : 'rounded-sm';

    return (
      <div
        className={cn('relative mx-auto overflow-hidden border-[2px] shadow-sm', shapeCls, sizeClass)}
        style={{ borderColor, backgroundColor: `${borderColor}20` }}
      >
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={values.primaryNames}
            className="h-full w-full object-cover transition-transform duration-150"
            style={{
              transform: `scale(${photoZoom}) translate(${photoX}%, ${photoY}%)`,
            }}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center">
            <svg viewBox="0 0 24 24" className="h-[28%] w-[28%] opacity-50" fill="none" stroke={borderColor} strokeWidth="1.4">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="8.5" cy="9.5" r="1.5" />
              <path d="M21 15l-5-5L5 20" />
            </svg>
            <span className="mt-1 text-[0.42rem] uppercase tracking-[0.2em] opacity-60" style={{ color: palette.text }}>
              Add Photo
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={cn(
        'relative w-full overflow-hidden select-none shadow-stationery',
        aspectClass,
        className,
      )}
      style={{
        backgroundColor: palette.background,
        color: palette.text,
        containerType: 'inline-size',
      }}
    >
      {/* Subtle paper grain overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage: `radial-gradient(${palette.accent}22 0.75px, transparent 0)`,
          backgroundSize: '14px 14px',
        }}
      />

      {/* -------------------- 1. ROYAL EMERALD HAVELI -------------------- */}
      {kind === 'royal-emerald-haveli' && (
        <div className="relative flex h-full w-full flex-col items-center justify-between p-[7%] text-center">
          <svg viewBox="0 0 400 711" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <rect x="16" y="16" width="368" height="679" rx="14" fill="none" stroke={palette.accent} strokeWidth="2" opacity="0.85" />
            <path d="M36 665 L36 165 Q36 60 200 42 Q364 60 364 165 L364 665 Z" fill="none" stroke={palette.accent} strokeWidth="1.2" opacity="0.65" />
            <circle cx="200" cy="42" r="6" fill={palette.accent} />
            <path d="M180 66 Q200 50 220 66" fill="none" stroke={palette.accent} strokeWidth="1.2" />
            <g fill={palette.accent} opacity="0.45">
              <circle cx="28" cy="28" r="3" /><circle cx="372" cy="28" r="3" />
              <circle cx="28" cy="683" r="3" /><circle cx="372" cy="683" r="3" />
            </g>
            {/* Corner mandalas */}
            <g stroke={palette.accent} fill="none" opacity="0.28" strokeWidth="1">
              <circle cx="36" cy="665" r="46" /><circle cx="36" cy="665" r="30" />
              <circle cx="364" cy="665" r="46" /><circle cx="364" cy="665" r="30" />
            </g>
          </svg>

          <div className="relative z-10 pt-[12%]">
            <p className="text-[3cqw] font-medium tracking-[0.22em]" style={{ color: palette.accent }}>
              {values.blessingLine}
            </p>
            {values.milestone && (
              <p className="mt-[2.5cqw] text-[2.4cqw] tracking-[0.34em] opacity-80">{values.milestone}</p>
            )}
          </div>

          <div className="relative z-10 flex w-full flex-col items-center gap-[3cqw]">
            {photoUrl && renderPhotoFrame('arch', 'w-[30cqw] aspect-[4/5]', palette.accent)}
            <p className="text-[2.7cqw] uppercase tracking-[0.18em] opacity-85">{values.eventTitle}</p>
            <h3
              className="leading-[1.1] font-semibold px-[3%]"
              style={{
                fontFamily: headingFont,
                fontSize: `${10.5 * scale}cqw`,
                color: palette.accent,
              }}
            >
              {values.primaryNames}
            </h3>
            {values.secondaryNames && (
              <p className="max-w-[82%] text-[2.6cqw] leading-snug opacity-80">{values.secondaryNames}</p>
            )}
            <div className="my-[1cqw] flex items-center gap-[2.5cqw]">
              <span className="h-[1px] w-[10cqw]" style={{ backgroundColor: palette.accent }} />
              <span className="h-[1.8cqw] w-[1.8cqw] rotate-45" style={{ backgroundColor: palette.accent }} />
              <span className="h-[1px] w-[10cqw]" style={{ backgroundColor: palette.accent }} />
            </div>
            <p className="max-w-[82%] text-[2.7cqw] leading-relaxed opacity-85">{values.message}</p>
          </div>

          <div className="relative z-10 w-full space-y-[1.8cqw] pb-[8%]">
            <p className="text-[3.4cqw] font-semibold" style={{ color: palette.accent, fontFamily: headingFont }}>
              {formattedDate}
            </p>
            <p className="text-[2.9cqw] font-medium">{values.time}</p>
            {values.secondaryEventLabel && (
              <p className="text-[2.4cqw] opacity-80">
                {values.secondaryEventLabel} · {values.secondaryEventTime}
              </p>
            )}
            <p className="pt-[1.5cqw] text-[3cqw] font-semibold">{values.venue}</p>
            <p className="mx-auto max-w-[78%] text-[2.4cqw] opacity-75">{values.address}</p>
            {values.hostDetails && (
              <p className="pt-[2cqw] text-[2.3cqw] tracking-wide opacity-80" style={{ color: palette.accent }}>
                {values.hostDetails}
              </p>
            )}
          </div>
        </div>
      )}

      {/* -------------------- 2. IVORY BOTANICAL VOWS -------------------- */}
      {kind === 'ivory-botanical-vows' && (
        <div className="relative flex h-full w-full flex-col items-center justify-between p-[8%] text-center">
          <svg viewBox="0 0 400 711" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
            {/* Botanical olive leaves top-left */}
            <g fill={palette.accent} opacity="0.32" transform="translate(-8, -8)">
              <path d="M18 10 Q48 56 96 104" stroke={palette.primary} fill="none" strokeWidth="1.5" />
              <ellipse cx="44" cy="48" rx="14" ry="6" transform="rotate(28 44 48)" />
              <ellipse cx="64" cy="68" rx="14" ry="5.5" transform="rotate(64 64 68)" />
              <ellipse cx="32" cy="70" rx="13" ry="5" transform="rotate(-12 32 70)" />
              <ellipse cx="82" cy="90" rx="12" ry="5" transform="rotate(20 82 90)" />
            </g>
            {/* Botanical spray bottom-right */}
            <g fill={palette.accent} opacity="0.32" transform="translate(408, 718) rotate(180)">
              <path d="M18 10 Q48 56 96 104" stroke={palette.primary} fill="none" strokeWidth="1.5" />
              <ellipse cx="44" cy="48" rx="14" ry="6" transform="rotate(28 44 48)" />
              <ellipse cx="64" cy="68" rx="14" ry="5.5" transform="rotate(64 64 68)" />
              <ellipse cx="32" cy="70" rx="13" ry="5" transform="rotate(-12 32 70)" />
              <ellipse cx="82" cy="90" rx="12" ry="5" transform="rotate(20 82 90)" />
            </g>
            <rect x="20" y="20" width="360" height="671" fill="none" stroke={palette.accent} strokeWidth="0.9" opacity="0.45" />
          </svg>

          <div className="relative z-10 pt-[6%]">
            <p className="text-[2.4cqw] tracking-[0.38em] font-medium" style={{ color: palette.accent }}>
              {values.blessingLine}
            </p>
          </div>

          <div className="relative z-10 flex w-full flex-col items-center gap-[3cqw]">
            {renderPhotoFrame('arch', 'w-[44cqw] aspect-[4/5]', palette.accent)}
            <p className="pt-[1cqw] text-[2.6cqw] uppercase tracking-[0.26em] opacity-75">{values.eventTitle}</p>
            <h3
              className="leading-[1.05] italic font-medium"
              style={{
                fontFamily: headingFont,
                fontSize: `${11 * scale}cqw`,
                color: palette.primary,
              }}
            >
              {values.primaryNames}
            </h3>
            <p className="max-w-[78%] text-[2.7cqw] leading-relaxed opacity-80">{values.message}</p>
          </div>

          <div className="relative z-10 w-full space-y-[1.4cqw] pb-[5%]">
            <div className="mx-auto mb-[2cqw] h-[1px] w-[20cqw]" style={{ backgroundColor: palette.accent }} />
            <p className="text-[3.3cqw] font-semibold tracking-wide" style={{ color: palette.primary, fontFamily: headingFont }}>
              {formattedDate}
            </p>
            <p className="text-[2.6cqw] opacity-80">{values.time}</p>
            <p className="pt-[1cqw] text-[2.9cqw] font-semibold">{values.venue}</p>
            <p className="mx-auto max-w-[76%] text-[2.3cqw] opacity-70">{values.address}</p>
            {values.rsvpDetails && <p className="pt-[1.5cqw] text-[2.2cqw] italic opacity-75">{values.rsvpDetails}</p>}
          </div>
        </div>
      )}

      {/* -------------------- 3. JAIPUR PALACE COURTYARD -------------------- */}
      {kind === 'jaipur-palace-courtyard' && (
        <div className="relative flex h-full w-full flex-col items-center justify-between p-[8%] text-center">
          <svg viewBox="0 0 400 711" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <rect x="14" y="14" width="372" height="683" fill="none" stroke={palette.primary} strokeWidth="2" opacity="0.28" />
            {/* Jharokha scalloped dome top */}
            <path
              d="M40 660 L40 190 C40 130 95 110 130 90 C155 75 180 48 200 32 C220 48 245 75 270 90 C305 110 360 130 360 190 L360 660 Z"
              fill={palette.surface}
              fillOpacity="0.55"
              stroke={palette.primary}
              strokeWidth="1.6"
              opacity="0.7"
            />
            <circle cx="200" cy="30" r="5" fill={palette.accent} />
            <line x1="80" y1="640" x2="320" y2="640" stroke={palette.accent} strokeWidth="1.5" />
          </svg>

          <div className="relative z-10 pt-[16%]">
            <p className="text-[2.8cqw] font-medium tracking-wider" style={{ color: palette.primary }}>
              {values.blessingLine}
            </p>
            <p className="mt-[2cqw] text-[2.2cqw] uppercase tracking-[0.3em]" style={{ color: palette.accent }}>
              {values.milestone}
            </p>
          </div>

          <div className="relative z-10 flex w-full flex-col items-center gap-[2.8cqw]">
            {photoUrl && renderPhotoFrame('circle', 'w-[28cqw] aspect-square', palette.accent)}
            <p className="text-[2.5cqw] opacity-80">{values.eventTitle}</p>
            <h3
              className="leading-[1.08] font-bold"
              style={{ fontFamily: headingFont, fontSize: `${10.5 * scale}cqw`, color: palette.primary }}
            >
              {values.primaryNames}
            </h3>
            <p className="text-[2.5cqw] italic opacity-75">{values.secondaryNames}</p>
            <p className="max-w-[78%] text-[2.5cqw] leading-relaxed opacity-85">{values.message}</p>

            {/* Dual event boxes */}
            <div className="mt-[2cqw] grid w-[84%] grid-cols-2 gap-[2.2cqw]">
              <div className="rounded-lg border p-[2.5cqw]" style={{ borderColor: `${palette.accent}90`, backgroundColor: palette.surface }}>
                <p className="text-[2.1cqw] font-semibold uppercase tracking-wider" style={{ color: palette.accent }}>Event I</p>
                <p className="mt-[0.8cqw] text-[2.5cqw] font-medium" style={{ color: palette.primary }}>{values.time}</p>
              </div>
              <div className="rounded-lg border p-[2.5cqw]" style={{ borderColor: `${palette.accent}90`, backgroundColor: palette.surface }}>
                <p className="text-[2.1cqw] font-semibold uppercase tracking-wider" style={{ color: palette.accent }}>
                  {values.secondaryEventLabel || 'Ceremony'}
                </p>
                <p className="mt-[0.8cqw] text-[2.5cqw] font-medium" style={{ color: palette.primary }}>
                  {values.secondaryEventTime || 'Evening'}
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 w-full space-y-[1.2cqw] pb-[10%]">
            <p className="text-[3.3cqw] font-semibold" style={{ color: palette.primary, fontFamily: headingFont }}>
              {formattedDate}
            </p>
            <p className="text-[2.9cqw] font-semibold">{values.venue}</p>
            <p className="text-[2.3cqw] opacity-75">{values.address}</p>
            {values.hostDetails && <p className="pt-[1cqw] text-[2.2cqw] opacity-80">{values.hostDetails}</p>}
          </div>
        </div>
      )}

      {/* -------------------- 4. CHAMPAGNE SOIRÉE -------------------- */}
      {kind === 'champagne-soiree' && (
        <div className="relative flex h-full w-full flex-col justify-between p-[8%] text-left">
          <svg viewBox="0 0 400 711" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <rect x="20" y="20" width="360" height="671" fill="none" stroke={palette.accent} strokeWidth="1" opacity="0.55" />
            <line x1="20" y1="90" x2="380" y2="90" stroke={palette.accent} strokeWidth="0.8" opacity="0.4" />
            <line x1="20" y1="620" x2="380" y2="620" stroke={palette.accent} strokeWidth="0.8" opacity="0.4" />
          </svg>

          <div className="relative z-10 flex items-center justify-between pt-[1%]">
            <span className="text-[2.2cqw] tracking-[0.28em]" style={{ color: palette.accent }}>{values.blessingLine}</span>
            <span className="rounded-full border px-[2.4cqw] py-[0.8cqw] text-[2cqw] tracking-[0.2em]" style={{ borderColor: palette.accent, color: palette.accent }}>
              {values.milestone}
            </span>
          </div>

          <div className="relative z-10 flex flex-col gap-[3.5cqw] my-auto">
            {renderPhotoFrame('rect', 'w-full aspect-[5/4]', palette.accent)}
            <div className="space-y-[1.8cqw]">
              <p className="text-[2.6cqw] uppercase tracking-[0.24em]" style={{ color: palette.accent }}>{values.eventTitle}</p>
              <h3
                className="font-bold leading-[1.02]"
                style={{ fontFamily: headingFont, fontSize: `${12 * scale}cqw`, color: palette.primary }}
              >
                {values.primaryNames}
              </h3>
              <p className="text-[2.7cqw] opacity-80 leading-relaxed">{values.message}</p>
            </div>
          </div>

          <div className="relative z-10 flex items-end justify-between gap-[3cqw] pb-[2%]">
            <div className="space-y-[1cqw]">
              <p className="text-[3cqw] font-semibold" style={{ color: palette.accent }}>{formattedDate}</p>
              <p className="text-[2.6cqw]">{values.time}</p>
              <p className="text-[2.5cqw] opacity-80">{values.venue}</p>
            </div>
            <div className="text-right space-y-[0.8cqw]">
              <p className="text-[2cqw] uppercase tracking-widest opacity-60">Dress Code</p>
              <p className="text-[2.3cqw] font-medium" style={{ color: palette.accent }}>{values.dressCode || 'Evening Luxe'}</p>
            </div>
          </div>
        </div>
      )}

      {/* -------------------- 5. BLUSH GARDEN BRUNCH -------------------- */}
      {kind === 'blush-garden-brunch' && (
        <div className="relative flex h-full w-full flex-col items-center justify-between p-[8%] text-center">
          <svg viewBox="0 0 400 500" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <rect x="18" y="18" width="364" height="464" rx="182" fill="none" stroke={palette.accent} strokeWidth="1.6" opacity="0.6" />
            <rect x="28" y="28" width="344" height="444" rx="172" fill={palette.surface} fillOpacity="0.6" stroke={palette.accent} strokeWidth="0.9" opacity="0.5" />
            <circle cx="72" cy="88" r="14" fill={palette.accent} opacity="0.22" />
            <circle cx="328" cy="412" r="18" fill={palette.accent} opacity="0.22" />
          </svg>

          <div className="relative z-10 pt-[8%]">
            <p className="text-[2.2cqw] uppercase tracking-[0.34em]" style={{ color: palette.accent }}>{values.milestone}</p>
            <p className="mt-[1.4cqw] text-[2.4cqw] opacity-75">{values.eventTitle}</p>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-[2.8cqw]">
            {renderPhotoFrame('circle', 'w-[30cqw] aspect-square', palette.accent)}
            <h3
              className="leading-[1.08]"
              style={{ fontFamily: headingFont, fontSize: `${12.5 * scale}cqw`, color: palette.primary }}
            >
              {values.primaryNames}
            </h3>
            <p className="max-w-[78%] text-[2.6cqw] leading-relaxed opacity-80">{values.message}</p>
          </div>

          <div className="relative z-10 space-y-[1.2cqw] pb-[8%]">
            <p className="text-[3.1cqw] font-semibold" style={{ color: palette.primary }}>{formattedDate}</p>
            <p className="text-[2.6cqw]" style={{ color: palette.accent }}>{values.time}</p>
            <p className="text-[2.7cqw] font-medium">{values.venue}</p>
            <p className="text-[2.2cqw] opacity-70">{values.address}</p>
          </div>
        </div>
      )}

      {/* -------------------- 6. STARLIGHT SAFARI PARADE -------------------- */}
      {kind === 'starlight-safari-parade' && (
        <div className="relative flex h-full w-full flex-col items-center justify-between p-[7%] text-center">
          <svg viewBox="0 0 400 500" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
            {/* Soft clouds */}
            <g fill={palette.surface} opacity="0.9">
              <circle cx="60" cy="60" r="28" /><circle cx="92" cy="64" r="22" /><circle cx="34" cy="70" r="18" />
              <circle cx="340" cy="80" r="26" /><circle cx="310" cy="86" r="20" /><circle cx="368" cy="88" r="18" />
            </g>
            {/* Playful balloons */}
            <ellipse cx="64" cy="145" rx="22" ry="27" fill={palette.accent} opacity="0.7" />
            <line x1="64" y1="172" x2="64" y2="215" stroke={palette.primary} strokeWidth="1" opacity="0.4" />
            <ellipse cx="338" cy="160" rx="19" ry="24" fill={palette.primary} opacity="0.35" />
            <line x1="338" y1="184" x2="338" y2="224" stroke={palette.primary} strokeWidth="1" opacity="0.4" />
            {/* Stars */}
            <g fill={palette.accent} opacity="0.8">
              <circle cx="140" cy="48" r="4" /><circle cx="258" cy="42" r="5" />
              <circle cx="48" cy="340" r="4" /><circle cx="352" cy="330" r="5" />
              <circle cx="95" cy="455" r="4" /><circle cx="315" cy="445" r="3.5" />
            </g>
            {/* Dashed border */}
            <rect x="16" y="16" width="368" height="468" rx="28" fill="none" stroke={palette.accent} strokeWidth="2.2" strokeDasharray="8 8" opacity="0.6" />
          </svg>

          <div className="relative z-10 pt-[4%]">
            <span
              className="inline-block rounded-full px-[4cqw] py-[1.2cqw] text-[2.5cqw] font-bold uppercase tracking-[0.18em] text-white"
              style={{ backgroundColor: palette.accent }}
            >
              {values.milestone || 'PARTY TIME'}
            </span>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-[2.4cqw]">
            {renderPhotoFrame('rounded', 'w-[34cqw] aspect-square', palette.accent)}
            <p className="text-[2.6cqw] font-semibold uppercase tracking-wider" style={{ color: palette.primary }}>
              {values.eventTitle}
            </p>
            <h3
              className="font-bold leading-none"
              style={{ fontFamily: headingFont, fontSize: `${14 * scale}cqw`, color: palette.primary }}
            >
              {values.primaryNames}
            </h3>
            <p className="max-w-[82%] text-[2.6cqw] leading-snug opacity-85">{values.message}</p>
          </div>

          <div
            className="relative z-10 w-[88%] rounded-2xl border p-[3.2cqw] shadow-sm"
            style={{ backgroundColor: palette.surface, borderColor: `${palette.accent}60` }}
          >
            <p className="text-[3cqw] font-bold" style={{ color: palette.primary }}>{formattedDate}</p>
            <p className="text-[2.6cqw] font-semibold" style={{ color: palette.accent }}>{values.time}</p>
            <p className="mt-[0.8cqw] text-[2.5cqw]">{values.venue} · {values.address}</p>
            {values.rsvpDetails && <p className="mt-[1cqw] text-[2.2cqw] opacity-75">{values.rsvpDetails}</p>}
          </div>
        </div>
      )}

      {/* -------------------- 7. WRITTEN IN GOLD (ENGAGEMENT) -------------------- */}
      {kind === 'written-in-gold' && (
        <div className="relative flex h-full w-full flex-col items-center justify-between p-[8%] text-center">
          <svg viewBox="0 0 400 711" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <rect x="22" y="22" width="356" height="667" rx="16" fill="none" stroke={palette.accent} strokeWidth="1.5" opacity="0.7" />
            {/* Interlocking fine gold rings */}
            <g transform="translate(200, 108)" fill="none" stroke={palette.accent} strokeWidth="2.4">
              <circle cx="-18" cy="0" r="24" />
              <circle cx="18" cy="0" r="24" />
              <path d="M18 -24 L24 -32 L18 -38 L12 -32 Z" fill={palette.accent} stroke="none" />
            </g>
          </svg>

          <div className="relative z-10 pt-[22%]">
            <p className="text-[2.3cqw] uppercase tracking-[0.34em]" style={{ color: palette.accent }}>
              {values.blessingLine}
            </p>
            <p className="mt-[2cqw] text-[2.6cqw] font-medium opacity-80">{values.milestone}</p>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-[3.2cqw]">
            {renderPhotoFrame('circle', 'w-[40cqw] aspect-square', palette.accent)}
            <p className="text-[2.4cqw] uppercase tracking-[0.22em] opacity-75">{values.eventTitle}</p>
            <h3
              className="leading-[1.08] font-semibold"
              style={{ fontFamily: headingFont, fontSize: `${11 * scale}cqw`, color: palette.primary }}
            >
              {values.primaryNames}
            </h3>
            <p className="max-w-[78%] text-[2.6cqw] leading-relaxed opacity-85">{values.message}</p>
          </div>

          <div className="relative z-10 w-full space-y-[1.4cqw] pb-[7%]">
            <p className="text-[3.3cqw] font-semibold" style={{ color: palette.accent, fontFamily: headingFont }}>{formattedDate}</p>
            <p className="text-[2.8cqw] font-medium">{values.time}</p>
            <p className="text-[2.9cqw] font-semibold pt-[0.6cqw]">{values.venue}</p>
            <p className="text-[2.3cqw] opacity-75">{values.address}</p>
            {values.hostDetails && <p className="pt-[1.4cqw] text-[2.2cqw] opacity-75">{values.hostDetails}</p>}
          </div>
        </div>
      )}

      {/* -------------------- 8. SILVER & SAGE MILESTONES -------------------- */}
      {kind === 'silver-sage-milestones' && (
        <div className="relative flex h-full w-full flex-col items-center justify-between p-[9%] text-center">
          <svg viewBox="0 0 400 500" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <rect x="20" y="20" width="360" height="460" fill={palette.surface} stroke={palette.accent} strokeWidth="1.2" opacity="0.9" />
            <rect x="28" y="28" width="344" height="444" fill="none" stroke={palette.primary} strokeWidth="0.6" opacity="0.3" />
          </svg>

          <div className="relative z-10 pt-[4%]">
            <p className="text-[2.1cqw] uppercase tracking-[0.38em]" style={{ color: palette.accent }}>{values.blessingLine}</p>
            <div className="mx-auto mt-[2cqw] h-[1px] w-[18cqw]" style={{ backgroundColor: palette.accent }} />
          </div>

          <div className="relative z-10 flex flex-col items-center gap-[2.4cqw]">
            {renderPhotoFrame('arch', 'w-[30cqw] aspect-[4/5]', palette.accent)}
            <p className="text-[2.2cqw] uppercase tracking-[0.26em] opacity-70">{values.milestone}</p>
            <h3
              className="leading-[1.08] font-medium"
              style={{ fontFamily: headingFont, fontSize: `${10.5 * scale}cqw`, color: palette.primary }}
            >
              {values.primaryNames}
            </h3>
            <p className="text-[2.6cqw] italic opacity-75">{values.secondaryNames}</p>
            <p className="max-w-[78%] text-[2.4cqw] leading-relaxed opacity-80">{values.message}</p>
          </div>

          <div className="relative z-10 space-y-[1cqw] pb-[4%]">
            <p className="text-[2.9cqw] font-semibold" style={{ color: palette.primary }}>{formattedDate}</p>
            <p className="text-[2.5cqw]" style={{ color: palette.accent }}>{values.time}</p>
            <p className="text-[2.5cqw]">{values.venue}, {values.address}</p>
          </div>
        </div>
      )}

      {/* -------------------- 9. SHUBH GRIHA PRAVESH -------------------- */}
      {kind === 'shubh-griha-pravesh' && (
        <div className="relative flex h-full w-full flex-col items-center justify-between p-[8%] text-center">
          <svg viewBox="0 0 400 711" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <rect x="18" y="18" width="364" height="675" rx="12" fill="none" stroke={palette.accent} strokeWidth="2" opacity="0.7" />
            {/* Mango leaf & marigold toran at top */}
            <path d="M24 72 Q100 106 200 72 Q300 106 376 72" fill="none" stroke={palette.accent} strokeWidth="2" />
            {[46, 86, 126, 166, 200, 234, 274, 314, 354].map((cx) => (
              <path
                key={cx}
                d={`M${cx - 8} 82 Q${cx} 118 ${cx + 8} 82 Z`}
                fill={palette.primary}
                opacity="0.75"
              />
            ))}
            {[66, 146, 254, 334].map((cx) => (
              <circle key={cx} cx={cx} cy="86" r="8" fill={palette.accent} />
            ))}
          </svg>

          <div className="relative z-10 pt-[18%]">
            <p className="text-[3cqw] font-semibold" style={{ color: palette.primary }}>{values.blessingLine}</p>
            {/* Kalash emblem */}
            <svg viewBox="0 0 100 100" className="mx-auto mt-[4cqw] h-[18cqw] w-[18cqw]">
              <path d="M50 18 Q36 30 34 40 L66 40 Q64 30 50 18 Z" fill={palette.accent} />
              <path d="M36 42 Q26 24 18 32 Q28 44 40 46 Z" fill={palette.primary} />
              <path d="M64 42 Q74 24 82 32 Q72 44 60 46 Z" fill={palette.primary} />
              <ellipse cx="50" cy="66" rx="22" ry="20" fill={palette.accent} />
              <rect x="34" y="42" width="32" height="7" rx="3" fill={palette.primary} />
              <path d="M38 66 Q50 74 62 66" stroke={palette.background} strokeWidth="2.5" fill="none" />
            </svg>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-[3cqw]">
            <p className="text-[2.4cqw] uppercase tracking-[0.28em]" style={{ color: palette.accent }}>{values.milestone}</p>
            <p className="text-[3.2cqw] font-semibold" style={{ color: palette.primary }}>{values.eventTitle}</p>
            <h3
              className="leading-[1.12] font-bold"
              style={{ fontFamily: headingFont, fontSize: `${9.8 * scale}cqw`, color: palette.primary }}
            >
              {values.primaryNames}
            </h3>
            <p className="max-w-[82%] text-[2.7cqw] leading-relaxed opacity-85">{values.message}</p>
          </div>

          <div className="relative z-10 w-[86%] space-y-[1.4cqw] rounded-2xl border p-[3.6cqw] mb-[6%]" style={{ backgroundColor: palette.surface, borderColor: `${palette.accent}80` }}>
            <p className="text-[3.2cqw] font-bold" style={{ color: palette.primary }}>{formattedDate}</p>
            <p className="text-[2.7cqw] font-medium" style={{ color: palette.accent }}>{values.time}</p>
            {values.secondaryEventLabel && (
              <p className="text-[2.4cqw] opacity-80">{values.secondaryEventLabel} · {values.secondaryEventTime}</p>
            )}
            <div className="mx-auto my-[1cqw] h-[1px] w-[18cqw]" style={{ backgroundColor: `${palette.accent}70` }} />
            <p className="text-[2.8cqw] font-semibold">{values.venue}</p>
            <p className="text-[2.3cqw] opacity-75">{values.address}</p>
            {values.hostDetails && <p className="pt-[1cqw] text-[2.2cqw] opacity-80" style={{ color: palette.primary }}>{values.hostDetails}</p>}
          </div>
        </div>
      )}

      {/* -------------------- 10. MEADOW CLOUD WELCOME -------------------- */}
      {kind === 'meadow-cloud-welcome' && (
        <div className="relative flex h-full w-full flex-col items-center justify-between p-[8%] text-center">
          <svg viewBox="0 0 400 500" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
            {/* Crescent moon & stars */}
            <path d="M206 36 A26 26 0 1 0 228 76 A21 21 0 1 1 206 36 Z" fill={palette.accent} opacity="0.8" />
            <g fill={palette.accent} opacity="0.7">
              <circle cx="152" cy="52" r="3" /><circle cx="248" cy="48" r="2.5" /><circle cx="262" cy="72" r="3.5" />
            </g>
            {/* Soft botanical clouds bottom */}
            <g fill={palette.surface} opacity="0.9">
              <circle cx="48" cy="462" r="46" /><circle cx="110" cy="472" r="38" />
              <circle cx="352" cy="462" r="46" /><circle cx="290" cy="472" r="38" />
            </g>
            <rect x="20" y="20" width="360" height="460" rx="24" fill="none" stroke={palette.accent} strokeWidth="1.2" opacity="0.55" />
          </svg>

          <div className="relative z-10 pt-[16%]">
            <p className="text-[2.1cqw] uppercase tracking-[0.3em]" style={{ color: palette.accent }}>{values.blessingLine}</p>
            <p className="mt-[1.4cqw] text-[2.4cqw] font-medium opacity-80">{values.milestone}</p>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-[2.4cqw]">
            {photoUrl && renderPhotoFrame('circle', 'w-[28cqw] aspect-square', palette.accent)}
            <p className="text-[2.4cqw] opacity-75">{values.eventTitle}</p>
            <h3
              className="leading-[1.08] font-semibold"
              style={{ fontFamily: headingFont, fontSize: `${11 * scale}cqw`, color: palette.primary }}
            >
              {values.primaryNames}
            </h3>
            <p className="max-w-[78%] text-[2.5cqw] leading-relaxed opacity-85">{values.message}</p>
          </div>

          <div className="relative z-10 space-y-[1.2cqw] pb-[8%]">
            <p className="text-[3cqw] font-semibold" style={{ color: palette.primary }}>{formattedDate}</p>
            <p className="text-[2.5cqw]" style={{ color: palette.accent }}>{values.time}</p>
            <p className="text-[2.6cqw] font-medium">{values.venue}</p>
            <p className="text-[2.2cqw] opacity-70">{values.address}</p>
          </div>
        </div>
      )}

      {/* -------------------- 11. SUMMIT EDITORIAL KEYNOTE -------------------- */}
      {kind === 'summit-editorial-keynote' && (
        <div className="relative flex h-full w-full flex-col justify-between text-left">
          <div className="p-[8%] pb-[6%]" style={{ backgroundColor: palette.surface, color: '#FAF7F2' }}>
            <div className="flex items-center justify-between">
              <span className="text-[2.1cqw] font-semibold uppercase tracking-[0.3em]" style={{ color: palette.accent }}>
                {values.blessingLine}
              </span>
              <span className="border px-[2.4cqw] py-[0.8cqw] text-[1.9cqw] tracking-[0.2em]" style={{ borderColor: palette.accent, color: palette.accent }}>
                {values.milestone}
              </span>
            </div>
            <h3
              className="mt-[4cqw] font-bold leading-[1.05]"
              style={{ fontFamily: headingFont, fontSize: `${9.2 * scale}cqw`, color: '#FAF7F2' }}
            >
              {values.primaryNames}
            </h3>
            <p className="mt-[2cqw] text-[2.6cqw] opacity-80">{values.eventTitle}</p>
          </div>

          <div className="h-[1.2cqw] w-full" style={{ backgroundColor: palette.accent }} />

          <div className="flex flex-1 flex-col justify-between p-[8%]">
            <div className="space-y-[3cqw]">
              {photoUrl && renderPhotoFrame('rect', 'w-full aspect-[16/8]', palette.accent)}
              <p className="text-[2.7cqw] leading-relaxed" style={{ color: palette.text }}>{values.message}</p>
              <div className="border-l-2 pl-[3cqw]" style={{ borderColor: palette.accent }}>
                <p className="text-[2.2cqw] font-semibold uppercase tracking-widest" style={{ color: palette.accent }}>Featuring</p>
                <p className="text-[2.7cqw] font-medium" style={{ color: palette.primary }}>{values.secondaryNames}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-[3cqw] border-t pt-[4cqw]" style={{ borderColor: `${palette.primary}20` }}>
              <div>
                <p className="text-[2cqw] uppercase tracking-widest opacity-60">Date & Time</p>
                <p className="mt-[0.8cqw] text-[2.6cqw] font-semibold" style={{ color: palette.primary }}>{formattedDate}</p>
                <p className="text-[2.2cqw] opacity-75">{values.time}</p>
              </div>
              <div>
                <p className="text-[2cqw] uppercase tracking-widest opacity-60">Venue</p>
                <p className="mt-[0.8cqw] text-[2.6cqw] font-semibold" style={{ color: palette.primary }}>{values.venue}</p>
                <p className="text-[2.2cqw] opacity-75">{values.address}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------- 12. SACRED LOTUS SATYANARAYAN -------------------- */}
      {kind === 'sacred-lotus-satyanarayan' && (
        <div className="relative flex h-full w-full flex-col items-center justify-between p-[8%] text-center">
          <svg viewBox="0 0 400 711" className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none">
            <rect x="16" y="16" width="368" height="679" rx="14" fill="none" stroke={palette.primary} strokeWidth="1.8" opacity="0.5" />
            <rect x="24" y="24" width="352" height="663" rx="10" fill="none" stroke={palette.accent} strokeWidth="1" opacity="0.7" />
            {/* Lotus silhouette top */}
            <g transform="translate(200, 108)" fill={palette.accent} opacity="0.82">
              <path d="M0 -34 Q14 -12 0 12 Q-14 -12 0 -34 Z" />
              <path d="M0 12 Q-26 -4 -28 -24 Q-10 -12 0 12 Z" opacity="0.85" />
              <path d="M0 12 Q26 -4 28 -24 Q10 -12 0 12 Z" opacity="0.85" />
              <path d="M0 12 Q-38 8 -46 -10 Q-22 -2 0 12 Z" opacity="0.65" />
              <path d="M0 12 Q38 8 46 -10 Q22 -2 0 12 Z" opacity="0.65" />
            </g>
            {/* Glowing diya bottom */}
            <g transform="translate(200, 628)">
              <path d="M-26 0 Q0 22 26 0 Z" fill={palette.primary} opacity="0.8" />
              <path d="M0 -24 Q8 -10 0 0 Q-8 -10 0 -24 Z" fill={palette.accent} />
            </g>
          </svg>

          <div className="relative z-10 pt-[22%]">
            <p className="text-[2.9cqw] font-semibold" style={{ color: palette.primary }}>{values.blessingLine}</p>
            <p className="mt-[2.4cqw] text-[2.3cqw] uppercase tracking-[0.28em]" style={{ color: palette.accent }}>{values.milestone}</p>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-[3cqw]">
            <h3
              className="leading-[1.12] font-bold"
              style={{ fontFamily: headingFont, fontSize: `${9.8 * scale}cqw`, color: palette.primary }}
            >
              {values.eventTitle}
            </h3>
            <div className="h-[1px] w-[22cqw]" style={{ backgroundColor: palette.accent }} />
            <p className="text-[3.8cqw] font-semibold" style={{ color: palette.primary }}>{values.primaryNames}</p>
            <p className="max-w-[82%] text-[2.7cqw] leading-relaxed opacity-85">{values.message}</p>
          </div>

          <div className="relative z-10 space-y-[1.4cqw] pb-[18%]">
            <p className="text-[3.2cqw] font-semibold" style={{ color: palette.primary }}>{formattedDate}</p>
            <p className="text-[2.7cqw] font-medium" style={{ color: palette.accent }}>{values.time}</p>
            {values.secondaryEventLabel && (
              <p className="text-[2.4cqw] opacity-80">{values.secondaryEventLabel} · {values.secondaryEventTime}</p>
            )}
            <p className="pt-[1.2cqw] text-[2.8cqw] font-semibold">{values.venue}</p>
            <p className="text-[2.3cqw] opacity-75">{values.address}</p>
            {values.hostDetails && <p className="pt-[1cqw] text-[2.2cqw] opacity-80">{values.hostDetails}</p>}
          </div>
        </div>
      )}

      {/* -------------------- WATERMARK (for unpaid previews) -------------------- */}
      {watermark && (
        <div
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden"
          aria-hidden="true"
        >
          <div className="flex -rotate-[28deg] flex-col items-center gap-[12cqw] opacity-25">
            {[0, 1, 2].map((row) => (
              <span
                key={row}
                className="whitespace-nowrap rounded border border-white/60 bg-forest/35 px-[4cqw] py-[1cqw] text-[3.4cqw] font-bold tracking-[0.28em] text-white backdrop-blur-[1px]"
              >
                INVITECRAFT PREVIEW
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
