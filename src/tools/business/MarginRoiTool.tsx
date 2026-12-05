import { useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

export function MarginRoiTool(_props: ToolProps) {
  // Margin & Markup
  const [cost, setCost] = useState(40);
  const [price, setPrice] = useState(100);
  const [fixedCosts, setFixedCosts] = useState(3000);

  // Freelance Hourly Rate
  const [targetAnnual, setTargetAnnual] = useState(95000);
  const [expensesAnnual, setExpensesAnnual] = useState(8000);
  const [billableHoursWeek, setBillableHoursWeek] = useState(28);
  const [workingWeeks, setWorkingWeeks] = useState(48);

  const marginStats = useMemo(() => {
    const profit = price - cost;
    const marginPct = price > 0 ? (profit / price) * 100 : 0;
    const markupPct = cost > 0 ? (profit / cost) * 100 : 0;
    const roiPct = cost > 0 ? (profit / cost) * 100 : 0;
    const breakEvenUnits = profit > 0 ? Math.ceil(fixedCosts / profit) : Infinity;
    return { profit, marginPct, markupPct, roiPct, breakEvenUnits };
  }, [cost, price, fixedCosts]);

  const freelanceStats = useMemo(() => {
    const totalHours = Math.max(1, billableHoursWeek * workingWeeks);
    const totalNeeded = targetAnnual + expensesAnnual;
    const hourly = totalNeeded / totalHours;
    const dayRate = hourly * 8;
    return { hourly, dayRate, totalHours, totalNeeded };
  }, [targetAnnual, expensesAnnual, billableHoursWeek, workingWeeks]);

  return (
    <div className="space-y-4">
      <PanelCard className="space-y-4">
        <h3 className="text-[14px] font-semibold">Margin, Markup, ROI &amp; Break-Even</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <FieldLabel>Unit Cost ($)</FieldLabel>
            <input type="number" min={0} step="any" value={cost} onChange={(e) => setCost(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>Selling Price ($)</FieldLabel>
            <input type="number" min={0} step="any" value={price} onChange={(e) => setPrice(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>Fixed Overhead ($)</FieldLabel>
            <input type="number" min={0} step="any" value={fixedCosts} onChange={(e) => setFixedCosts(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Gross Profit</div>
            <div className="text-[18px] font-semibold tabular-nums mt-0.5" style={{ color: marginStats.profit >= 0 ? 'var(--positive)' : 'var(--negative)' }}>
              ${marginStats.profit.toFixed(2)}
            </div>
          </div>
          <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Profit Margin</div>
            <div className="text-[18px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--accent)' }}>
              {marginStats.marginPct.toFixed(1)}%
            </div>
          </div>
          <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Markup</div>
            <div className="text-[18px] font-semibold tabular-nums mt-0.5">
              {marginStats.markupPct.toFixed(1)}%
            </div>
          </div>
          <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Unit ROI</div>
            <div className="text-[18px] font-semibold tabular-nums mt-0.5">
              {marginStats.roiPct.toFixed(1)}%
            </div>
          </div>
          <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Break-Even Units</div>
            <div className="text-[18px] font-semibold tabular-nums mt-0.5">
              {Number.isFinite(marginStats.breakEvenUnits) ? marginStats.breakEvenUnits.toLocaleString() : 'N/A'}
            </div>
          </div>
        </div>
      </PanelCard>

      <PanelCard className="space-y-4">
        <h3 className="text-[14px] font-semibold">Freelance Hourly Rate Calculator</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <FieldLabel>Target Net Income ($/yr)</FieldLabel>
            <input type="number" value={targetAnnual} onChange={(e) => setTargetAnnual(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>Annual Expenses ($/yr)</FieldLabel>
            <input type="number" value={expensesAnnual} onChange={(e) => setExpensesAnnual(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>Billable Hours / Week</FieldLabel>
            <input type="number" min={1} max={80} value={billableHoursWeek} onChange={(e) => setBillableHoursWeek(Number(e.target.value) || 1)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>Working Weeks / Year</FieldLabel>
            <input type="number" min={1} max={52} value={workingWeeks} onChange={(e) => setWorkingWeeks(Number(e.target.value) || 1)} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Recommended Hourly Rate</div>
            <div className="text-[20px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--accent)' }}>
              ${freelanceStats.hourly.toFixed(2)}/hr
            </div>
          </div>
          <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>8-Hour Day Rate</div>
            <div className="text-[20px] font-semibold tabular-nums mt-0.5">
              ${freelanceStats.dayRate.toFixed(2)}/day
            </div>
          </div>
          <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Annual Billable Hours</div>
            <div className="text-[20px] font-semibold tabular-nums mt-0.5">
              {freelanceStats.totalHours.toLocaleString()} hrs
            </div>
          </div>
        </div>
      </PanelCard>
    </div>
  );
}
