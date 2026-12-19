import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Category,
  DownloadRecord,
  ExportDimension,
  Invitation,
  InvitationEntitlement,
  Order,
  Plan,
  PlanCode,
  PublishedInvitation,
  RsvpResponse,
  Template,
  UserProfile,
} from '@/types';
import { INITIAL_CATEGORIES, INITIAL_PLANS } from '@/data/categoriesAndPlans';
import { ORIGINAL_TEMPLATES } from '@/data/templates';
import { generateId, generateSlug, sanitizeText } from '@/utils';

interface ProcessedEvent {
  eventId: string;
  orderId: string;
  type: string;
  processedAt: string;
}

interface AppState {
  // Catalog (DB-mirrored, admin-editable)
  categories: Category[];
  plans: Plan[];
  templates: Template[];

  // Auth & user
  currentUser: UserProfile | null;
  users: UserProfile[];
  favorites: string[];

  // Customer data
  invitations: Invitation[];
  entitlements: InvitationEntitlement[];
  orders: Order[];
  publishedInvitations: PublishedInvitation[];
  rsvps: RsvpResponse[];
  downloads: DownloadRecord[];
  processedWebhookEvents: ProcessedEvent[];

  // Settings
  watermarkText: string;

  // Auth actions
  signInWithProfile: (profile: UserProfile) => void;
  signOut: () => void;
  updateProfile: (patch: Partial<Pick<UserProfile, 'fullName' | 'phone' | 'preferredLanguage'>>) => void;
  deleteCurrentAccountData: () => void;

  // Favorites
  toggleFavorite: (templateId: string) => void;

  // Invitations
  saveInvitation: (invitation: Invitation) => void;
  duplicateInvitation: (invitationId: string) => Invitation | null;
  deleteInvitation: (invitationId: string) => void;
  getEntitlementForInvitation: (invitationId: string) => InvitationEntitlement | undefined;

  // Payment & Fulfillment (strictly atomic & idempotent)
  createPendingOrder: (params: { invitationId: string; planCode: PlanCode; userId: string }) => Order;
  fulfillVerifiedOrder: (params: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    method: string;
  }) => InvitationEntitlement | null;
  markOrderFailedOrCancelled: (orderId: string, status: 'failed' | 'cancelled') => void;
  refundOrder: (orderId: string) => void;
  recordWebhookEvent: (eventId: string, orderId: string, type: string) => boolean;

  // Downloads
  recordDownload: (invitationId: string, format: 'png' | 'jpg', dimension: ExportDimension) => void;

  // Invitation Websites & RSVP
  publishInvitationWebsite: (params: {
    invitationId: string;
    customSlug?: string;
    password?: string | null;
    allowRsvp: boolean;
    allowMusic: boolean;
  }) => PublishedInvitation | null;
  togglePublishStatus: (publishedId: string, isPublished: boolean) => void;
  incrementPublishedViews: (slug: string) => void;
  submitRsvp: (params: {
    slug: string;
    guestName: string;
    guestPhone?: string;
    guestEmail?: string;
    attendanceStatus: 'attending' | 'declined' | 'maybe';
    guestCount: number;
    dietaryNote?: string;
    message?: string;
  }) => RsvpResponse | null;
  deleteRsvp: (rsvpId: string) => void;

  // Admin actions
  adminUpdatePlan: (planId: string, patch: Partial<Plan>) => void;
  adminToggleTemplatePublish: (templateId: string) => void;
  adminUpdateTemplate: (templateId: string, patch: Partial<Template>) => void;
  adminCreateCategory: (category: Omit<Category, 'id'>) => void;
  adminToggleCategory: (categoryId: string) => void;
}

