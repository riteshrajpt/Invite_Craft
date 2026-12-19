import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ORIGINAL_TEMPLATES } from '@/data/templates';
import { INITIAL_CATEGORIES, INITIAL_PLANS } from '@/data/categoriesAndPlans';
import { useAppStore } from '@/stores/appStore';
import { useEditorStore } from '@/stores/editorStore';
import { InvitationArtwork } from '@/features/templates/InvitationArtwork';
import { HomePage } from '@/routes/HomePage';
import { TemplatesPage } from '@/routes/TemplatesPage';
import { GlobalLoaderOverlay } from '@/components/ui/LuxuryLoader';
import { useLoadingStore } from '@/stores/loadingStore';
import { isSafeHttpUrl, generateSlug, sanitizeText, formatPrice } from '@/utils';

describe('InviteCraft Catalog Integrity', () => {
  it('provides 12 distinct original templates covering required occasions', () => {
    expect(ORIGINAL_TEMPLATES).toHaveLength(12);
    const slugs = new Set(ORIGINAL_TEMPLATES.map((t) => t.slug));
    expect(slugs.size).toBe(12);

    const byCategory = ORIGINAL_TEMPLATES.reduce<Record<string, number>>((acc, t) => {
      acc[t.categorySlug] = (acc[t.categorySlug] ?? 0) + 1;
      return acc;
    }, {});

    expect(byCategory.wedding).toBe(3);
    expect(byCategory.birthday).toBe(2);
    expect(byCategory['kids-birthday']).toBe(1);
    expect(byCategory.engagement).toBe(1);
    expect(byCategory.anniversary).toBe(1);
    expect(byCategory['griha-pravesh']).toBe(1);
    expect(byCategory['baby-shower']).toBe(1);
    expect(byCategory.corporate).toBe(1);
    expect(byCategory['religious-events']).toBe(1);
  });

  it('includes all 15 categories and 3 plans with Ultimate disabled', () => {
    expect(INITIAL_CATEGORIES).toHaveLength(15);
    const ultimate = INITIAL_PLANS.find((p) => p.code === 'ultimate');
    expect(ultimate?.isFuture).toBe(true);
    expect(ultimate?.isActive).toBe(false);
  });

  it('renders Hindi Devanagari invitation text cleanly', () => {
    const haveli = ORIGINAL_TEMPLATES.find((t) => t.slug === 'royal-emerald-haveli')!;
    render(
      <MemoryRouter>
        <InvitationArtwork template={haveli} values={haveli.sampleDataHindi!} watermark />
      </MemoryRouter>,
    );
    expect(screen.getByText('आरव और मीरा')).toBeInTheDocument();
    expect(screen.getAllByText(/INVITECRAFT PREVIEW/i)).toHaveLength(3);
  });

  it('renders HomePage and TemplatesPage without selector snapshot loops', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    expect(screen.getByText(/Every Special Moment Deserves a Beautiful Invitation/i)).toBeInTheDocument();

    render(
      <MemoryRouter>
        <TemplatesPage />
      </MemoryRouter>,
    );
    expect(screen.getByText(/Original Digital Invitations/i)).toBeInTheDocument();
  });
});

