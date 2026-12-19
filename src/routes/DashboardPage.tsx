import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Copy,
  Download,
  ExternalLink,
  FileEdit,
  Globe,
  Heart,
  LogOut,
  Receipt,
  Settings,
  Trash2,
  Users,
  Share2,
  Lock,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { InvitationArtwork } from '@/features/templates/InvitationArtwork';
import { TemplateCard } from '@/features/templates/TemplateCard';
import { Button } from '@/components/ui/Button';
import { Badge, Card, EmptyState, Input, Label } from '@/components/ui/Primitives';
import { Modal } from '@/components/ui/Modal';
import { toast } from '@/stores/toastStore';
import { supabase, isSupabaseConfigured } from '@/services/supabase';
import { buildWhatsAppShareUrl, formatPrice, formatShortDate, cn } from '@/utils';
import type { Order } from '@/types';

type DashTab = 'invitations' | 'purchased' | 'websites' | 'favorites' | 'downloads' | 'payments' | 'rsvps' | 'settings';

export function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const currentUser = useAppStore((s) => s.currentUser);
  const templates = useAppStore((s) => s.templates);
  const invitations = useAppStore((s) => s.invitations);
  const favorites = useAppStore((s) => s.favorites);
  const orders = useAppStore((s) => s.orders);
  const publishedInvitations = useAppStore((s) => s.publishedInvitations);
  const rsvps = useAppStore((s) => s.rsvps);
  const downloads = useAppStore((s) => s.downloads);
  const entitlements = useAppStore((s) => s.entitlements);

  const duplicateInvitation = useAppStore((s) => s.duplicateInvitation);
  const deleteInvitation = useAppStore((s) => s.deleteInvitation);
  const publishInvitationWebsite = useAppStore((s) => s.publishInvitationWebsite);
  const togglePublishStatus = useAppStore((s) => s.togglePublishStatus);
  const deleteRsvp = useAppStore((s) => s.deleteRsvp);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const signOut = useAppStore((s) => s.signOut);
  const deleteCurrentAccountData = useAppStore((s) => s.deleteCurrentAccountData);

  const initialTab = (searchParams.get('tab') as DashTab) ?? 'invitations';
  const [tab, setTab] = useState<DashTab>(initialTab);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [publishPassword, setPublishPassword] = useState('');
  const [fullNameInput, setFullNameInput] = useState(currentUser?.fullName ?? '');
  const [phoneInput, setPhoneInput] = useState(currentUser?.phone ?? '');

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-forest">Sign In Required</h1>
        <p className="mt-2 text-sm text-charcoal-muted">Please log in to view your saved invitations, purchases, and RSVPs.</p>
        <Button className="mt-6" onClick={() => navigate('/login', { state: { from: '/dashboard' } })}>Go to Login</Button>
      </div>
    );
  }

  const myInvitations = invitations.filter((i) => i.userId === currentUser.id || i.userId === null);
  const myPurchased = myInvitations.filter((i) => entitlements.some((e) => e.invitationId === i.id && e.isActive));
  const myOrders = orders.filter((o) => o.userId === currentUser.id);
  const myPublished = publishedInvitations.filter((p) => p.userId === currentUser.id);
  const myInvIds = new Set(myInvitations.map((i) => i.id));
  const myRsvps = rsvps.filter((r) => myInvIds.has(r.invitationId));
  const myDownloads = downloads.filter((d) => d.userId === currentUser.id);
  const favTemplates = templates.filter((t) => favorites.includes(t.id));

  const attendingGuests = myRsvps
    .filter((r) => r.attendanceStatus === 'attending')
    .reduce((sum, r) => sum + r.guestCount, 0);

  const selectTab = (t: DashTab) => {
    setTab(t);
    setSearchParams({ tab: t });
  };

  const tabs: Array<{ id: DashTab; label: string; count?: number }> = [
    { id: 'invitations', label: 'My Invitations', count: myInvitations.length },
    { id: 'purchased', label: 'Purchased', count: myPurchased.length },
    { id: 'websites', label: 'Websites', count: myPublished.length },
    { id: 'rsvps', label: 'RSVPs', count: myRsvps.length },
    { id: 'favorites', label: 'Favorites', count: favTemplates.length },
    { id: 'downloads', label: 'Downloads', count: myDownloads.length },
    { id: 'payments', label: 'Payments', count: myOrders.length },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-700">Customer Dashboard</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-forest">Hello, {currentUser.fullName}</h1>
          <p className="text-sm text-charcoal-muted">{currentUser.email}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="primary" size="sm" onClick={() => navigate('/templates')}>
            <Sparkles className="h-4 w-4" /> New Invitation
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              if (isSupabaseConfigured && supabase) {
                await supabase.auth.signOut();
              }
              signOut();
              navigate('/');
            }}
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => selectTab(item.id)}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors',
              tab === item.id
                ? 'border-forest bg-forest text-ivory'
                : 'border-ivory-300 bg-white text-charcoal-muted hover:text-forest',
            )}
          >
            {item.label}
            {typeof item.count === 'number' && (
              <span className={cn('rounded-full px-1.5 py-0.5 text-[10px]', tab === item.id ? 'bg-white/20 text-ivory' : 'bg-ivory-200 text-forest')}>
                {item.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {/* MY INVITATIONS & PURCHASED */}
        {(tab === 'invitations' || tab === 'purchased') && (() => {
          const list = tab === 'purchased' ? myPurchased : myInvitations;
          if (list.length === 0) {
            return (
              <EmptyState
                icon={<FileEdit className="h-6 w-6" />}
                title={tab === 'purchased' ? 'No purchased invitations yet' : 'No invitations yet'}
                description="Choose an original design, personalize your details, and unlock HD export or a mobile website."
                action={<Button onClick={() => navigate('/templates')}>Explore Templates</Button>}
              />
            );
          }

          return (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((inv) => {
                const tpl = templates.find((t) => t.slug === inv.templateSlug);
                const ent = entitlements.find((e) => e.invitationId === inv.id && e.isActive);
                return (
                  <Card key={inv.id} className="overflow-hidden flex flex-col">
                    <div className="bg-ivory-200/70 p-4">
                      <div className="mx-auto max-w-[180px]">
                        {tpl && (
                          <InvitationArtwork
                            template={tpl}
                            values={inv.fieldValues}
                            overrides={inv.styleOverrides}
                            dimension={inv.dimension}
                            watermark={!ent?.canRemoveWatermark}
                            className="rounded-lg"
                          />
                        )}
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-lg font-semibold text-forest">{inv.title}</h3>
                          <p className="text-xs text-charcoal-muted">Edited {formatShortDate(inv.updatedAt)}</p>
                        </div>
                        <Badge variant={ent ? 'success' : 'warning'}>{ent ? ent.planCode.toUpperCase() : 'DRAFT'}</Badge>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-ivory-200">
                        <Button size="sm" variant="primary" className="flex-1" onClick={() => navigate(`/editor/draft/${inv.id}`)}>
                          Edit / Export
                        </Button>
                        {!ent && (
                          <Button size="sm" variant="gold" onClick={() => navigate(`/checkout/${inv.id}`)}>
                            Unlock
                          </Button>
                        )}
                        <Button size="icon" variant="outline" aria-label="Duplicate invitation" onClick={() => { duplicateInvitation(inv.id); toast('Invitation duplicated'); }}>
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" aria-label="Delete invitation" onClick={() => { deleteInvitation(inv.id); toast('Invitation deleted'); }}>
                          <Trash2 className="h-4 w-4 text-red-700" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          );
        })()}

        {/* PUBLISHED WEBSITES */}
        {tab === 'websites' && (
          <div className="space-y-6">
            <Card className="p-5">
              <h2 className="font-display text-xl font-semibold text-forest">Publish a Premium Invitation Website</h2>
              <p className="mt-1 text-xs text-charcoal-muted">
                Every Premium invitation can launch a private `/i/slug` mobile website with countdown, schedule, gallery, Maps directions, and RSVP form.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {myInvitations.map((inv) => {
                  const ent = entitlements.find((e) => e.invitationId === inv.id && e.isActive);
                  const pub = myPublished.find((p) => p.invitationId === inv.id);
                  return (
                    <div key={inv.id} className="rounded-2xl border border-ivory-300 bg-ivory/60 p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-sm text-forest">{inv.title}</h3>
                        <Badge variant={pub?.isPublished ? 'success' : ent?.canPublishWebsite ? 'gold' : 'default'}>
                          {pub?.isPublished ? 'LIVE' : ent?.canPublishWebsite ? 'READY' : 'LOCKED'}
                        </Badge>
                      </div>

                      {!ent?.canPublishWebsite ? (
                        <Button size="sm" variant="gold" className="w-full" onClick={() => navigate(`/checkout/${inv.id}`)}>
                          <Lock className="h-3.5 w-3.5" /> Upgrade to Premium (₹299)
                        </Button>
                      ) : pub ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between rounded-xl bg-white border border-ivory-300 px-3 py-2 text-xs">
                            <span className="truncate font-mono text-forest">/i/{pub.slug}</span>
                            <Link to={`/i/${pub.slug}`} target="_blank" className="text-gold-700 hover:underline shrink-0 ml-2 inline-flex items-center gap-1">
                              Open <ExternalLink className="h-3 w-3" />
                            </Link>
                          </div>
                          <p className="text-[11px] text-charcoal-muted">{pub.viewCount} views · {pub.password ? 'Password protected' : 'Link access'}</p>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1"
                              onClick={() => togglePublishStatus(pub.id, !pub.isPublished)}
                            >
                              {pub.isPublished ? 'Unpublish' : 'Re-publish'}
                            </Button>
                            <a
                              href={buildWhatsAppShareUrl(`You're warmly invited to ${inv.fieldValues.primaryNames}! View details & RSVP:`, `${window.location.origin}/i/${pub.slug}`)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full bg-emerald-700 px-3.5 text-xs font-medium text-white hover:bg-emerald-800"
                            >
                              <Share2 className="h-3.5 w-3.5" /> WhatsApp
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <Input
                            placeholder="Optional passcode"
                            value={publishPassword}
                            onChange={(e) => setPublishPassword(e.target.value)}
                          />
                          <Button
                            size="sm"
                            variant="primary"
                            className="w-full"
                            onClick={() => {
                              const created = publishInvitationWebsite({
                                invitationId: inv.id,
                                password: publishPassword.trim() || null,
                                allowRsvp: true,
                                allowMusic: true,
                              });
                              if (created) {
                                setPublishPassword('');
                                toast('Website published!', `/i/${created.slug} is now live.`, 'success');
                              }
                            }}
                          >
                            <Globe className="h-3.5 w-3.5" /> Publish Now
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {/* RSVPs */}
        {tab === 'rsvps' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Card className="p-4"><p className="text-xs text-charcoal-muted uppercase">Total Responses</p><p className="mt-1 font-display text-3xl text-forest">{myRsvps.length}</p></Card>
              <Card className="p-4"><p className="text-xs text-charcoal-muted uppercase">Confirmed Guests</p><p className="mt-1 font-display text-3xl text-emerald-700">{attendingGuests}</p></Card>
              <Card className="p-4"><p className="text-xs text-charcoal-muted uppercase">Declined / Maybe</p><p className="mt-1 font-display text-3xl text-gold-700">{myRsvps.filter((r) => r.attendanceStatus !== 'attending').length}</p></Card>
            </div>

            {myRsvps.length === 0 ? (
              <EmptyState icon={<Users className="h-6 w-6" />} title="No RSVP responses yet" description="Publish your Premium invitation website and share the link so guests can confirm attendance." />
            ) : (
              <Card className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-ivory-200 bg-ivory-50 text-xs uppercase text-charcoal-muted">
                    <tr>
                      <th className="px-4 py-3">Guest</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Count</th>
                      <th className="px-4 py-3">Note / Message</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-200">
                    {myRsvps.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-forest">{r.guestName}</p>
                          <p className="text-xs text-charcoal-muted">{r.guestPhone || r.guestEmail || '—'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={r.attendanceStatus === 'attending' ? 'success' : r.attendanceStatus === 'maybe' ? 'warning' : 'danger'}>
                            {r.attendanceStatus}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-medium">{r.guestCount}</td>
                        <td className="px-4 py-3 text-xs text-charcoal-muted max-w-xs">{r.message || r.dietaryNote || '—'}</td>
                        <td className="px-4 py-3 text-right">
                          <button type="button" onClick={() => deleteRsvp(r.id)} aria-label={`Delete RSVP from ${r.guestName}`} className="text-charcoal-subtle hover:text-red-700">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}
          </div>
        )}

        {/* FAVORITES */}
        {tab === 'favorites' && (
          favTemplates.length === 0 ? (
            <EmptyState icon={<Heart className="h-6 w-6" />} title="No saved favorites" description="Tap the heart icon on any template to shortlist it here." action={<Button onClick={() => navigate('/templates')}>Browse Gallery</Button>} />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {favTemplates.map((tpl) => <TemplateCard key={tpl.id} template={tpl} />)}
            </div>
          )
        )}

        {/* DOWNLOADS */}
        {tab === 'downloads' && (
          myDownloads.length === 0 ? (
            <EmptyState icon={<Download className="h-6 w-6" />} title="No HD downloads recorded yet" description="Exported watermark-free PNG and JPG downloads appear here." />
          ) : (
            <Card className="divide-y divide-ivory-200">
              {myDownloads.map((d) => (
                <div key={d.id} className="flex items-center justify-between p-4 text-sm">
                  <div>
                    <p className="font-semibold text-forest">{d.invitationTitle}</p>
                    <p className="text-xs text-charcoal-muted">{d.dimension} px · {d.format.toUpperCase()} · {formatShortDate(d.createdAt)}</p>
                  </div>
                  <Badge variant="success"><CheckCircle2 className="h-3 w-3" /> HD</Badge>
                </div>
              ))}
            </Card>
          )
        )}

        {/* PAYMENTS */}
        {tab === 'payments' && (
          myOrders.length === 0 ? (
            <EmptyState icon={<Receipt className="h-6 w-6" />} title="No payment history yet" description="Completed, failed, and refunded Razorpay orders will be listed here." />
          ) : (
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ivory-200 bg-ivory-50 text-xs uppercase text-charcoal-muted">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Invitation</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-200">
                  {myOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-3 font-mono text-xs">{o.orderNumber}</td>
                      <td className="px-4 py-3 font-medium text-forest">{o.invitationTitle}</td>
                      <td className="px-4 py-3">{o.planName}</td>
                      <td className="px-4 py-3 font-semibold">{formatPrice(o.amountPaise, o.currency)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={o.status === 'paid' ? 'success' : o.status === 'refunded' ? 'warning' : 'danger'}>{o.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="ghost" onClick={() => setReceiptOrder(o)}>View</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )
        )}

        {/* SETTINGS */}
        {tab === 'settings' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-6 space-y-4">
              <div className="flex items-center gap-2"><Settings className="h-5 w-5 text-forest" /><h2 className="font-display text-xl font-semibold text-forest">Profile Settings</h2></div>
              <div>
                <Label htmlFor="prof-name">Full Name</Label>
                <Input id="prof-name" value={fullNameInput} onChange={(e) => setFullNameInput(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="prof-phone">Phone (Optional)</Label>
                <Input id="prof-phone" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} placeholder="+91 98000 00000" />
              </div>
              <Button onClick={() => { updateProfile({ fullName: fullNameInput.trim(), phone: phoneInput.trim() }); toast('Profile updated', undefined, 'success'); }}>
                Save Changes
              </Button>
            </Card>

            <Card className="border-red-200 bg-red-50/40 p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-red-900">Delete Account &amp; Personal Data</h2>
              <p className="text-xs leading-relaxed text-red-800">
                Permanently removes your profile, drafts, uploaded images, published invitation websites, and RSVP responses.
              </p>
              <Button
                variant="danger"
                onClick={() => {
                  deleteCurrentAccountData();
                  toast('Account data deleted', undefined, 'success');
                  navigate('/');
                }}
              >
                <Trash2 className="h-4 w-4" /> Permanently Delete My Data
              </Button>
            </Card>
          </div>
        )}
      </div>

      {/* Receipt modal */}
      <Modal open={Boolean(receiptOrder)} onClose={() => setReceiptOrder(null)} title="Payment Receipt" size="sm">
        {receiptOrder && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-charcoal-muted">Order Number</span><span className="font-mono font-semibold">{receiptOrder.orderNumber}</span></div>
            <div className="flex justify-between"><span className="text-charcoal-muted">Razorpay Order</span><span className="font-mono text-xs">{receiptOrder.razorpayOrderId}</span></div>
            <div className="flex justify-between"><span className="text-charcoal-muted">Payment ID</span><span className="font-mono text-xs">{receiptOrder.razorpayPaymentId || '—'}</span></div>
            <div className="flex justify-between"><span className="text-charcoal-muted">Plan</span><span>{receiptOrder.planName}</span></div>
            <div className="flex justify-between"><span className="text-charcoal-muted">Amount</span><span className="font-semibold text-forest">{formatPrice(receiptOrder.amountPaise, receiptOrder.currency)}</span></div>
            <div className="flex justify-between"><span className="text-charcoal-muted">Status</span><span className="uppercase font-semibold">{receiptOrder.status}</span></div>
            <div className="flex justify-between"><span className="text-charcoal-muted">Date</span><span>{formatShortDate(receiptOrder.createdAt)}</span></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
