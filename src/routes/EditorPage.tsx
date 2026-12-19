import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarPlus,
  Download,
  Globe,
  Image as ImageIcon,
  Languages,
  Maximize2,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  X,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { useEditorStore } from '@/stores/editorStore';
import { InvitationArtwork } from '@/features/templates/InvitationArtwork';
import { downloadBlob, renderInvitationToBlob } from '@/features/editor/canvasExporter';
import { Button } from '@/components/ui/Button';
import { Badge, Input, Label, Textarea } from '@/components/ui/Primitives';
import { Modal } from '@/components/ui/Modal';
import { toast } from '@/stores/toastStore';
import { useLoadingStore } from '@/stores/loadingStore';
import { readFileAsDataUrl, cn } from '@/utils';
import type { ExportDimension, StyleOverrides } from '@/types';

type EditorTab = 'details' | 'style' | 'photo' | 'schedule';

const FONT_OPTIONS: Array<{ id: NonNullable<StyleOverrides['fontFamily']>; label: string; sample: string }> = [
  { id: 'display', label: 'Playfair Display', sample: 'Classic Serif' },
  { id: 'serif', label: 'Cormorant', sample: 'Editorial' },
  { id: 'script', label: 'Great Vibes', sample: 'Calligraphy' },
  { id: 'devanagari', label: 'Noto Devanagari', sample: 'हिंदी / English' },
  { id: 'sans', label: 'Inter Clean', sample: 'Modern Sans' },
];

