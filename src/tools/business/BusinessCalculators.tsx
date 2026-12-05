import { useMemo, useState } from 'react';
import { Plus, Printer, Trash2 } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { DownloadButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const inputStyle = {
  backgroundColor: 'var(--bg-raised)',
  borderColor: 'var(--border-hairline)',
  color: 'var(--text-primary)',
};

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
      <div className="text-[11px] uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>{label}</div>
      <div className="text-[18px] font-semibold font-mono-code tabular-nums mt-0.5" style={{ color: accent ? 'var(--accent)' : 'var(--text-primary)' }}>
        {value}
      </div>
    </div>
  );
}

function money(n: number): string {
  return Number.isFinite(n) ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—';
}

// 1. Expense Report
export function ExpenseReportTool({ onStatusChange }: ToolProps) {
  const [title, setTitle] = useState('Q2 Client Travel & Software');
  const [employee, setEmployee] = useState('Alex Rivera');
  const [rows, setRows] = useState([
    { id: '1', date: '2026-05-10', category: 'Travel', merchant: 'Delta Airlines', amount: 420.0 },
    { id: '2', date: '2026-05-11', category: 'Meals', merchant: 'Bistro Cafe', amount: 68.5 },
    { id: '3', date: '2026-05-12', category: 'Software', merchant: 'Cloud Hosting', amount: 120.0 },
  ]);

  const total = useMemo(() => rows.reduce((s, r) => s + r.amount, 0), [rows]);

  const exportCsv = () => {
    const csv = ['Date,Category,Merchant,Amount', ...rows.map((r) => `${r.date},${r.category},"${r.merchant.replace(/"/g, '""')}",${r.amount.toFixed(2)}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'expense-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    onStatusChange?.('Exported expense-report.csv');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2 print:hidden">
        <DownloadButton onClick={exportCsv} label="Export CSV" primary={false} />
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[13px] font-medium cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}>
          <Printer size={14} />
          <span>Print / PDF</span>
        </button>
      </div>
      <PanelCard className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><FieldLabel>Report Title</FieldLabel><input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
          <div><FieldLabel>Submitted By</FieldLabel><input type="text" value={employee} onChange={(e) => setEmployee(e.target.value)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        </div>
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.id} className="grid grid-cols-[1fr_1fr_1.5fr_1fr_auto] gap-2 items-center">
              <input type="date" value={r.date} onChange={(e) => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, date: e.target.value } : x)))} className="h-9 px-2 rounded-lg border text-[12px]" style={inputStyle} />
              <input type="text" value={r.category} onChange={(e) => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, category: e.target.value } : x)))} className="h-9 px-2.5 rounded-lg border text-[13px]" style={inputStyle} />
              <input type="text" value={r.merchant} onChange={(e) => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, merchant: e.target.value } : x)))} className="h-9 px-2.5 rounded-lg border text-[13px]" style={inputStyle} />
              <input type="number" step="0.01" value={r.amount} onChange={(e) => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, amount: Number(e.target.value) || 0 } : x)))} className="h-9 px-2.5 rounded-lg border text-[13px] text-right" style={inputStyle} />
              <button type="button" onClick={() => setRows((p) => (p.length > 1 ? p.filter((x) => x.id !== r.id) : p))} className="h-9 w-9 rounded-lg border flex items-center justify-center cursor-pointer print:hidden" style={inputStyle}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
          <button type="button" onClick={() => setRows((p) => [...p, { id: String(Date.now()), date: new Date().toISOString().slice(0, 10), category: 'General', merchant: 'Vendor', amount: 0 }])} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] border cursor-pointer print:hidden" style={inputStyle}>
            <Plus size={14} />
            <span>Add Expense</span>
          </button>
          <div className="text-[16px] font-bold">Total Reimbursable: <span className="tabular-nums" style={{ color: 'var(--accent)' }}>${money(total)}</span></div>
        </div>
      </PanelCard>
    </div>
  );
}

// 2. Billable Hours / Timesheet Invoice Calculator
export function InvoiceHoursTool(_props: ToolProps) {
  const [rate, setRate] = useState(120);
  const [entries, setEntries] = useState([
    { id: '1', task: 'Architecture & Planning', hours: 6.5 },
    { id: '2', task: 'Frontend Implementation', hours: 14 },
    { id: '3', task: 'QA & Deployment', hours: 4.5 },
  ]);

  const totalHours = entries.reduce((s, e) => s + e.hours, 0);
  const totalAmount = totalHours * rate;

  return (
    <PanelCard className="space-y-4">
      <div className="w-48">
        <FieldLabel>Hourly Rate ($/hr)</FieldLabel>
        <input type="number" step="any" value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
      </div>
      <div className="space-y-2">
        {entries.map((e) => (
          <div key={e.id} className="grid grid-cols-[1fr_110px_110px_auto] gap-2 items-center">
            <input type="text" value={e.task} onChange={(ev) => setEntries((p) => p.map((x) => (x.id === e.id ? { ...x, task: ev.target.value } : x)))} className="h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} />
            <input type="number" step="0.25" value={e.hours} onChange={(ev) => setEntries((p) => p.map((x) => (x.id === e.id ? { ...x, hours: Number(ev.target.value) || 0 } : x)))} className="h-9 px-3 rounded-lg border text-[13px] text-right" style={inputStyle} />
            <div className="text-[13px] font-mono-code text-right tabular-nums">${money(e.hours * rate)}</div>
            <button type="button" onClick={() => setEntries((p) => (p.length > 1 ? p.filter((x) => x.id !== e.id) : p))} className="h-9 w-9 rounded-lg border flex items-center justify-center cursor-pointer" style={inputStyle}><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setEntries((p) => [...p, { id: String(Date.now()), task: 'New Task', hours: 1 }])} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] border cursor-pointer" style={inputStyle}>
        <Plus size={14} /><span>Add Time Entry</span>
      </button>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Stat label="Total Billable Hours" value={`${totalHours.toFixed(2)} hrs`} />
        <Stat label="Total Invoice Amount" value={`$${money(totalAmount)}`} accent />
      </div>
    </PanelCard>
  );
}

// 3. Profit Margin Calculator
export function ProfitMarginTool(_props: ToolProps) {
  const [cost, setCost] = useState(45);
  const [revenue, setRevenue] = useState(100);
  const profit = revenue - cost;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
  const markup = cost > 0 ? (profit / cost) * 100 : 0;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Cost ($)</FieldLabel><input type="number" step="any" value={cost} onChange={(e) => setCost(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Revenue / Selling Price ($)</FieldLabel><input type="number" step="any" value={revenue} onChange={(e) => setRevenue(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Gross Margin" value={`${margin.toFixed(2)}%`} accent />
        <Stat label="Gross Profit" value={`$${money(profit)}`} />
        <Stat label="Markup" value={`${markup.toFixed(2)}%`} />
      </div>
    </PanelCard>
  );
}

// 4. Markup Calculator
export function MarkupCalculatorTool(_props: ToolProps) {
  const [cost, setCost] = useState(60);
  const [markupPct, setMarkupPct] = useState(50);
  const profit = cost * (markupPct / 100);
  const price = cost + profit;
  const marginPct = price > 0 ? (profit / price) * 100 : 0;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Unit Cost ($)</FieldLabel><input type="number" step="any" value={cost} onChange={(e) => setCost(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Markup (%)</FieldLabel><input type="number" step="any" value={markupPct} onChange={(e) => setMarkupPct(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Selling Price" value={`$${money(price)}`} accent />
        <Stat label="Gross Profit" value={`$${money(profit)}`} />
        <Stat label="Resulting Margin" value={`${marginPct.toFixed(2)}%`} />
      </div>
    </PanelCard>
  );
}

// 5. Break-Even Calculator
export function BreakEvenCalculatorTool(_props: ToolProps) {
  const [fixedCosts, setFixedCosts] = useState(12000);
  const [price, setPrice] = useState(80);
  const [varCost, setVarCost] = useState(32);

  const contrib = price - varCost;
  const units = contrib > 0 ? Math.ceil(fixedCosts / contrib) : Infinity;
  const rev = Number.isFinite(units) ? units * price : Infinity;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Fixed Costs ($)</FieldLabel><input type="number" value={fixedCosts} onChange={(e) => setFixedCosts(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Price per Unit ($)</FieldLabel><input type="number" step="any" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Variable Cost / Unit ($)</FieldLabel><input type="number" step="any" value={varCost} onChange={(e) => setVarCost(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Break-Even Units" value={Number.isFinite(units) ? units.toLocaleString() : 'N/A'} accent />
        <Stat label="Break-Even Revenue" value={Number.isFinite(rev) ? `$${money(rev)}` : 'N/A'} />
        <Stat label="Contribution Margin" value={`$${money(contrib)} / unit`} />
      </div>
    </PanelCard>
  );
}

// 6. Revenue Calculator
export function RevenueCalculatorTool(_props: ToolProps) {
  const [price, setPrice] = useState(49);
  const [customers, setCustomers] = useState(320);
  const mrr = price * customers;
  const arr = mrr * 12;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Price / ARPU ($/mo)</FieldLabel><input type="number" step="any" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Active Customers / Units</FieldLabel><input type="number" value={customers} onChange={(e) => setCustomers(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Stat label="Monthly Revenue (MRR)" value={`$${money(mrr)}`} accent />
        <Stat label="Annual Run Rate (ARR)" value={`$${money(arr)}`} />
      </div>
    </PanelCard>
  );
}

// 7. Commission Calculator
export function CommissionCalculatorTool(_props: ToolProps) {
  const [sales, setSales] = useState(45000);
  const [rate, setRate] = useState(8);
  const [base, setBase] = useState(2500);

  const commission = sales * (rate / 100);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Sales Volume ($)</FieldLabel><input type="number" value={sales} onChange={(e) => setSales(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Commission Rate (%)</FieldLabel><input type="number" step="0.5" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Base Pay ($)</FieldLabel><input type="number" value={base} onChange={(e) => setBase(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Stat label="Commission Earned" value={`$${money(commission)}`} accent />
        <Stat label="Total Compensation" value={`$${money(base + commission)}`} />
      </div>
    </PanelCard>
  );
}

// 8. ROAS Calculator
export function RoasCalculatorTool(_props: ToolProps) {
  const [adRevenue, setAdRevenue] = useState(18000);
  const [adSpend, setAdSpend] = useState(4500);
  const roas = adSpend > 0 ? adRevenue / adSpend : 0;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Ad Attributed Revenue ($)</FieldLabel><input type="number" value={adRevenue} onChange={(e) => setAdRevenue(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Total Ad Spend ($)</FieldLabel><input type="number" value={adSpend} onChange={(e) => setAdSpend(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="ROAS" value={`${roas.toFixed(2)}×`} accent />
        <Stat label="ROAS (%)" value={`${(roas * 100).toFixed(0)}%`} />
        <Stat label="Net Ad Return" value={`$${money(adRevenue - adSpend)}`} />
      </div>
    </PanelCard>
  );
}

// 9. Conversion Rate Calculator
export function ConversionRateTool(_props: ToolProps) {
  const [conversions, setConversions] = useState(145);
  const [visitors, setVisitors] = useState(4200);
  const cvr = visitors > 0 ? (conversions / visitors) * 100 : 0;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Conversions</FieldLabel><input type="number" value={conversions} onChange={(e) => setConversions(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Total Visitors / Sessions</FieldLabel><input type="number" value={visitors} onChange={(e) => setVisitors(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <Stat label="Conversion Rate (CVR)" value={`${cvr.toFixed(2)}%`} accent />
    </PanelCard>
  );
}

// 10. CTR Calculator
export function CtrCalculatorTool(_props: ToolProps) {
  const [clicks, setClicks] = useState(840);
  const [impressions, setImpressions] = useState(25000);
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Clicks</FieldLabel><input type="number" value={clicks} onChange={(e) => setClicks(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Impressions</FieldLabel><input type="number" value={impressions} onChange={(e) => setImpressions(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <Stat label="Click-Through Rate (CTR)" value={`${ctr.toFixed(2)}%`} accent />
    </PanelCard>
  );
}

// 11. CPM Calculator
export function CpmCalculatorTool(_props: ToolProps) {
  const [cost, setCost] = useState(1200);
  const [impressions, setImpressions] = useState(150000);
  const cpm = impressions > 0 ? (cost / impressions) * 1000 : 0;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Campaign Cost ($)</FieldLabel><input type="number" step="any" value={cost} onChange={(e) => setCost(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Total Impressions</FieldLabel><input type="number" value={impressions} onChange={(e) => setImpressions(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <Stat label="Cost Per Mille (CPM)" value={`$${money(cpm)}`} accent />
    </PanelCard>
  );
}

// 12. CPC Calculator
export function CpcCalculatorTool(_props: ToolProps) {
  const [cost, setCost] = useState(950);
  const [clicks, setClicks] = useState(620);
  const cpc = clicks > 0 ? cost / clicks : 0;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Total Ad Spend ($)</FieldLabel><input type="number" step="any" value={cost} onChange={(e) => setCost(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Total Clicks</FieldLabel><input type="number" value={clicks} onChange={(e) => setClicks(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <Stat label="Cost Per Click (CPC)" value={`$${money(cpc)}`} accent />
    </PanelCard>
  );
}
