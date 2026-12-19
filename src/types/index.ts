export type InvitationStyle =
  | 'minimal'
  | 'royal'
  | 'traditional_indian'
  | 'modern'
  | 'floral'
  | 'luxury'
  | 'cartoon'
  | 'rustic'
  | 'festive';

export type LanguageCode = 'en' | 'hi' | 'en-hi';

export type PlanCode = 'basic' | 'premium' | 'ultimate';

export type ExportDimension = '1080x1920' | '1080x1350';

export type UserRole = 'customer' | 'admin';

export type OrderStatus = 'pending' | 'authorized' | 'paid' | 'failed' | 'cancelled' | 'refunded';

export type InvitationStatus = 'draft' | 'purchased' | 'published' | 'archived';

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  accentColor: string;
  sortOrder: number;
  isActive: boolean;
}

export interface PlanEntitlements {
  can_export_hd: boolean;
  can_remove_watermark: boolean;
  can_publish_website: boolean;
  can_use_rsvp: boolean;
  can_use_gallery: boolean;
  can_use_countdown: boolean;
  can_use_maps: boolean;
  can_export_video: boolean;
}

export interface Plan {
  id: string;
  code: PlanCode;
  name: string;
  tagline: string;
  pricePaise: number;
  currency: string;
  features: string[];
  entitlements: PlanEntitlements;
  isActive: boolean;
  isFuture: boolean;
  isFeatured: boolean;
  sortOrder: number;
}

export interface TemplateFieldSchema {
  key: keyof InvitationFieldValues;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'time' | 'url' | 'phone' | 'email';
  placeholder: string;
  maxLength?: number;
  required?: boolean;
  supportsHindi?: boolean;
  group: 'event' | 'details' | 'venue' | 'rsvp';
}

export interface TemplatePalette {
  id: string;
  name: string;
  background: string;
  surface: string;
  primary: string;
  accent: string;
  text: string;
  muted: string;
}

export type TemplateArtworkKind =
  | 'royal-emerald-haveli'
  | 'ivory-botanical-vows'
  | 'jaipur-palace-courtyard'
  | 'champagne-soiree'
  | 'blush-garden-brunch'
  | 'starlight-safari-parade'
  | 'written-in-gold'
  | 'silver-sage-milestones'
  | 'shubh-griha-pravesh'
  | 'meadow-cloud-welcome'
  | 'summit-editorial-keynote'
  | 'sacred-lotus-satyanarayan';

export interface TemplateDefinition {
  schemaVersion: number;
  artworkKind: TemplateArtworkKind;
  defaultDimension: ExportDimension;
  supportsPhoto: boolean;
  photoShape?: 'arch' | 'circle' | 'rounded' | 'rect';
  defaultFontFamily: 'display' | 'serif' | 'script' | 'devanagari' | 'sans';
  palettes: TemplatePalette[];
  fields: TemplateFieldSchema[];
  layers: Array<{
    id: string;
    type: 'background' | 'ornament' | 'photo' | 'text' | 'divider';
    label: string;
    locked?: boolean;
  }>;
}

export interface InvitationFieldValues {
  blessingLine?: string;
  eventTitle: string;
  primaryNames: string;
  secondaryNames?: string;
  milestone?: string;
  date: string;
  time: string;
  secondaryEventLabel?: string;
  secondaryEventTime?: string;
  venue: string;
  address: string;
  message: string;
  hostDetails?: string;
  contactDetails?: string;
  mapsLink?: string;
  rsvpDetails?: string;
  dressCode?: string;
}

export interface StyleOverrides {
  paletteId?: string;
  customBg?: string;
  customPrimary?: string;
  customAccent?: string;
  fontFamily?: 'display' | 'serif' | 'script' | 'devanagari' | 'sans';
  textScale?: number;
  photoDataUrl?: string | null;
  photoZoom?: number;
  photoOffsetX?: number;
  photoOffsetY?: number;
  languageMode?: 'en' | 'hi';
}

export interface ScheduleItem {
  id: string;
  title: string;
  time: string;
  location: string;
  note?: string;
}

export interface Template {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  categorySlug: string;
  categoryName: string;
  style: InvitationStyle;
  supportedLanguages: LanguageCode[];
  defaultPlanCode: PlanCode;
  basePricePaise: number;
  currency: string;
  supportedDimensions: ExportDimension[];
  editableFeatures: string[];
  tags: string[];
  isFeatured: boolean;
  isPublished: boolean;
  versionNumber: number;
  definition: TemplateDefinition;
  sampleData: InvitationFieldValues;
  sampleDataHindi?: InvitationFieldValues;
  sampleSchedule?: ScheduleItem[];
}

export interface Invitation {
  id: string;
  userId: string | null;
  templateId: string;
  templateSlug: string;
  templateVersion: number;
  title: string;
  status: InvitationStatus;
  dimension: ExportDimension;
  fieldValues: InvitationFieldValues;
  styleOverrides: StyleOverrides;
  scheduleItems: ScheduleItem[];
  galleryImages: string[];
  isLockedTemplateVersion: boolean;
  lastEditedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvitationEntitlement {
  id: string;
  invitationId: string;
  userId: string;
  orderId: string;
  planCode: PlanCode;
  canExportHd: boolean;
  canRemoveWatermark: boolean;
  canPublishWebsite: boolean;
  canUseRsvp: boolean;
  canUseGallery: boolean;
  canUseCountdown: boolean;
  canUseMaps: boolean;
  canExportVideo: boolean;
  isActive: boolean;
  grantedAt: string;
  revokedAt?: string | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  invitationId: string;
  invitationTitle: string;
  planCode: PlanCode;
  planName: string;
  amountPaise: number;
  currency: string;
  status: OrderStatus;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  method?: string;
  paidAt?: string;
  createdAt: string;
}

export interface PublishedInvitation {
  id: string;
  invitationId: string;
  userId: string;
  slug: string;
  isPublished: boolean;
  password?: string | null;
  allowRsvp: boolean;
  allowMusic: boolean;
  viewCount: number;
  publishedAt: string | null;
  templateSlug: string;
  fieldValues: InvitationFieldValues;
  styleOverrides: StyleOverrides;
  scheduleItems: ScheduleItem[];
  galleryImages: string[];
}

export interface RsvpResponse {
  id: string;
  publishedInvitationId: string;
  invitationId: string;
  guestName: string;
  guestPhone?: string;
  guestEmail?: string;
  attendanceStatus: 'attending' | 'declined' | 'maybe';
  guestCount: number;
  dietaryNote?: string;
  message?: string;
  createdAt: string;
}

export interface DownloadRecord {
  id: string;
  userId: string;
  invitationId: string;
  invitationTitle: string;
  format: 'png' | 'jpg';
  dimension: ExportDimension;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: UserRole;
  preferredLanguage: LanguageCode;
  createdAt: string;
}
