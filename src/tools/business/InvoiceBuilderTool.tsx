import { useMemo, useState } from 'react';
import { Plus, Printer, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

interface LineItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
}

export type BusinessDocType =
  | 'INVOICE'
  | 'QUOTE'
  | 'RECEIPT'
  | 'BILL'
  | 'PURCHASE ORDER'
  | 'PROFORMA INVOICE'
  | 'CREDIT NOTE'
  | 'PACKING SLIP';

const DOC_PREFIXES: Record<BusinessDocType, string> = {
  INVOICE: 'INV-2026-001',
  QUOTE: 'QUO-2026-001',
  RECEIPT: 'REC-2026-001',
  BILL: 'BILL-2026-001',
  'PURCHASE ORDER': 'PO-2026-001',
  'PROFORMA INVOICE': 'PRO-2026-001',
  'CREDIT NOTE': 'CN-2026-001',
  'PACKING SLIP': 'PKG-2026-001',
};

export function InvoiceBuilderTool({
  defaultDocType = 'INVOICE',
}: ToolProps & { defaultDocType?: BusinessDocType }) {
  const [docType, setDocType] = useState<BusinessDocType>(defaultDocType);
  const [invoiceNo, setInvoiceNo] = useState(DOC_PREFIXES[defaultDocType]);
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [currency, setCurrency] = useState('$');
  const [fromInfo, setFromInfo] = useState('Adyber Studio LLC\n123 Market St, Suite 400\nbilling@adyber.studio');
  const [toInfo, setToInfo] = useState('Acme Corp\n456 Pine Ave\nap@acmecorp.com');
  const [items, setItems] = useState<LineItem[]>([
    { id: '1', description: 'UI/UX Design & Prototyping', qty: 12, rate: 110 },
    { id: '2', description: 'Frontend Implementation', qty: 20, rate: 125 },
  ]);
  const [taxRate, setTaxRate] = useState(0);
  const [discountPct, setDiscountPct] = useState(0);
  const [notes, setNotes] = useState('Payment due within 14 days. Thank you for your business.');

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.qty * item.rate, 0);
    const discount = subtotal * (discountPct / 100);
    const taxable = subtotal - discount;
    const tax = taxable * (taxRate / 100);
    const total = taxable + tax;
    return { subtotal, discount, tax, total };
  }, [items, taxRate, discountPct]);

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: String(Date.now()), description: 'New line item', qty: 1, rate: 100 },
    ]);
  };

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['INVOICE', 'QUOTE', 'RECEIPT', 'BILL', 'PURCHASE ORDER', 'PROFORMA INVOICE', 'CREDIT NOTE', 'PACKING SLIP'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setDocType(t);
                setInvoiceNo(DOC_PREFIXES[t]);
              }}
              className="h-7 px-2.5 rounded-lg text-[11px] font-medium border cursor-pointer"
              style={
                docType === t
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                  : { backgroundColor: 'var(--bg-card)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
              }
            >
              {t}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[13px] font-medium cursor-pointer"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
        >
          <Printer size={14} />
          <span>Print / Save PDF</span>
        </button>
      </div>

      <PanelCard className="space-y-5" padding="p-6">
        <div className="flex flex-wrap justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--border-hairline)' }}>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{docType}</h2>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>#</span>
              <input
                type="text"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="h-8 px-2.5 rounded border text-[13px] font-mono-code"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <FieldLabel>Currency</FieldLabel>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="h-8 px-2 rounded border text-[13px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                <option value="$">USD ($)</option>
                <option value="€">EUR (€)</option>
                <option value="£">GBP (£)</option>
                <option value="₹">INR (₹)</option>
                <option value="¥">JPY (¥)</option>
              </select>
            </div>
            <div>
              <FieldLabel>Issue Date</FieldLabel>
              <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className="h-8 px-2 rounded border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Due Date</FieldLabel>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="h-8 px-2 rounded border text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <FieldLabel>From (Your Business)</FieldLabel>
            <textarea
              rows={3}
              value={fromInfo}
              onChange={(e) => setFromInfo(e.target.value)}
              className="w-full p-2.5 rounded-lg border text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <FieldLabel>Bill To (Client)</FieldLabel>
            <textarea
              rows={3}
              value={toInfo}
              onChange={(e) => setToInfo(e.target.value)}
              className="w-full p-2.5 rounded-lg border text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="grid grid-cols-[1fr_80px_100px_90px_32px] gap-2 text-[11px] font-medium uppercase px-1" style={{ color: 'var(--text-muted)' }}>
            <span>Description</span>
            <span>Qty</span>
            <span>Rate</span>
            <span className="text-right">Amount</span>
            <span />
          </div>
          {items.map((item) => (
            <div key={item.id} className="grid grid-cols-[1fr_80px_100px_90px_32px] gap-2 items-center">
              <input
                type="text"
                value={item.description}
                onChange={(e) => updateItem(item.id, { description: e.target.value })}
                className="h-9 px-2.5 rounded-lg border text-[13px]"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
              <input
                type="number"
                min={0}
                step="any"
                value={item.qty}
                onChange={(e) => updateItem(item.id, { qty: Number(e.target.value) || 0 })}
                className="h-9 px-2 rounded-lg border text-[13px] tabular-nums"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
              <input
                type="number"
                min={0}
                step="any"
                value={item.rate}
                onChange={(e) => updateItem(item.id, { rate: Number(e.target.value) || 0 })}
                className="h-9 px-2 rounded-lg border text-[13px] tabular-nums"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              />
              <div className="text-right text-[13px] font-medium tabular-nums">
                {currency}{(item.qty * item.rate).toFixed(2)}
              </div>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="p-1.5 cursor-pointer print:hidden"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Remove item"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer print:hidden"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            <Plus size={13} />
            <span>Add Line Item</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-6 pt-3 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
          <div>
            <FieldLabel>Notes / Payment Terms</FieldLabel>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 rounded-lg border text-[12px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>

          <div className="space-y-2 text-[13px]">
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
              <span className="tabular-nums font-medium">{currency}{totals.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span style={{ color: 'var(--text-secondary)' }}>Discount (%)</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={discountPct}
                  onChange={(e) => setDiscountPct(Number(e.target.value) || 0)}
                  className="w-16 h-7 px-2 rounded border text-[12px] text-right"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                />
                <span className="tabular-nums w-20 text-right">-{currency}{totals.discount.toFixed(2)}</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span style={{ color: 'var(--text-secondary)' }}>Tax (%)</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={taxRate}
                  onChange={(e) => setTaxRate(Number(e.target.value) || 0)}
                  className="w-16 h-7 px-2 rounded border text-[12px] text-right"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                />
                <span className="tabular-nums w-20 text-right">{currency}{totals.tax.toFixed(2)}</span>
              </div>
            </div>
            <div className="flex justify-between pt-2 border-t text-[16px] font-bold" style={{ borderColor: 'var(--border-hairline)' }}>
              <span>Total</span>
              <span className="tabular-nums" style={{ color: 'var(--accent)' }}>{currency}{totals.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </PanelCard>
    </div>
  );
}

export function createDocBuilder(defaultDocType: BusinessDocType) {
  return function ParameterizedDocBuilder(props: ToolProps) {
    return <InvoiceBuilderTool {...props} defaultDocType={defaultDocType} />;
  };
}