const DEFAULT_DEMO_ADMIN: UserProfile = {
  id: 'usr_admin_demo',
  email: 'admin@invitecraft.app',
  fullName: 'InviteCraft Studio Admin',
  phone: '+91 98000 00000',
  role: 'admin',
  preferredLanguage: 'en',
  createdAt: '2026-12-01T08:00:00.000Z',
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      categories: INITIAL_CATEGORIES,
      plans: INITIAL_PLANS,
      templates: ORIGINAL_TEMPLATES,
      currentUser: null,
      users: [DEFAULT_DEMO_ADMIN],
      favorites: [],
      invitations: [],
      entitlements: [],
      orders: [],
      publishedInvitations: [],
      rsvps: [],
      downloads: [],
      processedWebhookEvents: [],
      watermarkText: 'INVITECRAFT PREVIEW',

      signInWithProfile: (profile) =>
        set((state) => {
          const exists = state.users.some((u) => u.id === profile.id || u.email.toLowerCase() === profile.email.toLowerCase());
          // Claim guest drafts created before login into the authenticated user's account
          const claimedInvitations = state.invitations.map((inv) =>
            inv.userId === null ? { ...inv, userId: profile.id } : inv,
          );
          return {
            currentUser: profile,
            users: exists ? state.users : [...state.users, profile],
            invitations: claimedInvitations,
          };
        }),

      signOut: () => set({ currentUser: null }),

      updateProfile: (patch) =>
        set((state) => {
          if (!state.currentUser) return state;
          const updated = { ...state.currentUser, ...patch };
          return {
            currentUser: updated,
            users: state.users.map((u) => (u.id === updated.id ? updated : u)),
          };
        }),

      deleteCurrentAccountData: () =>
        set((state) => {
          if (!state.currentUser) return state;
          const uid = state.currentUser.id;
          const invIds = new Set(state.invitations.filter((i) => i.userId === uid).map((i) => i.id));
          return {
            currentUser: null,
            users: state.users.filter((u) => u.id !== uid),
            invitations: state.invitations.filter((i) => i.userId !== uid),
            entitlements: state.entitlements.filter((e) => e.userId !== uid),
            orders: state.orders.filter((o) => o.userId !== uid),
            publishedInvitations: state.publishedInvitations.filter((p) => p.userId !== uid),
            rsvps: state.rsvps.filter((r) => !invIds.has(r.invitationId)),
            downloads: state.downloads.filter((d) => d.userId !== uid),
            favorites: [],
          };
        }),

      toggleFavorite: (templateId) =>
        set((state) => ({
          favorites: state.favorites.includes(templateId)
            ? state.favorites.filter((id) => id !== templateId)
            : [...state.favorites, templateId],
        })),

      saveInvitation: (invitation) =>
        set((state) => {
          const exists = state.invitations.some((i) => i.id === invitation.id);
          const stamped = { ...invitation, updatedAt: new Date().toISOString(), lastEditedAt: new Date().toISOString() };
          return {
            invitations: exists
              ? state.invitations.map((i) => (i.id === invitation.id ? stamped : i))
              : [stamped, ...state.invitations],
          };
        }),

      duplicateInvitation: (invitationId) => {
        const state = get();
        const source = state.invitations.find((i) => i.id === invitationId);
        if (!source) return null;
        const now = new Date().toISOString();
        const copy: Invitation = {
          ...source,
          id: generateId('inv'),
          title: `${source.title} (Copy)`,
          status: 'draft',
          isLockedTemplateVersion: false,
          createdAt: now,
          updatedAt: now,
          lastEditedAt: now,
        };
        set({ invitations: [copy, ...state.invitations] });
        return copy;
      },

      deleteInvitation: (invitationId) =>
        set((state) => ({
          invitations: state.invitations.filter((i) => i.id !== invitationId),
          publishedInvitations: state.publishedInvitations.filter((p) => p.invitationId !== invitationId),
          rsvps: state.rsvps.filter((r) => r.invitationId !== invitationId),
        })),

      getEntitlementForInvitation: (invitationId) => {
        const state = get();
        return state.entitlements.find((e) => e.invitationId === invitationId && e.isActive);
      },

      createPendingOrder: ({ invitationId, planCode, userId }) => {
        const state = get();
        const plan = state.plans.find((p) => p.code === planCode);
        if (!plan || !plan.isActive || plan.isFuture) {
          throw new Error('Selected plan is not currently available for purchase.');
        }
        const inv = state.invitations.find((i) => i.id === invitationId);
        if (!inv) {
          throw new Error('Invitation not found.');
        }
        const order: Order = {
          id: generateId('ord'),
          orderNumber: `IC-${Date.now().toString(36).toUpperCase().slice(-6)}`,
          userId,
          invitationId,
          invitationTitle: inv.title,
          planCode: plan.code,
          planName: plan.name,
          amountPaise: plan.pricePaise,
          currency: plan.currency,
          status: 'pending',
          razorpayOrderId: `order_test_${generateId('rzp').slice(-12)}`,
          createdAt: new Date().toISOString(),
        };
        set({ orders: [order, ...state.orders] });
        return order;
      },

      fulfillVerifiedOrder: ({ orderId, razorpayOrderId, razorpayPaymentId, method }) => {
        const state = get();
        const order = state.orders.find((o) => o.id === orderId);
        if (!order || order.razorpayOrderId !== razorpayOrderId) return null;

        // Idempotency guard: if already paid, return existing entitlement
        if (order.status === 'paid') {
          return state.entitlements.find((e) => e.invitationId === order.invitationId && e.isActive) ?? null;
        }

        const plan = state.plans.find((p) => p.code === order.planCode);
        if (!plan) return null;

        const now = new Date().toISOString();
        const entitlement: InvitationEntitlement = {
          id: generateId('ent'),
          invitationId: order.invitationId,
          userId: order.userId,
          orderId: order.id,
          planCode: plan.code,
          canExportHd: plan.entitlements.can_export_hd,
          canRemoveWatermark: plan.entitlements.can_remove_watermark,
          canPublishWebsite: plan.entitlements.can_publish_website,
          canUseRsvp: plan.entitlements.can_use_rsvp,
          canUseGallery: plan.entitlements.can_use_gallery,
          canUseCountdown: plan.entitlements.can_use_countdown,
          canUseMaps: plan.entitlements.can_use_maps,
          canExportVideo: plan.entitlements.can_export_video,
          isActive: true,
          grantedAt: now,
        };

        set({
          orders: state.orders.map((o) =>
            o.id === order.id
              ? { ...o, status: 'paid', razorpayPaymentId, method, paidAt: now }
              : o,
          ),
          invitations: state.invitations.map((inv) =>
            inv.id === order.invitationId
              ? {
                  ...inv,
                  status: inv.status === 'published' ? 'published' : 'purchased',
                  isLockedTemplateVersion: true,
                }
              : inv,
          ),
          entitlements: [
            ...state.entitlements.filter((e) => e.invitationId !== order.invitationId),
            entitlement,
          ],
        });

        return entitlement;
      },

      markOrderFailedOrCancelled: (orderId, status) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId && o.status === 'pending' ? { ...o, status } : o,
          ),
        })),

      refundOrder: (orderId) =>
        set((state) => ({
          orders: state.orders.map((o) => (o.id === orderId ? { ...o, status: 'refunded' } : o)),
          entitlements: state.entitlements.map((e) =>
            e.orderId === orderId ? { ...e, isActive: false, revokedAt: new Date().toISOString() } : e,
          ),
        })),

      recordWebhookEvent: (eventId, orderId, type) => {
        const state = get();
        if (state.processedWebhookEvents.some((e) => e.eventId === eventId)) {
          return false; // Duplicate ignored
        }
        set({
          processedWebhookEvents: [
            ...state.processedWebhookEvents,
            { eventId, orderId, type, processedAt: new Date().toISOString() },
          ],
        });
        return true;
      },

      recordDownload: (invitationId, format, dimension) =>
        set((state) => {
          const inv = state.invitations.find((i) => i.id === invitationId);
          if (!state.currentUser || !inv) return state;
          const record: DownloadRecord = {
            id: generateId('dl'),
            userId: state.currentUser.id,
            invitationId,
            invitationTitle: inv.title,
            format,
            dimension,
            createdAt: new Date().toISOString(),
          };
          return { downloads: [record, ...state.downloads] };
        }),

      publishInvitationWebsite: ({ invitationId, customSlug, password, allowRsvp, allowMusic }) => {
        const state = get();
        const inv = state.invitations.find((i) => i.id === invitationId);
        const ent = state.entitlements.find((e) => e.invitationId === invitationId && e.isActive);
        if (!inv || !ent?.canPublishWebsite || !state.currentUser) return null;

        const existing = state.publishedInvitations.find((p) => p.invitationId === invitationId);
        const slug = existing?.slug ?? (customSlug ? generateSlug(customSlug) : generateSlug(inv.fieldValues.primaryNames));
        const now = new Date().toISOString();

        const record: PublishedInvitation = {
          id: existing?.id ?? generateId('pub'),
          invitationId: inv.id,
          userId: state.currentUser.id,
          slug,
          isPublished: true,
          password: password ?? null,
          allowRsvp,
          allowMusic,
          viewCount: existing?.viewCount ?? 0,
          publishedAt: now,
          templateSlug: inv.templateSlug,
          fieldValues: inv.fieldValues,
          styleOverrides: inv.styleOverrides,
          scheduleItems: inv.scheduleItems,
          galleryImages: inv.galleryImages,
        };

        set({
          publishedInvitations: existing
            ? state.publishedInvitations.map((p) => (p.id === existing.id ? record : p))
            : [record, ...state.publishedInvitations],
          invitations: state.invitations.map((i) =>
            i.id === invitationId ? { ...i, status: 'published' } : i,
          ),
        });
        return record;
      },

      togglePublishStatus: (publishedId, isPublished) =>
        set((state) => ({
          publishedInvitations: state.publishedInvitations.map((p) =>
            p.id === publishedId ? { ...p, isPublished } : p,
          ),
        })),

      incrementPublishedViews: (slug) =>
        set((state) => ({
          publishedInvitations: state.publishedInvitations.map((p) =>
            p.slug === slug ? { ...p, viewCount: p.viewCount + 1 } : p,
          ),
        })),

      submitRsvp: (params) => {
        const state = get();
        const pub = state.publishedInvitations.find((p) => p.slug === params.slug && p.isPublished && p.allowRsvp);
        if (!pub) return null;

        const response: RsvpResponse = {
          id: generateId('rsvp'),
          publishedInvitationId: pub.id,
          invitationId: pub.invitationId,
          guestName: sanitizeText(params.guestName, 120),
          guestPhone: params.guestPhone ? sanitizeText(params.guestPhone, 24) : undefined,
          guestEmail: params.guestEmail ? sanitizeText(params.guestEmail, 160) : undefined,
          attendanceStatus: params.attendanceStatus,
          guestCount: Math.min(20, Math.max(1, params.guestCount)),
          dietaryNote: params.dietaryNote ? sanitizeText(params.dietaryNote, 200) : undefined,
          message: params.message ? sanitizeText(params.message, 500) : undefined,
          createdAt: new Date().toISOString(),
        };
        set({ rsvps: [response, ...state.rsvps] });
        return response;
      },

      deleteRsvp: (rsvpId) =>
        set((state) => ({ rsvps: state.rsvps.filter((r) => r.id !== rsvpId) })),

      adminUpdatePlan: (planId, patch) =>
        set((state) => ({
          plans: state.plans.map((p) => (p.id === planId ? { ...p, ...patch } : p)),
        })),

      adminToggleTemplatePublish: (templateId) =>
        set((state) => ({
          templates: state.templates.map((t) =>
            t.id === templateId ? { ...t, isPublished: !t.isPublished } : t,
          ),
        })),

      adminUpdateTemplate: (templateId, patch) =>
        set((state) => ({
          templates: state.templates.map((t) =>
            t.id === templateId
              ? { ...t, ...patch, versionNumber: t.versionNumber + 1 }
              : t,
          ),
        })),

      adminCreateCategory: (category) =>
        set((state) => ({
          categories: [...state.categories, { ...category, id: generateId('cat') }],
        })),

      adminToggleCategory: (categoryId) =>
        set((state) => ({
          categories: state.categories.map((c) =>
            c.id === categoryId ? { ...c, isActive: !c.isActive } : c,
          ),
        })),
    }),
    {
      name: 'invitecraft_state_v1',
    },
  ),
);
