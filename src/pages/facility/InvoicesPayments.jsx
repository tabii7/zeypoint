import React, { useState, useEffect } from 'react';
import { api } from '@/api/apiClient';
import { useFacility, notFictional } from '@/components/zeypoint/FacilityProvider';
import { Page, PageHeader, Card, LoadingState, EmptyState, StatusBadge, StatCard } from '@/components/zeypoint/FacilityShell';
import { useToast } from '@/components/ui/use-toast';
import { Receipt, AlertCircle, CreditCard, Download } from 'lucide-react';

const daysAgo = (d) => {
  if (!d) return 0;
  return Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
};

export default function InvoicesPayments() {
  const { toast } = useToast();
  const { facility } = useFacility();
  const [invoices, setInvoices] = useState([]);
  const [lineItems, setLineItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openInv, setOpenInv] = useState(null);
  const [paymentConnected] = useState(false);

  useEffect(() => {
    if (!facility) return;
    (async () => {
      try {
        const inv = await api.entities.FacilityInvoice.filter({ organization_id: facility.id }, '-issued_at').catch(() => []);
        const real = (inv || []).filter(notFictional);
        setInvoices(real);
        if (real.length) {
          const items = await Promise.all(real.map((i) => api.entities.InvoiceLineItem.filter({ invoice_id: i.id }).catch(() => [])));
          setLineItems(items.flat());
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [facility]);

  const outstanding = invoices.filter((i) => ['issued', 'partially_paid', 'past_due'].includes(i.status));
  const totalOutstanding = outstanding.reduce((s, i) => s + ((i.total || 0) - (i.amount_paid || 0)), 0);
  const totalPaid = invoices.reduce((s, i) => s + (i.amount_paid || 0), 0);
  const pastDue = invoices.filter((i) => i.status === 'past_due' || (i.status === 'issued' && daysAgo(i.due_date || i.issued_at) > 0)).length;

  const dispute = async (inv) => {
    const reason = prompt('Reason for disputing this invoice?');
    if (!reason) return;
    try {
      await api.entities.FacilityInvoice.update(inv.id, { status: 'disputed' });
      await api.entities.Dispute.create({ related_type: 'facility_invoice', related_id: inv.id, raised_by: facility.id, raised_by_name: facility.display_name || facility.organization_name, raised_by_role: 'facility', raised_at: new Date().toISOString(), category: 'invoice', description: reason, status: 'open' });
      setInvoices((p) => p.map((x) => (x.id === inv.id ? { ...x, status: 'disputed' } : x)));
      toast({ title: 'Invoice disputed', description: 'A finance review has been opened.' });
    } catch (e) {
      toast({ title: 'Could not dispute', description: e.message, variant: 'destructive' });
    }
  };

  if (loading) return <Page><LoadingState label="Loading invoices…" /></Page>;

  return (
    <Page max="max-w-5xl">
      <PageHeader title="Invoices & Payments" subtitle="Facility invoices and payment status." />

      {!paymentConnected && (
        <div className="mb-5 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-[#B45309] flex items-start gap-2">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Payment integration not connected</p>
            <p className="text-amber-700">Invoice totals reflect approved timesheets. Payouts and Instant Pay are disabled and labeled "Requires payment setup" until a marketplace payout provider is connected and tested.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3 mb-5">
        <StatCard icon={Receipt} label="Outstanding" value={`$${totalOutstanding.toFixed(0)}`} color="orange" />
        <StatCard icon={CreditCard} label="Paid" value={`$${totalPaid.toFixed(0)}`} color="green" />
        <StatCard icon={AlertCircle} label="Past Due" value={pastDue} color="red" />
      </div>

      {invoices.length === 0 ? (
        <EmptyState icon={Receipt} title="No invoices yet" message="Invoices are generated after approved timesheets. Post and complete shifts to see billing here." />
      ) : (
        <div className="space-y-3">
          {invoices.map((inv) => {
            const items = lineItems.filter((l) => l.invoice_id === inv.id);
            const aging = daysAgo(inv.due_date || inv.issued_at);
            return (
              <Card key={inv.id}>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="font-bold text-[#172033]">{inv.period_start} → {inv.period_end}</p>
                    <p className="text-xs text-[#667085] mt-0.5">Issued {inv.issued_at ? new Date(inv.issued_at).toLocaleDateString() : '—'} · Due {inv.due_date || '—'}{aging > 0 && inv.status === 'issued' ? ` · ${aging}d overdue` : ''}</p>
                  </div>
                  <StatusBadge status={inv.status} />
                </div>
                <div className="grid grid-cols-3 gap-2 py-3 border-t border-[#E6E8EF]">
                  <div className="text-center"><p className="text-[10px] text-[#667085]">Subtotal</p><p className="text-sm font-bold text-[#172033]">${(inv.subtotal || 0).toFixed(0)}</p></div>
                  <div className="text-center"><p className="text-[10px] text-[#667085]">Platform fee</p><p className="text-sm font-bold text-[#172033]">${(inv.platform_fee || 0).toFixed(0)}</p></div>
                  <div className="text-center"><p className="text-[10px] text-[#667085]">Total</p><p className="text-sm font-bold text-[#2E1A47]">${(inv.total || 0).toFixed(0)}</p></div>
                </div>
                {openInv === inv.id && items.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {items.map((l) => (
                      <div key={l.id} className="flex justify-between text-xs text-[#667085] px-2">
                        <span>{l.caregiver_name} · {l.description} · {l.quantity_hours}h</span>
                        <span className="font-semibold text-[#172033]">${l.line_total?.toFixed(0)}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 pt-2 border-t border-[#E6E8EF]">
                  <button onClick={() => setOpenInv(openInv === inv.id ? null : inv.id)} className="px-3 py-1.5 rounded-lg bg-[#2E1A47]/10 text-[#2E1A47] text-xs font-semibold">{openInv === inv.id ? 'Hide' : 'View'} line items</button>
                  <button onClick={() => toast({ title: 'Download unavailable', description: 'PDF download requires document generation setup.' })} className="px-3 py-1.5 rounded-lg bg-white border border-[#E6E8EF] text-[#667085] text-xs font-semibold flex items-center gap-1"><Download className="w-3.5 h-3.5" /> PDF</button>
                  {['issued', 'partially_paid', 'past_due'].includes(inv.status) && (
                    <button onClick={() => dispute(inv)} className="px-3 py-1.5 rounded-lg bg-red-50 text-[#D93045] text-xs font-semibold ml-auto">Dispute</button>
                  )}
                  <button disabled className="px-3 py-1.5 rounded-lg bg-gray-100 text-gray-400 text-xs font-semibold cursor-not-allowed" title="Requires payment setup">Pay now</button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </Page>
  );
}