export function EditorPage() {
  const { templateSlug, invitationId } = useParams();
  const navigate = useNavigate();

  const templates = useAppStore((s) => s.templates);
  const invitations = useAppStore((s) => s.invitations);
  const currentUser = useAppStore((s) => s.currentUser);
  const saveInvitation = useAppStore((s) => s.saveInvitation);
  const getEntitlementForInvitation = useAppStore((s) => s.getEntitlementForInvitation);
  const recordDownload = useAppStore((s) => s.recordDownload);

  const editor = useEditorStore();
  const [activeTab, setActiveTab] = useState<EditorTab>('details');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);
  const [exporting, setExporting] = useState<'png' | 'jpg' | null>(null);
  const [newSchTitle, setNewSchTitle] = useState('');
  const [newSchTime, setNewSchTime] = useState('');
  const [newSchLoc, setNewSchLoc] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const existingInvitation = useMemo(
    () => (invitationId ? invitations.find((i) => i.id === invitationId) : undefined),
    [invitationId, invitations],
  );

  const template = useMemo(() => {
    const slug = existingInvitation?.templateSlug ?? templateSlug;
    return templates.find((t) => t.slug === slug);
  }, [existingInvitation, templateSlug, templates]);

  // Initialize editor state on mount or route param change
  useEffect(() => {
    if (!template) return;
    if (existingInvitation) {
      editor.loadExisting(existingInvitation);
    } else if (editor.templateSlug !== template.slug || !editor.invitationId) {
      const created = editor.loadFromTemplate(template, currentUser?.id ?? null);
      saveInvitation(created);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template?.slug, existingInvitation?.id]);

  // Debounced autosave
  useEffect(() => {
    if (!template || !editor.dirty || !editor.invitationId) return;
    const timer = window.setTimeout(() => {
      const saved = editor.toInvitation(template, currentUser?.id ?? null, existingInvitation?.status ?? 'draft');
      saveInvitation(saved);
      editor.markSaved();
    }, 600);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor.dirty, editor.fieldValues, editor.styleOverrides, editor.dimension, editor.scheduleItems, editor.galleryImages]);

  if (!template) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory p-6 text-center">
        <h1 className="font-display text-3xl text-forest">Template Not Found</h1>
        <p className="mt-2 text-sm text-charcoal-muted">Return to the gallery to pick an invitation design.</p>
        <Button className="mt-6" onClick={() => navigate('/templates')}>Browse Templates</Button>
      </div>
    );
  }

  const entitlement = editor.invitationId ? getEntitlementForInvitation(editor.invitationId) : undefined;
  const isPaid = Boolean(entitlement?.canRemoveWatermark);
  const canPublish = Boolean(entitlement?.canPublishWebsite);

  const handleManualSave = () => {
    const saved = editor.toInvitation(template, currentUser?.id ?? null, existingInvitation?.status ?? 'draft');
    saveInvitation(saved);
    editor.markSaved();
    toast('Draft saved', currentUser ? 'Synced to your account.' : 'Saved locally. Sign in anytime to keep it in your account.', 'success');
  };

  const handleProceedToCheckout = () => {
    const saved = editor.toInvitation(template, currentUser?.id ?? null, existingInvitation?.status ?? 'draft');
    saveInvitation(saved);
    editor.markSaved();
    navigate(`/checkout/${saved.id}`);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file, 5);
      editor.updateStyle({ photoDataUrl: dataUrl, photoZoom: 1, photoOffsetX: 0, photoOffsetY: 0 });
      toast('Photo added', 'Adjust zoom and framing below.', 'success');
    } catch (err) {
      toast('Upload error', err instanceof Error ? err.message : 'Invalid image file', 'error');
    }
    e.target.value = '';
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file, 4);
      editor.addGalleryImage(dataUrl);
      toast('Added to website gallery', undefined, 'success');
    } catch (err) {
      toast('Upload error', err instanceof Error ? err.message : 'Invalid image file', 'error');
    }
    e.target.value = '';
  };

  const handleExport = async (format: 'png' | 'jpg') => {
    setExporting(format);
    useLoadingStore.getState().startAction(`Rendering high-res ${format.toUpperCase()} (${editor.dimension} px)…`);
    try {
      const blob = await renderInvitationToBlob({
        template,
        values: editor.fieldValues,
        overrides: editor.styleOverrides,
        dimension: editor.dimension,
        format,
        watermark: !isPaid,
      });
      const slugName = (editor.fieldValues.primaryNames || template.slug)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 32);
      const suffix = isPaid ? 'hd' : 'preview-watermarked';
      downloadBlob(blob, `invitecraft-${slugName}-${editor.dimension}-${suffix}.${format}`);
      if (isPaid && editor.invitationId) {
        recordDownload(editor.invitationId, format, editor.dimension);
      }
      toast(
        isPaid ? `Exported HD ${format.toUpperCase()}` : `Downloaded watermarked preview`,
        isPaid
          ? `${editor.dimension} px watermark-free file saved.`
          : 'Unlock Basic (₹99) or Premium (₹299) to remove the watermark.',
        'success',
      );
    } catch (err) {
      toast('Export failed', err instanceof Error ? err.message : 'Could not render image.', 'error');
    } finally {
      setExporting(null);
      useLoadingStore.getState().stopAction();
    }
  };

  const applyLanguageSample = (lang: 'en' | 'hi') => {
    if (lang === 'hi' && template.sampleDataHindi) {
      editor.updateFieldsBulk(template.sampleDataHindi);
      editor.updateStyle({ languageMode: 'hi', fontFamily: 'devanagari' });
      toast('Switched to Hindi text', 'Devanagari fonts applied for crisp export.', 'success');
    } else {
      editor.updateFieldsBulk(template.sampleData);
      editor.updateStyle({ languageMode: 'en', fontFamily: template.definition.defaultFontFamily });
    }
  };

  const renderPanelContent = () => {
    if (activeTab === 'details') {
      return (
        <div className="space-y-4">
          {template.sampleDataHindi && (
            <div className="rounded-xl border border-gold-200 bg-gold-50 p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gold-800">
                <Languages className="h-3.5 w-3.5" /> Language Mode
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => applyLanguageSample('en')}
                  className={cn(
                    'rounded-lg py-1.5 text-xs font-semibold transition-colors',
                    editor.styleOverrides.languageMode !== 'hi'
                      ? 'bg-forest text-ivory'
                      : 'bg-white text-forest border border-ivory-300',
                  )}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => applyLanguageSample('hi')}
                  className={cn(
                    'rounded-lg py-1.5 text-xs font-semibold transition-colors',
                    editor.styleOverrides.languageMode === 'hi'
                      ? 'bg-forest text-ivory'
                      : 'bg-white text-forest border border-ivory-300',
                  )}
                >
                  हिंदी (Hindi)
                </button>
              </div>
            </div>
          )}

          {template.definition.fields.map((field) => {
            const val = editor.fieldValues[field.key] ?? '';
            return (
              <div key={field.key}>
                <Label htmlFor={`field-${field.key}`}>{field.label}</Label>
                {field.type === 'textarea' ? (
                  <Textarea
                    id={`field-${field.key}`}
                    rows={3}
                    maxLength={field.maxLength}
                    placeholder={field.placeholder}
                    value={val}
                    onChange={(e) => editor.updateField(field.key, e.target.value)}
                  />
                ) : (
                  <Input
                    id={`field-${field.key}`}
                    type={field.type === 'date' ? 'date' : field.type === 'url' ? 'url' : 'text'}
                    maxLength={field.maxLength}
                    placeholder={field.placeholder}
                    value={val}
                    onChange={(e) => editor.updateField(field.key, e.target.value)}
                  />
                )}
              </div>
            );
          })}
        </div>
      );
    }

    if (activeTab === 'style') {
      return (
        <div className="space-y-6">
          <div>
            <Label>Curated Color Palette</Label>
            <div className="space-y-2">
              {template.definition.palettes.map((pal) => {
                const selected = (editor.styleOverrides.paletteId ?? template.definition.palettes[0]?.id) === pal.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => editor.updateStyle({ paletteId: pal.id, customBg: undefined, customPrimary: undefined, customAccent: undefined })}
                    className={cn(
                      'flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-all',
                      selected ? 'border-forest bg-forest-50 text-forest ring-2 ring-gold/40' : 'border-ivory-300 bg-white text-charcoal-soft hover:border-gold',
                    )}
                  >
                    <span>{pal.name}</span>
                    <span className="flex items-center gap-1">
                      <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: pal.background }} />
                      <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: pal.primary }} />
                      <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: pal.accent }} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label htmlFor="custom-bg">Bg</Label>
              <input
                id="custom-bg"
                type="color"
                value={editor.styleOverrides.customBg ?? template.definition.palettes[0]?.background ?? '#FAF7F2'}
                onChange={(e) => editor.updateStyle({ customBg: e.target.value })}
                className="h-10 w-full cursor-pointer rounded-lg border border-ivory-300"
              />
            </div>
            <div>
              <Label htmlFor="custom-primary">Ink</Label>
              <input
                id="custom-primary"
                type="color"
                value={editor.styleOverrides.customPrimary ?? template.definition.palettes[0]?.primary ?? '#233C34'}
                onChange={(e) => editor.updateStyle({ customPrimary: e.target.value })}
                className="h-10 w-full cursor-pointer rounded-lg border border-ivory-300"
              />
            </div>
            <div>
              <Label htmlFor="custom-accent">Accent</Label>
              <input
                id="custom-accent"
                type="color"
                value={editor.styleOverrides.customAccent ?? template.definition.palettes[0]?.accent ?? '#C29D68'}
                onChange={(e) => editor.updateStyle({ customAccent: e.target.value })}
                className="h-10 w-full cursor-pointer rounded-lg border border-ivory-300"
              />
            </div>
          </div>

          <div>
            <Label>Heading Typography</Label>
            <div className="grid grid-cols-1 gap-2">
              {FONT_OPTIONS.map((opt) => {
                const active = (editor.styleOverrides.fontFamily ?? template.definition.defaultFontFamily) === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => editor.updateStyle({ fontFamily: opt.id })}
                    className={cn(
                      'flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition-colors',
                      active ? 'border-forest bg-forest text-ivory' : 'border-ivory-300 bg-white text-forest hover:bg-ivory-100',
                    )}
                  >
                    <span>{opt.label}</span>
                    <span className="text-xs opacity-75">{opt.sample}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="text-scale">Heading Size</Label>
              <span className="text-xs font-medium text-forest">{Math.round((editor.styleOverrides.textScale ?? 1) * 100)}%</span>
            </div>
            <input
              id="text-scale"
              type="range"
              min={0.75}
              max={1.25}
              step={0.05}
              value={editor.styleOverrides.textScale ?? 1}
              onChange={(e) => editor.updateStyle({ textScale: Number(e.target.value) })}
              className="w-full accent-forest"
            />
          </div>

          <div>
            <Label>Export Dimension</Label>
            <div className="grid grid-cols-2 gap-2">
              {(['1080x1920', '1080x1350'] as ExportDimension[]).map((dim) => (
                <button
                  key={dim}
                  type="button"
                  onClick={() => editor.setDimension(dim)}
                  className={cn(
                    'rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors',
                    editor.dimension === dim
                      ? 'border-forest bg-forest text-ivory'
                      : 'border-ivory-300 bg-white text-charcoal-soft hover:border-gold',
                  )}
                >
                  <div>{dim === '1080x1920' ? 'Story 9:16' : 'Portrait 4:5'}</div>
                  <div className="text-[10px] opacity-75">{dim} px</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'photo') {
      return (
        <div className="space-y-5">
          {template.definition.supportsPhoto ? (
            <>
              <div>
                <Label>Invitation Portrait Photo</Label>
                <p className="mb-3 text-xs text-charcoal-muted">PNG, JPG, or WebP up to 5 MB. Cropped neatly inside your template frame.</p>
                <input ref={photoInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePhotoUpload} />
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => photoInputRef.current?.click()}>
                    <ImageIcon className="h-4 w-4" />
                    {editor.styleOverrides.photoDataUrl ? 'Replace Photo' : 'Upload Photo'}
                  </Button>
                  {editor.styleOverrides.photoDataUrl && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => editor.updateStyle({ photoDataUrl: null })}
                      aria-label="Remove photo"
                    >
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </Button>
                  )}
                </div>
              </div>

              {editor.styleOverrides.photoDataUrl && (
                <div className="space-y-4 rounded-xl border border-ivory-300 bg-white p-3.5">
                  <div>
                    <div className="flex justify-between text-xs font-medium text-forest">
                      <span>Crop Zoom</span>
                      <span>{(editor.styleOverrides.photoZoom ?? 1).toFixed(2)}×</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={2.4}
                      step={0.05}
                      value={editor.styleOverrides.photoZoom ?? 1}
                      onChange={(e) => editor.updateStyle({ photoZoom: Number(e.target.value) })}
                      className="mt-1 w-full accent-forest"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-medium text-forest">
                      <span>Horizontal Pan</span>
                      <span>{editor.styleOverrides.photoOffsetX ?? 0}%</span>
                    </div>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      step={1}
                      value={editor.styleOverrides.photoOffsetX ?? 0}
                      onChange={(e) => editor.updateStyle({ photoOffsetX: Number(e.target.value) })}
                      className="mt-1 w-full accent-forest"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-medium text-forest">
                      <span>Vertical Pan</span>
                      <span>{editor.styleOverrides.photoOffsetY ?? 0}%</span>
                    </div>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      step={1}
                      value={editor.styleOverrides.photoOffsetY ?? 0}
                      onChange={(e) => editor.updateStyle({ photoOffsetY: Number(e.target.value) })}
                      className="mt-1 w-full accent-forest"
                    />
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-ivory-300 bg-white p-4 text-xs text-charcoal-muted">
              This traditional artwork template focuses on pure calligraphy and sacred vector emblems without a card photo frame. You can still upload gallery photos below for your Premium invitation website!
            </div>
          )}

          <div className="border-t border-ivory-300 pt-4">
            <Label>Website Photo Gallery (Premium)</Label>
            <p className="mb-3 text-xs text-charcoal-muted">Up to 8 memories displayed on your shareable `/i/slug` website.</p>
            <input ref={galleryInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleGalleryUpload} />
            <Button variant="secondary" size="sm" className="w-full" onClick={() => galleryInputRef.current?.click()}>
              <ImageIcon className="h-4 w-4" /> Add Gallery Photo
            </Button>
            {editor.galleryImages.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {editor.galleryImages.map((src, i) => (
                  <div key={i} className="relative aspect-square overflow-hidden rounded-lg border border-ivory-300">
                    <img src={src} alt={`Gallery ${i + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => editor.removeGalleryImage(i)}
                      aria-label={`Remove gallery image ${i + 1}`}
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <p className="text-xs text-charcoal-muted">
          Add multi-event timelines (Haldi, Sangeet, Ceremony, Dinner) shown on your Premium mobile invitation website.
        </p>
        <div className="space-y-2 rounded-xl border border-ivory-300 bg-white p-3">
          <Input placeholder="Event name (e.g. Sangeet Night)" value={newSchTitle} onChange={(e) => setNewSchTitle(e.target.value)} />
          <Input placeholder="Time (e.g. Feb 13 · 7:30 PM)" value={newSchTime} onChange={(e) => setNewSchTime(e.target.value)} />
          <Input placeholder="Location (e.g. Courtyard Lawn)" value={newSchLoc} onChange={(e) => setNewSchLoc(e.target.value)} />
          <Button
            size="sm"
            variant="secondary"
            className="w-full"
            onClick={() => {
              if (!newSchTitle.trim()) return;
              editor.addScheduleItem({ title: newSchTitle.trim(), time: newSchTime.trim() || 'TBD', location: newSchLoc.trim() || editor.fieldValues.venue });
              setNewSchTitle('');
              setNewSchTime('');
              setNewSchLoc('');
            }}
          >
            <CalendarPlus className="h-4 w-4" /> Add Event
          </Button>
        </div>

        <div className="space-y-2">
          {editor.scheduleItems.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-2 rounded-xl border border-ivory-300 bg-white p-3">
              <div>
                <p className="text-sm font-semibold text-forest">{item.title}</p>
                <p className="text-xs text-gold-700">{item.time}</p>
                <p className="text-xs text-charcoal-muted">{item.location}</p>
              </div>
              <button
                type="button"
                onClick={() => editor.removeScheduleItem(item.id)}
                aria-label={`Remove ${item.title}`}
                className="text-charcoal-subtle hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-ivory">
      {/* ---------------- TOP EDITOR BAR ---------------- */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-ivory-300 bg-white px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            to={`/templates/${template.slug}`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ivory-300 text-forest hover:bg-ivory-100"
            aria-label="Back to template"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate font-display text-sm font-semibold text-forest sm:text-base">{template.name}</h1>
            <p className="truncate text-[11px] text-charcoal-muted">
              {editor.dirty ? 'Saving draft…' : 'Draft saved'} · {isPaid ? 'Unlocked HD' : 'Preview watermark'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => editor.undo()}
            disabled={editor.past.length === 0}
            aria-label="Undo"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ivory-300 text-forest hover:bg-ivory-100 disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.redo()}
            disabled={editor.future.length === 0}
            aria-label="Redo"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ivory-300 text-forest hover:bg-ivory-100 disabled:opacity-35"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              editor.resetToTemplate(template);
              toast('Reset to template defaults');
            }}
            aria-label="Reset design"
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-ivory-300 text-forest hover:bg-ivory-100 sm:inline-flex"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <Button variant="outline" size="sm" onClick={handleManualSave} className="hidden md:inline-flex">
            <Save className="h-4 w-4" /> Save
          </Button>
          <Button variant="primary" size="sm" onClick={isPaid ? () => handleExport('png') : handleProceedToCheckout}>
            {isPaid ? <Download className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            <span className="hidden sm:inline">{isPaid ? 'Download HD' : 'Unlock & Export'}</span>
            <span className="sm:hidden">{isPaid ? 'Export' : 'Unlock'}</span>
          </Button>
        </div>
      </header>

      {/* ---------------- WORKSPACE BODY ---------------- */}
      <div className="flex flex-1 overflow-hidden">
        {/* Desktop Left Sidebar */}
        <aside className="hidden w-[330px] shrink-0 flex-col border-r border-ivory-300 bg-ivory lg:flex">
          <div className="grid grid-cols-4 border-b border-ivory-300 bg-white">
            {([
              ['details', 'Details', Type],
              ['style', 'Style', Palette],
              ['photo', 'Photo', ImageIcon],
              ['schedule', 'Events', CalendarPlus],
            ] as const).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={cn(
                  'flex flex-col items-center gap-1 py-3 text-[11px] font-semibold transition-colors border-b-2',
                  activeTab === id ? 'border-forest text-forest bg-ivory/60' : 'border-transparent text-charcoal-muted hover:text-forest',
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
          <div className="custom-scrollbar flex-1 overflow-y-auto p-4">{renderPanelContent()}</div>
        </aside>

        {/* Center Live Canvas */}
        <main className="relative flex flex-1 flex-col items-center justify-center overflow-auto bg-ivory-200/80 p-4 pb-24 lg:pb-6">
          <div
            className="transition-transform duration-200 origin-center"
            style={{
              width: `min(100%, ${editor.dimension === '1080x1350' ? '390px' : '340px'})`,
              transform: `scale(${editor.zoom})`,
            }}
          >
            <InvitationArtwork
              template={template}
              values={editor.fieldValues}
              overrides={editor.styleOverrides}
              dimension={editor.dimension}
              watermark={!isPaid}
              className="rounded-xl"
            />
          </div>

          {/* Floating zoom & fullscreen controls */}
          <div className="mt-5 flex items-center gap-1.5 rounded-full border border-ivory-300 bg-white/95 px-2.5 py-1.5 shadow-card backdrop-blur">
            <button type="button" onClick={() => editor.setZoom(editor.zoom - 0.1)} aria-label="Zoom out" className="p-1.5 text-forest hover:bg-ivory-100 rounded-full">
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="min-w-[42px] text-center text-xs font-semibold text-forest">{Math.round(editor.zoom * 100)}%</span>
            <button type="button" onClick={() => editor.setZoom(editor.zoom + 0.1)} aria-label="Zoom in" className="p-1.5 text-forest hover:bg-ivory-100 rounded-full">
              <ZoomIn className="h-4 w-4" />
            </button>
            <span className="mx-1 h-4 w-[1px] bg-ivory-300" />
            <button type="button" onClick={() => setFullPreviewOpen(true)} aria-label="Full screen preview" className="p-1.5 text-forest hover:bg-ivory-100 rounded-full">
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </main>

        {/* Desktop Right Actions Panel */}
        <aside className="hidden w-[290px] shrink-0 flex-col gap-5 border-l border-ivory-300 bg-white p-5 overflow-y-auto xl:flex">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">Export &amp; Status</p>
            <div className="mt-2.5 flex items-center gap-2">
              {isPaid ? (
                <Badge variant="success"><CheckCircle2 className="h-3.5 w-3.5" /> Verified Paid Plan</Badge>
              ) : (
                <Badge variant="warning"><Lock className="h-3.5 w-3.5" /> Preview Watermark</Badge>
              )}
            </div>
            <p className="mt-2 text-xs text-charcoal-muted leading-relaxed">
              {isPaid
                ? 'Your invitation is unlocked. Export high-resolution watermark-free PNG or JPG files anytime.'
                : 'Preview freely. Unlock Basic (₹99) for watermark-free HD images or Premium (₹299) to add an RSVP website.'}
            </p>
          </div>

          <div className="space-y-2.5">
            <Label>Export Format ({editor.dimension} px)</Label>
            <Button variant={isPaid ? 'primary' : 'outline'} size="sm" className="w-full" loading={exporting === 'png'} onClick={() => handleExport('png')}>
              <Download className="h-4 w-4" /> {isPaid ? 'Download HD PNG' : 'Download Preview PNG'}
            </Button>
            <Button variant="outline" size="sm" className="w-full" loading={exporting === 'jpg'} onClick={() => handleExport('jpg')}>
              <Download className="h-4 w-4" /> {isPaid ? 'Download HD JPG' : 'Download Preview JPG'}
            </Button>
          </div>

          <div className="border-t border-ivory-200 pt-4 space-y-2.5">
            <Label>Next Step</Label>
            {!isPaid ? (
              <Button variant="gold" className="w-full" onClick={handleProceedToCheckout}>
                <Sparkles className="h-4 w-4" /> Remove Watermark — From ₹99
              </Button>
            ) : canPublish ? (
              <Button variant="gold" className="w-full" onClick={() => { handleManualSave(); navigate('/dashboard?tab=websites'); }}>
                <Globe className="h-4 w-4" /> Publish / Manage Website
              </Button>
            ) : (
              <Button variant="gold" className="w-full" onClick={handleProceedToCheckout}>
                <Globe className="h-4 w-4" /> Upgrade for Website (₹299)
              </Button>
            )}
          </div>

          <div className="mt-auto rounded-2xl bg-ivory p-3.5 text-xs text-charcoal-muted">
            <p className="font-semibold text-forest">Tip for Hindi Invitations</p>
            <p className="mt-1">Switch to the Noto Devanagari font inside the Style tab for refined conjunct shaping during HD export.</p>
          </div>
        </aside>
      </div>

      {/* ---------------- MOBILE BOTTOM TOOLBAR ---------------- */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-ivory-300 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5 gap-1">
          {([
            ['details', 'Details', Type],
            ['style', 'Style', Palette],
            ['photo', 'Photo', ImageIcon],
            ['schedule', 'Events', CalendarPlus],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setMobileSheetOpen(true);
              }}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[10px] font-semibold',
                mobileSheetOpen && activeTab === id ? 'bg-forest text-ivory' : 'text-forest',
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={isPaid ? () => handleExport('png') : handleProceedToCheckout}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl bg-gold py-2 text-[10px] font-semibold text-white"
          >
            {isPaid ? <Download className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            {isPaid ? 'Export' : 'Unlock'}
          </button>
        </div>
      </div>

      {/* Mobile Expandable Editing Sheet */}
      {mobileSheetOpen && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end lg:hidden">
          <div className="fixed inset-0 bg-forest-900/40" onClick={() => setMobileSheetOpen(false)} />
          <div className="relative z-10 flex max-h-[72vh] flex-col rounded-t-3xl bg-ivory shadow-stationery border-t border-ivory-300">
            <div className="flex items-center justify-between border-b border-ivory-300 px-5 py-3">
              <span className="font-display text-base font-semibold capitalize text-forest">{activeTab}</span>
              <button type="button" onClick={() => setMobileSheetOpen(false)} aria-label="Close editing sheet" className="rounded-full p-1.5 text-forest hover:bg-ivory-200">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="custom-scrollbar flex-1 overflow-y-auto p-4">{renderPanelContent()}</div>
          </div>
        </div>
      )}

      {/* Fullscreen Preview Modal */}
      <Modal open={fullPreviewOpen} onClose={() => setFullPreviewOpen(false)} title="Full-Screen Preview" size="md">
        <div className="mx-auto max-w-[380px]">
          <InvitationArtwork
            template={template}
            values={editor.fieldValues}
            overrides={editor.styleOverrides}
            dimension={editor.dimension}
            watermark={!isPaid}
            className="rounded-2xl"
          />
        </div>
        <div className="mt-5 flex justify-center gap-3">
          <Button variant="outline" size="sm" loading={exporting === 'png'} onClick={() => handleExport('png')}>
            <Download className="h-4 w-4" /> PNG
          </Button>
          <Button variant="outline" size="sm" loading={exporting === 'jpg'} onClick={() => handleExport('jpg')}>
            <Download className="h-4 w-4" /> JPG
          </Button>
          {!isPaid && (
            <Button variant="gold" size="sm" onClick={handleProceedToCheckout}>Unlock HD</Button>
          )}
        </div>
      </Modal>
    </div>
  );
}
