import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Users, IndianRupee, Layers, CreditCard, RefreshCw, Plus } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui/Button';
import { Badge, Card, Input, Label } from '@/components/ui/Primitives';
import { toast } from '@/stores/toastStore';
import { formatPrice, formatShortDate, cn } from '@/utils';

type AdminTab = 'overview' | 'templates' | 'categories' | 'plans' | 'orders' | 'users';

export function AdminPage() {
  const navigate = useNavigate();
  const currentUser = useAppStore((s) => s.currentUser);
  const templates = useAppStore((s) => s.templates);
  const categories = useAppStore((s) => s.categories);
  const plans = useAppStore((s) => s.plans);
  const orders = useAppStore((s) => s.orders);
  const users = useAppStore((s) => s.users);

  const adminToggleTemplatePublish = useAppStore((s) => s.adminToggleTemplatePublish);
  const adminUpdatePlan = useAppStore((s) => s.adminUpdatePlan);
  const adminCreateCategory = useAppStore((s) => s.adminCreateCategory);
  const adminToggleCategory = useAppStore((s) => s.adminToggleCategory);
  const refundOrder = useAppStore((s) => s.refundOrder);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-gold-600" />
        <h1 className="mt-3 font-display text-3xl text-forest">Admin Access Required</h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          This console is role-protected and enforces server-side authorization in production via <code>public.is_admin()</code>.
        </p>
        <Button className="mt-6" onClick={() => navigate('/login', { state: { from: '/admin' } })}>
          Sign In as Admin
        </Button>
      </div>
    );
  }

  const paidOrders = orders.filter((o) => o.status === 'paid');
  const failedOrders = orders.filter((o) => o.status === 'failed' || o.status === 'cancelled');
  const refundedOrders = orders.filter((o) => o.status === 'refunded');
  const revenuePaise = paidOrders.reduce((s, o) => s + o.amountPaise, 0);
  const refundedPaise = refundedOrders.reduce((s, o) => s + o.amountPaise, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="gold"><ShieldCheck className="h-3.5 w-3.5" /> Admin Console</Badge>
          <h1 className="mt-2 font-display text-3xl font-semibold text-forest">InviteCraft Operations</h1>
          <p className="text-xs text-charcoal-muted">Live metrics computed directly from database/store records.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/dashboard')}>Customer View</Button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        {(['overview', 'templates', 'categories', 'plans', 'orders', 'users'] as AdminTab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'rounded-full border px-4 py-2 text-xs font-semibold capitalize transition-colors shrink-0',
              tab === t ? 'border-forest bg-forest text-ivory' : 'border-ivory-300 bg-white text-charcoal-muted hover:text-forest',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="p-5">
                <div className="flex items-center justify-between text-charcoal-muted"><span className="text-xs uppercase">Users</span><Users className="h-4 w-4" /></div>
                <p className="mt-2 font-display text-3xl font-semibold text-forest">{users.length}</p>
              </Card>
              <Card className="p-5">
                <div className="flex items-center justify-between text-charcoal-muted"><span className="text-xs uppercase">Net Revenue</span><IndianRupee className="h-4 w-4" /></div>
                <p className="mt-2 font-display text-3xl font-semibold text-emerald-700">{formatPrice(revenuePaise)}</p>
                <p className="text-xs text-charcoal-subtle">Refunded: {formatPrice(refundedPaise)}</p>
              </Card>
              <Card className="p-5">
                <div className="flex items-center justify-between text-charcoal-muted"><span className="text-xs uppercase">Paid / Failed</span><CreditCard className="h-4 w-4" /></div>
                <p className="mt-2 font-display text-3xl font-semibold text-forest">{paidOrders.length} <span className="text-lg text-red-700">/ {failedOrders.length}</span></p>
              </Card>
              <Card className="p-5">
                <div className="flex items-center justify-between text-charcoal-muted"><span className="text-xs uppercase">Published Templates</span><Layers className="h-4 w-4" /></div>
                <p className="mt-2 font-display text-3xl font-semibold text-forest">{templates.filter((t) => t.isPublished).length} / {templates.length}</p>
              </Card>
            </div>

            <Card className="p-6">
              <h2 className="font-display text-xl font-semibold text-forest">Recent Orders</h2>
              {orders.length === 0 ? (
                <p className="mt-3 text-sm text-charcoal-muted">No orders recorded yet.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-ivory-200 text-xs uppercase text-charcoal-muted">
                      <tr><th className="py-2 pr-4">Order</th><th className="py-2 pr-4">Invitation</th><th className="py-2 pr-4">Amount</th><th className="py-2">Status</th></tr>
                    </thead>
                    <tbody className="divide-y divide-ivory-200">
                      {orders.slice(0, 8).map((o) => (
                        <tr key={o.id}>
                          <td className="py-2.5 pr-4 font-mono text-xs">{o.orderNumber}</td>
                          <td className="py-2.5 pr-4">{o.invitationTitle}</td>
                          <td className="py-2.5 pr-4 font-semibold">{formatPrice(o.amountPaise, o.currency)}</td>
                          <td className="py-2.5"><Badge variant={o.status === 'paid' ? 'success' : o.status === 'refunded' ? 'warning' : 'danger'}>{o.status}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        )}

        {tab === 'templates' && (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ivory-200 bg-ivory-50 text-xs uppercase text-charcoal-muted">
                <tr>
                  <th className="px-4 py-3">Template</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Version</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-200">
                {templates.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3 font-semibold text-forest">{t.name}</td>
                    <td className="px-4 py-3 text-xs text-charcoal-muted">{t.categoryName}</td>
                    <td className="px-4 py-3 font-mono text-xs">v{t.versionNumber}</td>
                    <td className="px-4 py-3"><Badge variant={t.isPublished ? 'success' : 'default'}>{t.isPublished ? 'Published' : 'Hidden'}</Badge></td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => { adminToggleTemplatePublish(t.id); toast('Template visibility updated'); }}>
                        {t.isPublished ? 'Unpublish' : 'Publish'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {tab === 'categories' && (
          <div className="space-y-5">
            <Card className="p-5">
              <h2 className="font-display text-lg font-semibold text-forest">Add Category</h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input placeholder="Category name" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
                <Input placeholder="Short description" value={newCatDesc} onChange={(e) => setNewCatDesc(e.target.value)} />
                <Button
                  onClick={() => {
                    if (!newCatName.trim()) return;
                    adminCreateCategory({
                      slug: newCatName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                      name: newCatName.trim(),
                      description: newCatDesc.trim() || 'Custom celebration category',
                      icon: 'Sparkles',
                      accentColor: '#233C34',
                      sortOrder: categories.length + 1,
                      isActive: true,
                    });
                    setNewCatName('');
                    setNewCatDesc('');
                    toast('Category added', undefined, 'success');
                  }}
                >
                  <Plus className="h-4 w-4" /> Add Category
                </Button>
              </div>
            </Card>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((c) => (
                <Card key={c.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-semibold text-forest">{c.name}</p>
                    <p className="text-xs text-charcoal-muted">{c.slug}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => adminToggleCategory(c.id)}>
                    {c.isActive ? 'Disable' : 'Enable'}
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === 'plans' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {plans.map((p) => (
              <Card key={p.id} className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-semibold text-forest">{p.name}</h2>
                  <Badge variant={p.isActive && !p.isFuture ? 'success' : 'warning'}>{p.isFuture ? 'Future' : p.isActive ? 'Active' : 'Disabled'}</Badge>
                </div>
                <div>
                  <Label htmlFor={`price-${p.id}`}>Price (INR)</Label>
                  <Input
                    id={`price-${p.id}`}
                    type="number"
                    min={0}
                    defaultValue={p.pricePaise / 100}
                    onBlur={(e) => {
                      const val = Math.max(0, Math.round(Number(e.target.value) * 100));
                      adminUpdatePlan(p.id, { pricePaise: val });
                      toast(`${p.name} price updated`, formatPrice(val), 'success');
                    }}
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => adminUpdatePlan(p.id, { isActive: !p.isActive, isFuture: false })}
                >
                  {p.isActive ? 'Disable Plan Sales' : 'Enable Plan Sales'}
                </Button>
              </Card>
            ))}
          </div>
        )}

        {tab === 'orders' && (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ivory-200 bg-ivory-50 text-xs uppercase text-charcoal-muted">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Invitation</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-200">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-mono text-xs">{o.orderNumber}</td>
                    <td className="px-4 py-3">{o.invitationTitle}</td>
                    <td className="px-4 py-3">{o.planName}</td>
                    <td className="px-4 py-3 font-semibold">{formatPrice(o.amountPaise, o.currency)}</td>
                    <td className="px-4 py-3"><Badge variant={o.status === 'paid' ? 'success' : o.status === 'refunded' ? 'warning' : 'danger'}>{o.status}</Badge></td>
                    <td className="px-4 py-3 text-right">
                      {o.status === 'paid' && (
                        <Button size="sm" variant="outline" onClick={() => { refundOrder(o.id); toast('Order refunded & entitlement revoked', undefined, 'warning'); }}>
                          <RefreshCw className="h-3.5 w-3.5" /> Refund
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {tab === 'users' && (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ivory-200 bg-ivory-50 text-xs uppercase text-charcoal-muted">
                <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Joined</th></tr>
              </thead>
              <tbody className="divide-y divide-ivory-200">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-semibold text-forest">{u.fullName}</td>
                    <td className="px-4 py-3 text-charcoal-muted">{u.email}</td>
                    <td className="px-4 py-3"><Badge variant={u.role === 'admin' ? 'gold' : 'default'}>{u.role}</Badge></td>
                    <td className="px-4 py-3 text-xs text-charcoal-muted">{formatShortDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </div>
  );
}
