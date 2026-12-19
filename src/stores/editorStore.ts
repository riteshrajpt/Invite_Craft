import { create } from 'zustand';
import type {
  ExportDimension,
  Invitation,
  InvitationFieldValues,
  ScheduleItem,
  StyleOverrides,
  Template,
} from '@/types';
import { generateId } from '@/utils';

interface Snapshot {
  fieldValues: InvitationFieldValues;
  styleOverrides: StyleOverrides;
  dimension: ExportDimension;
  scheduleItems: ScheduleItem[];
}

interface EditorState {
  invitationId: string;
  templateSlug: string;
  title: string;
  dimension: ExportDimension;
  fieldValues: InvitationFieldValues;
  styleOverrides: StyleOverrides;
  scheduleItems: ScheduleItem[];
  galleryImages: string[];
  zoom: number;
  dirty: boolean;
  past: Snapshot[];
  future: Snapshot[];

  loadFromTemplate: (template: Template, userId: string | null) => Invitation;
  loadExisting: (invitation: Invitation) => void;
  updateField: <K extends keyof InvitationFieldValues>(key: K, value: InvitationFieldValues[K]) => void;
  updateFieldsBulk: (patch: Partial<InvitationFieldValues>) => void;
  updateStyle: (patch: Partial<StyleOverrides>) => void;
  setDimension: (dim: ExportDimension) => void;
  setZoom: (zoom: number) => void;
  setTitle: (title: string) => void;
  addScheduleItem: (item: Omit<ScheduleItem, 'id'>) => void;
  removeScheduleItem: (id: string) => void;
  addGalleryImage: (dataUrl: string) => void;
  removeGalleryImage: (index: number) => void;
  undo: () => void;
  redo: () => void;
  resetToTemplate: (template: Template) => void;
  markSaved: () => void;
  toInvitation: (template: Template, userId: string | null, existingStatus?: Invitation['status']) => Invitation;
}

const MAX_HISTORY = 30;

function takeSnapshot(s: EditorState): Snapshot {
  return {
    fieldValues: { ...s.fieldValues },
    styleOverrides: { ...s.styleOverrides },
    dimension: s.dimension,
    scheduleItems: [...s.scheduleItems],
  };
}

