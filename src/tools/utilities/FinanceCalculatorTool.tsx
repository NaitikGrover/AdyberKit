import { useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

type FinanceTab = 'compound' | 'loan' | 'discount' | 'salary';

function fmtMoney(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function FinanceCalculatorTool(_props: ToolProps) {
  const [tab, setTab] = useState<FinanceTab>('compound');

  // Compound interest
  const [principal, setPrincipal] = useState(10000);
  const [monthlyAdd, setMonthlyAdd] = useState(250);
  const [annualRate, setAnnualRate] = useState(7);
  const [years, setYears] = useState(10);

  // Loan / EMI
  const [loanAmount, setLoanAmount] = useState(250000);
  const [loanRate, setLoanRate] = useState(6.5);
  const [loanYears, setLoanYears] = useState(30);

  // Discount / Margin
  const [listPrice, setListPrice] = useState(120);
  const [discountPct, setDiscountPct] = useState(25);
  const [taxPct, setTaxPct] = useState(8);

  // Salary Hourly <-> Annual
  const [hourlyRate, setHourlyRate] = useState(50);
  const [hoursPerWeek, setHoursPerWeek] = useState(40);
  const [weeksPerYear, setWeeksPerYear] = useState(52);

  const compoundStats = useMemo(() => {
    const r = annualRate / 100 / 12;
    const months = Math.max(0, Math.round(years * 12));
    let balance = principal;
    for (let i = 0; i < months; i++) {
      balance = balance * (1 + r) + monthlyAdd;
    }
    const contributed = principal + monthlyAdd * months;
    const interest = balance - contributed;
    return { balance, contributed, interest };
  }, [principal, monthlyAdd, annualRate, years]);

  const loanStats = useMemo(() => {
    const r = loanRate / 100 / 12;
    const n = Math.max(1, Math.round(loanYears * 12));
    const emi = r === 0 ? loanAmount / n : (loanAmount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPaid = emi * n;
    const totalInterest = totalPaid - loanAmount;
    return { emi, totalPaid, totalInterest };
  }, [loanAmount, loanRate, loanYears]);

  const discountStats = useMemo(() => {
    const savings = listPrice * (discountPct / 100);
    const discounted = listPrice - savings;
    const tax = discounted * (taxPct / 100);
    const finalTotal = discounted + tax;
    return { savings, discounted, tax, finalTotal };
  }, [listPrice, discountPct, taxPct]);

  const salaryStats = useMemo(() => {
    const annual = hourlyRate * hoursPerWeek * weeksPerYear;
    const monthly = annual / 12;
    const weekly = hourlyRate * hoursPerWeek;
    return { annual, monthly, weekly };
  }, [hourlyRate, hoursPerWeek, weeksPerYear]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'compound', label: 'Compound Interest' },
            { id: 'loan', label: 'Loan / EMI' },
            { id: 'discount', label: 'Discount & Tax' },
            { id: 'salary', label: 'Hourly <-> Annual' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className="h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer"
            style={
              tab === t.id
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                : { backgroundColor: 'var(--bg-card)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'compound' && (
        <PanelCard className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <FieldLabel>Initial Principal ($)</FieldLabel>
              <input type="number" value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Monthly Contribution ($)</FieldLabel>
              <input type="number" value={monthlyAdd} onChange={(e) => setMonthlyAdd(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Annual Return (%)</FieldLabel>
              <input type="number" step="0.1" value={annualRate} onChange={(e) => setAnnualRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Years</FieldLabel>
              <input type="number" min={1} max={80} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Future Value</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--accent)' }}>${fmtMoney(compoundStats.balance)}</div>
            </div>
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Total Contributed</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5">${fmtMoney(compoundStats.contributed)}</div>
            </div>
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Total Interest Earned</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--positive)' }}>${fmtMoney(compoundStats.interest)}</div>
            </div>
          </div>
        </PanelCard>
      )}

      {tab === 'loan' && (
        <PanelCard className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel>Loan Amount ($)</FieldLabel>
              <input type="number" value={loanAmount} onChange={(e) => setLoanAmount(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Annual Interest Rate (%)</FieldLabel>
              <input type="number" step="0.1" value={loanRate} onChange={(e) => setLoanRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Term (Years)</FieldLabel>
              <input type="number" min={1} max={50} value={loanYears} onChange={(e) => setLoanYears(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Monthly Payment (EMI)</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--accent)' }}>${fmtMoney(loanStats.emi)}</div>
            </div>
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Total Payment</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5">${fmtMoney(loanStats.totalPaid)}</div>
            </div>
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Total Interest</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--warning)' }}>${fmtMoney(loanStats.totalInterest)}</div>
            </div>
          </div>
        </PanelCard>
      )}

      {tab === 'discount' && (
        <PanelCard className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel>Original Price ($)</FieldLabel>
              <input type="number" value={listPrice} onChange={(e) => setListPrice(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Discount (%)</FieldLabel>
              <input type="number" value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Sales Tax (%)</FieldLabel>
              <input type="number" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>You Save</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--positive)' }}>${fmtMoney(discountStats.savings)}</div>
            </div>
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>After Discount</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5">${fmtMoney(discountStats.discounted)}</div>
            </div>
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Final Total (incl. Tax)</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--accent)' }}>${fmtMoney(discountStats.finalTotal)}</div>
            </div>
          </div>
        </PanelCard>
      )}

      {tab === 'salary' && (
        <PanelCard className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel>Hourly Rate ($)</FieldLabel>
              <input type="number" value={hourlyRate} onChange={(e) => setHourlyRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Hours / Week</FieldLabel>
              <input type="number" value={hoursPerWeek} onChange={(e) => setHoursPerWeek(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <FieldLabel>Weeks / Year</FieldLabel>
              <input type="number" value={weeksPerYear} onChange={(e) => setWeeksPerYear(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Annual Salary</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--accent)' }}>${fmtMoney(salaryStats.annual)}</div>
            </div>
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Monthly</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5">${fmtMoney(salaryStats.monthly)}</div>
            </div>
            <div className="rounded-lg p-3 border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              <div className="text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>Weekly</div>
              <div className="text-[20px] font-semibold tabular-nums mt-0.5">${fmtMoney(salaryStats.weekly)}</div>
            </div>
          </div>
        </PanelCard>
      )}
    </div>
  );
}