describe('Security, Guest Draft Claiming & Payment Lifecycle', () => {
  beforeEach(() => {
    useAppStore.setState({
      currentUser: null,
      invitations: [],
      entitlements: [],
      orders: [],
      publishedInvitations: [],
      rsvps: [],
      downloads: [],
      processedWebhookEvents: [],
      plans: INITIAL_PLANS,
    });
  });

  it('claims guest drafts into authenticated account after login', () => {
    const tpl = ORIGINAL_TEMPLATES[0];
    const draft = useEditorStore.getState().loadFromTemplate(tpl, null);
    useAppStore.getState().saveInvitation(draft);
    expect(useAppStore.getState().invitations[0].userId).toBeNull();

    useAppStore.getState().signInWithProfile({
      id: 'usr_test_1',
      email: 'alice@example.com',
      fullName: 'Alice',
      role: 'customer',
      preferredLanguage: 'en',
      createdAt: new Date().toISOString(),
    });

    expect(useAppStore.getState().invitations[0].userId).toBe('usr_test_1');
  });

  it('prevents purchase of future Ultimate plan', () => {
    const tpl = ORIGINAL_TEMPLATES[0];
    const draft = useEditorStore.getState().loadFromTemplate(tpl, 'usr_test_1');
    useAppStore.getState().saveInvitation(draft);

    expect(() =>
      useAppStore.getState().createPendingOrder({
        invitationId: draft.id,
        planCode: 'ultimate',
        userId: 'usr_test_1',
      }),
    ).toThrow(/not currently available/i);
  });

  it('keeps failed/cancelled orders locked, fulfills verified orders once, ignores duplicate webhooks, and revokes on refund', () => {
    const store = useAppStore.getState();
    store.signInWithProfile({
      id: 'usr_buyer',
      email: 'buyer@example.com',
      fullName: 'Buyer',
      role: 'customer',
      preferredLanguage: 'en',
      createdAt: new Date().toISOString(),
    });

    const draft = useEditorStore.getState().loadFromTemplate(ORIGINAL_TEMPLATES[0], 'usr_buyer');
    useAppStore.getState().saveInvitation(draft);

    // Failed order stays locked
    const failedOrder = useAppStore.getState().createPendingOrder({
      invitationId: draft.id,
      planCode: 'basic',
      userId: 'usr_buyer',
    });
    useAppStore.getState().markOrderFailedOrCancelled(failedOrder.id, 'failed');
    expect(useAppStore.getState().getEntitlementForInvitation(draft.id)).toBeUndefined();

    // Valid Premium order fulfilled once
    const order = useAppStore.getState().createPendingOrder({
      invitationId: draft.id,
      planCode: 'premium',
      userId: 'usr_buyer',
    });
    expect(order.amountPaise).toBe(29900);

    // First webhook accepted, duplicate rejected
    expect(useAppStore.getState().recordWebhookEvent('evt_unique_1', order.id, 'payment.captured')).toBe(true);
    expect(useAppStore.getState().recordWebhookEvent('evt_unique_1', order.id, 'payment.captured')).toBe(false);

    const ent = useAppStore.getState().fulfillVerifiedOrder({
      orderId: order.id,
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: 'pay_test_123',
      method: 'upi',
    });
    expect(ent?.canPublishWebsite).toBe(true);
    expect(ent?.canRemoveWatermark).toBe(true);

    // Duplicate fulfillment returns same active entitlement without creating duplicates
    useAppStore.getState().fulfillVerifiedOrder({
      orderId: order.id,
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: 'pay_test_123',
      method: 'upi',
    });
    expect(useAppStore.getState().entitlements).toHaveLength(1);

    // Publish website & submit sanitized RSVP
    const pub = useAppStore.getState().publishInvitationWebsite({
      invitationId: draft.id,
      allowRsvp: true,
      allowMusic: false,
    });
    expect(pub?.isPublished).toBe(true);

    const rsvp = useAppStore.getState().submitRsvp({
      slug: pub!.slug,
      guestName: '<script>Rohan</script>',
      attendanceStatus: 'attending',
      guestCount: 3,
      message: 'Excited!',
    });
    expect(rsvp?.guestName).not.toContain('<');

    // Refund revokes entitlement
    useAppStore.getState().refundOrder(order.id);
    expect(useAppStore.getState().getEntitlementForInvitation(draft.id)).toBeUndefined();
  });

  it('validates safe URLs, generates unique slugs, sanitizes text, and formats INR prices', () => {
    expect(isSafeHttpUrl('https://maps.google.com/?q=Jaipur')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(sanitizeText('<b>Hello</b>', 50)).toBe('bHello/b');
    expect(generateSlug('Aarav & Meera')).toMatch(/^aarav-meera-/);
    expect(formatPrice(29900, 'INR')).toContain('299');
  });
});

describe('Editor Undo / Redo History', () => {
  it('supports undo and redo on field updates', () => {
    const editor = useEditorStore.getState();
    editor.loadFromTemplate(ORIGINAL_TEMPLATES[0], null);
    const original = useEditorStore.getState().fieldValues.primaryNames;

    useEditorStore.getState().updateField('primaryNames', 'Dev & Tara');
    expect(useEditorStore.getState().fieldValues.primaryNames).toBe('Dev & Tara');

    useEditorStore.getState().undo();
    expect(useEditorStore.getState().fieldValues.primaryNames).toBe(original);

    useEditorStore.getState().redo();
    expect(useEditorStore.getState().fieldValues.primaryNames).toBe('Dev & Tara');
  });

  it('shows and hides the global luxury loader overlay on actions', async () => {
    act(() => {
      useLoadingStore.getState().startAction('Rendering HD PNG…');
    });
    render(<GlobalLoaderOverlay />);
    expect(screen.getByRole('status')).toHaveTextContent('Rendering HD PNG…');

    act(() => {
      useLoadingStore.getState().stopAction();
    });
    await waitFor(() => {
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });
});