export const useEditorStore = create<EditorState>((set, get) => ({
  invitationId: '',
  templateSlug: '',
  title: 'My Invitation',
  dimension: '1080x1920',
  fieldValues: {
    eventTitle: '',
    primaryNames: '',
    date: '',
    time: '',
    venue: '',
    address: '',
    message: '',
  },
  styleOverrides: {},
  scheduleItems: [],
  galleryImages: [],
  zoom: 1,
  dirty: false,
  past: [],
  future: [],

  loadFromTemplate: (template, userId) => {
    const now = new Date().toISOString();
    const id = generateId('inv');
    const initial: EditorState = {
      ...get(),
      invitationId: id,
      templateSlug: template.slug,
      title: `${template.name} — ${template.sampleData.primaryNames}`,
      dimension: template.definition.defaultDimension,
      fieldValues: { ...template.sampleData },
      styleOverrides: {
        paletteId: template.definition.palettes[0]?.id,
        fontFamily: template.definition.defaultFontFamily,
        textScale: 1,
        photoDataUrl: null,
        photoZoom: 1,
        photoOffsetX: 0,
        photoOffsetY: 0,
        languageMode: 'en',
      },
      scheduleItems: template.sampleSchedule ? [...template.sampleSchedule] : [],
      galleryImages: [],
      zoom: 1,
      dirty: false,
      past: [],
      future: [],
    };
    set(initial);

    return {
      id,
      userId,
      templateId: template.id,
      templateSlug: template.slug,
      templateVersion: template.versionNumber,
      title: initial.title,
      status: 'draft',
      dimension: initial.dimension,
      fieldValues: initial.fieldValues,
      styleOverrides: initial.styleOverrides,
      scheduleItems: initial.scheduleItems,
      galleryImages: [],
      isLockedTemplateVersion: false,
      lastEditedAt: now,
      createdAt: now,
      updatedAt: now,
    };
  },

  loadExisting: (invitation) =>
    set({
      invitationId: invitation.id,
      templateSlug: invitation.templateSlug,
      title: invitation.title,
      dimension: invitation.dimension,
      fieldValues: { ...invitation.fieldValues },
      styleOverrides: { ...invitation.styleOverrides },
      scheduleItems: [...invitation.scheduleItems],
      galleryImages: [...invitation.galleryImages],
      zoom: 1,
      dirty: false,
      past: [],
      future: [],
    }),

  updateField: (key, value) =>
    set((s) => ({
      past: [...s.past.slice(-MAX_HISTORY), takeSnapshot(s)],
      future: [],
      fieldValues: { ...s.fieldValues, [key]: value },
      title: key === 'primaryNames' && value ? `${value}` : s.title,
      dirty: true,
    })),

  updateFieldsBulk: (patch) =>
    set((s) => ({
      past: [...s.past.slice(-MAX_HISTORY), takeSnapshot(s)],
      future: [],
      fieldValues: { ...s.fieldValues, ...patch },
      dirty: true,
    })),

  updateStyle: (patch) =>
    set((s) => ({
      past: [...s.past.slice(-MAX_HISTORY), takeSnapshot(s)],
      future: [],
      styleOverrides: { ...s.styleOverrides, ...patch },
      dirty: true,
    })),

  setDimension: (dimension) =>
    set((s) => ({
      past: [...s.past.slice(-MAX_HISTORY), takeSnapshot(s)],
      future: [],
      dimension,
      dirty: true,
    })),

  setZoom: (zoom) => set({ zoom: Math.min(1.5, Math.max(0.55, zoom)) }),
  setTitle: (title) => set({ title, dirty: true }),

  addScheduleItem: (item) =>
    set((s) => ({
      past: [...s.past.slice(-MAX_HISTORY), takeSnapshot(s)],
      future: [],
      scheduleItems: [...s.scheduleItems, { ...item, id: generateId('sch') }],
      dirty: true,
    })),

  removeScheduleItem: (id) =>
    set((s) => ({
      past: [...s.past.slice(-MAX_HISTORY), takeSnapshot(s)],
      future: [],
      scheduleItems: s.scheduleItems.filter((item) => item.id !== id),
      dirty: true,
    })),

  addGalleryImage: (dataUrl) =>
    set((s) => ({
      galleryImages: [...s.galleryImages.slice(0, 7), dataUrl],
      dirty: true,
    })),

  removeGalleryImage: (index) =>
    set((s) => ({
      galleryImages: s.galleryImages.filter((_, i) => i !== index),
      dirty: true,
    })),

  undo: () =>
    set((s) => {
      if (s.past.length === 0) return s;
      const previous = s.past[s.past.length - 1];
      return {
        ...previous,
        past: s.past.slice(0, -1),
        future: [takeSnapshot(s), ...s.future.slice(0, MAX_HISTORY)],
        dirty: true,
      };
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0) return s;
      const next = s.future[0];
      return {
        ...next,
        past: [...s.past.slice(-MAX_HISTORY), takeSnapshot(s)],
        future: s.future.slice(1),
        dirty: true,
      };
    }),

  resetToTemplate: (template) =>
    set((s) => ({
      past: [...s.past.slice(-MAX_HISTORY), takeSnapshot(s)],
      future: [],
      dimension: template.definition.defaultDimension,
      fieldValues: { ...template.sampleData },
      styleOverrides: {
        paletteId: template.definition.palettes[0]?.id,
        fontFamily: template.definition.defaultFontFamily,
        textScale: 1,
        photoDataUrl: null,
        photoZoom: 1,
        photoOffsetX: 0,
        photoOffsetY: 0,
        languageMode: 'en',
      },
      dirty: true,
    })),

  markSaved: () => set({ dirty: false }),

  toInvitation: (template, userId, existingStatus = 'draft') => {
    const s = get();
    const now = new Date().toISOString();
    return {
      id: s.invitationId || generateId('inv'),
      userId,
      templateId: template.id,
      templateSlug: template.slug,
      templateVersion: template.versionNumber,
      title: s.title || s.fieldValues.primaryNames || template.name,
      status: existingStatus,
      dimension: s.dimension,
      fieldValues: s.fieldValues,
      styleOverrides: s.styleOverrides,
      scheduleItems: s.scheduleItems,
      galleryImages: s.galleryImages,
      isLockedTemplateVersion: existingStatus === 'purchased' || existingStatus === 'published',
      lastEditedAt: now,
      createdAt: now,
      updatedAt: now,
    };
  },
}));
