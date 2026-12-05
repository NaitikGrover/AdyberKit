import { useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

const inputStyle = {
  backgroundColor: 'var(--bg-raised)',
  borderColor: 'var(--border-hairline)',
  color: 'var(--text-primary)',
};

function money(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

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

// 1. Compound Interest
export function CompoundInterestTool(_props: ToolProps) {
  const [principal, setPrincipal] = useState(10000);
  const [monthly, setMonthly] = useState(250);
  const [rate, setRate] = useState(7);
  const [years, setYears] = useState(10);
  const [freq, setFreq] = useState(12);

  const res = useMemo(() => {
    const n = Math.max(1, freq);
    const r = rate / 100 / n;
    const periods = Math.max(0, years * n);
    const contribPerPeriod = (monthly * 12) / n;
    let bal = principal;
    for (let i = 0; i < periods; i++) bal = bal * (1 + r) + contribPerPeriod;
    const contributed = principal + monthly * 12 * years;
    return { finalBalance: bal, contributed, interest: bal - contributed };
  }, [principal, monthly, rate, years, freq]);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div><FieldLabel>Principal ($)</FieldLabel><input type="number" value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Monthly Add ($)</FieldLabel><input type="number" value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Annual Rate (%)</FieldLabel><input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Years</FieldLabel><input type="number" min={1} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div>
          <FieldLabel>Compounding</FieldLabel>
          <select value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle}>
            <option value={1}>Annually</option>
            <option value={4}>Quarterly</option>
            <option value={12}>Monthly</option>
            <option value={365}>Daily</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Future Value" value={`$${money(res.finalBalance)}`} accent />
        <Stat label="Total Contributed" value={`$${money(res.contributed)}`} />
        <Stat label="Total Interest" value={`$${money(res.interest)}`} />
      </div>
    </PanelCard>
  );
}

// 2. Simple Interest
export function SimpleInterestTool(_props: ToolProps) {
  const [p, setP] = useState(5000);
  const [r, setR] = useState(6);
  const [t, setT] = useState(3);
  const interest = p * (r / 100) * t;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Principal ($)</FieldLabel><input type="number" value={p} onChange={(e) => setP(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Annual Rate (%)</FieldLabel><input type="number" step="0.1" value={r} onChange={(e) => setR(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Time (Years)</FieldLabel><input type="number" step="0.5" value={t} onChange={(e) => setT(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Stat label="Interest Earned" value={`$${money(interest)}`} accent />
        <Stat label="Total Amount" value={`$${money(p + interest)}`} />
      </div>
    </PanelCard>
  );
}

// 3. CAGR Calculator
export function CagrCalculatorTool(_props: ToolProps) {
  const [startVal, setStartVal] = useState(10000);
  const [endVal, setEndVal] = useState(25000);
  const [years, setYears] = useState(5);

  const cagr = startVal > 0 && endVal > 0 && years > 0 ? (Math.pow(endVal / startVal, 1 / years) - 1) * 100 : NaN;
  const totalGrowth = startVal > 0 ? ((endVal - startVal) / startVal) * 100 : NaN;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Beginning Value ($)</FieldLabel><input type="number" step="any" value={startVal} onChange={(e) => setStartVal(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Ending Value ($)</FieldLabel><input type="number" step="any" value={endVal} onChange={(e) => setEndVal(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Duration (Years)</FieldLabel><input type="number" step="0.1" min={0.1} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="CAGR" value={Number.isFinite(cagr) ? `${cagr.toFixed(2)}%` : '—'} accent />
        <Stat label="Total Return" value={Number.isFinite(totalGrowth) ? `${totalGrowth.toFixed(1)}%` : '—'} />
        <Stat label="Absolute Gain" value={`$${money(endVal - startVal)}`} />
      </div>
    </PanelCard>
  );
}

// 4 & 5. Loan / EMI Calculator
export function LoanEmiTool({ mode = 'loan' }: ToolProps & { mode?: 'loan' | 'emi' }) {
  const [amount, setAmount] = useState(mode === 'emi' ? 50000 : 250000);
  const [rate, setRate] = useState(mode === 'emi' ? 8.5 : 6.5);
  const [months, setMonths] = useState(mode === 'emi' ? 60 : 360);

  const res = useMemo(() => {
    const r = rate / 100 / 12;
    const n = Math.max(1, Math.round(months));
    const emi = r === 0 ? amount / n : (amount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const total = emi * n;
    return { emi, total, interest: total - amount };
  }, [amount, rate, months]);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Loan Principal ($)</FieldLabel><input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Annual Interest (%)</FieldLabel><input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Tenure (Months)</FieldLabel><input type="number" min={1} value={months} onChange={(e) => setMonths(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label={mode === 'emi' ? 'Monthly EMI' : 'Monthly Payment'} value={`$${money(res.emi)}`} accent />
        <Stat label="Total Interest" value={`$${money(res.interest)}`} />
        <Stat label="Total Repayment" value={`$${money(res.total)}`} />
      </div>
    </PanelCard>
  );
}

export function LoanCalculatorTool(props: ToolProps) { return <LoanEmiTool {...props} mode="loan" />; }
export function EmiCalculatorTool(props: ToolProps) { return <LoanEmiTool {...props} mode="emi" />; }

// 6. Mortgage Calculator
export function MortgageCalculatorTool(_props: ToolProps) {
  const [homePrice, setHomePrice] = useState(400000);
  const [downPct, setDownPct] = useState(20);
  const [rate, setRate] = useState(6.25);
  const [years, setYears] = useState(30);
  const [propTaxYr, setPropTaxYr] = useState(4200);
  const [insYr, setInsYr] = useState(1500);

  const res = useMemo(() => {
    const down = homePrice * (downPct / 100);
    const principal = Math.max(0, homePrice - down);
    const r = rate / 100 / 12;
    const n = Math.max(1, years * 12);
    const pi = r === 0 ? principal / n : (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const monthlyTax = propTaxYr / 12;
    const monthlyIns = insYr / 12;
    return { principal, down, pi, monthlyTotal: pi + monthlyTax + monthlyIns, totalInterest: pi * n - principal };
  }, [homePrice, downPct, rate, years, propTaxYr, insYr]);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <div><FieldLabel>Home Price ($)</FieldLabel><input type="number" value={homePrice} onChange={(e) => setHomePrice(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Down Payment (%)</FieldLabel><input type="number" step="0.5" value={downPct} onChange={(e) => setDownPct(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Interest Rate (%)</FieldLabel><input type="number" step="0.05" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Loan Term (Years)</FieldLabel><input type="number" min={1} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Property Tax ($/yr)</FieldLabel><input type="number" value={propTaxYr} onChange={(e) => setPropTaxYr(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Home Insurance ($/yr)</FieldLabel><input type="number" value={insYr} onChange={(e) => setInsYr(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Est. Monthly Total" value={`$${money(res.monthlyTotal)}`} accent />
        <Stat label="Principal & Interest" value={`$${money(res.pi)}`} />
        <Stat label="Loan Amount" value={`$${money(res.principal)}`} />
        <Stat label="Total Interest" value={`$${money(res.totalInterest)}`} />
      </div>
    </PanelCard>
  );
}

// 7. SIP Calculator
export function SipCalculatorTool(_props: ToolProps) {
  const [monthly, setMonthly] = useState(500);
  const [rate, setRate] = useState(12);
  const [years, setYears] = useState(15);

  const r = rate / 100 / 12;
  const n = Math.max(1, Math.round(years * 12));
  const fv = r === 0 ? monthly * n : monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
  const invested = monthly * n;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Monthly SIP ($)</FieldLabel><input type="number" value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Expected Return (% p.a.)</FieldLabel><input type="number" step="0.5" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Period (Years)</FieldLabel><input type="number" min={1} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Estimated Corpus" value={`$${money(fv)}`} accent />
        <Stat label="Amount Invested" value={`$${money(invested)}`} />
        <Stat label="Wealth Gained" value={`$${money(fv - invested)}`} />
      </div>
    </PanelCard>
  );
}

// 8. Inflation Calculator
export function InflationCalculatorTool(_props: ToolProps) {
  const [amount, setAmount] = useState(10000);
  const [rate, setRate] = useState(3.2);
  const [years, setYears] = useState(10);

  const futureCost = amount * Math.pow(1 + rate / 100, years);
  const purchasingPower = amount / Math.pow(1 + rate / 100, years);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Current Amount ($)</FieldLabel><input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Annual Inflation (%)</FieldLabel><input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Years</FieldLabel><input type="number" min={1} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Stat label="Equivalent Future Cost" value={`$${money(futureCost)}`} accent />
        <Stat label="Purchasing Power in Today's $" value={`$${money(purchasingPower)}`} />
      </div>
    </PanelCard>
  );
}

// 9. Savings Goal
export function SavingsGoalTool(_props: ToolProps) {
  const [goal, setGoal] = useState(50000);
  const [current, setCurrent] = useState(5000);
  const [rate, setRate] = useState(5);
  const [years, setYears] = useState(5);

  const r = rate / 100 / 12;
  const n = Math.max(1, years * 12);
  const fvCurrent = current * Math.pow(1 + r, n);
  const remaining = Math.max(0, goal - fvCurrent);
  const monthlyNeeded = r === 0 ? remaining / n : remaining / ((Math.pow(1 + r, n) - 1) / r);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div><FieldLabel>Target Goal ($)</FieldLabel><input type="number" value={goal} onChange={(e) => setGoal(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Initial Savings ($)</FieldLabel><input type="number" value={current} onChange={(e) => setCurrent(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Annual Return (%)</FieldLabel><input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Timeframe (Years)</FieldLabel><input type="number" min={1} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Stat label="Required Monthly Deposit" value={`$${money(monthlyNeeded)}`} accent />
        <Stat label="Initial Savings Future Value" value={`$${money(fvCurrent)}`} />
      </div>
    </PanelCard>
  );
}

// 10. Rule of 72
export function RuleOf72Tool(_props: ToolProps) {
  const [rate, setRate] = useState(8);
  const approx = rate > 0 ? 72 / rate : Infinity;
  const exact = rate > 0 ? Math.log(2) / Math.log(1 + rate / 100) : Infinity;

  return (
    <PanelCard className="space-y-4">
      <div><FieldLabel>Annual Return Rate (%)</FieldLabel><input type="number" step="0.1" min={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Stat label="Rule of 72 (Approx. Years)" value={Number.isFinite(approx) ? `${approx.toFixed(2)} yrs` : '—'} accent />
        <Stat label="Exact Doubling Time" value={Number.isFinite(exact) ? `${exact.toFixed(2)} yrs` : '—'} />
      </div>
    </PanelCard>
  );
}

// 11. Discount Calculator
export function DiscountCalculatorTool(_props: ToolProps) {
  const [price, setPrice] = useState(120);
  const [disc, setDisc] = useState(25);
  const [tax, setTax] = useState(8);

  const saved = price * (disc / 100);
  const afterDisc = price - saved;
  const taxAmt = afterDisc * (tax / 100);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Original Price ($)</FieldLabel><input type="number" step="any" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Discount (%)</FieldLabel><input type="number" step="any" value={disc} onChange={(e) => setDisc(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Sales Tax (%)</FieldLabel><input type="number" step="any" value={tax} onChange={(e) => setTax(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Final Price" value={`$${money(afterDisc + taxAmt)}`} accent />
        <Stat label="You Save" value={`$${money(saved)}`} />
        <Stat label="Tax Amount" value={`$${money(taxAmt)}`} />
      </div>
    </PanelCard>
  );
}

// 12 & 13. Tip & Split Bill Calculator
export function TipSplitCalculatorTool({ showSplit = true }: ToolProps & { showSplit?: boolean }) {
  const [bill, setBill] = useState(86.5);
  const [tipPct, setTipPct] = useState(18);
  const [people, setPeople] = useState(showSplit ? 4 : 1);

  const tipAmt = bill * (tipPct / 100);
  const total = bill + tipAmt;
  const perPerson = total / Math.max(1, people);

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Bill Amount ($)</FieldLabel><input type="number" step="any" value={bill} onChange={(e) => setBill(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Tip (%)</FieldLabel><input type="number" step="1" value={tipPct} onChange={(e) => setTipPct(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>People</FieldLabel><input type="number" min={1} value={people} onChange={(e) => setPeople(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[10, 15, 18, 20, 25].map((p) => (
          <button key={p} type="button" onClick={() => setTipPct(p)} className="h-7 px-2.5 rounded border text-[12px] cursor-pointer" style={tipPct === p ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' } : inputStyle}>
            {p}%
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Per Person" value={`$${money(perPerson)}`} accent />
        <Stat label="Tip Amount" value={`$${money(tipAmt)}`} />
        <Stat label="Total Bill" value={`$${money(total)}`} />
      </div>
    </PanelCard>
  );
}

export function TipCalculatorTool(props: ToolProps) { return <TipSplitCalculatorTool {...props} showSplit={false} />; }
export function SplitBillTool(props: ToolProps) { return <TipSplitCalculatorTool {...props} showSplit />; }

// 14. Unit Price
export function UnitPriceTool(_props: ToolProps) {
  const [priceA, setPriceA] = useState(4.99);
  const [qtyA, setQtyA] = useState(500);
  const [priceB, setPriceB] = useState(8.49);
  const [qtyB, setQtyB] = useState(1000);

  const unitA = qtyA > 0 ? priceA / qtyA : Infinity;
  const unitB = qtyB > 0 ? priceB / qtyB : Infinity;
  const better = unitA < unitB ? 'Option A is cheaper per unit' : unitB < unitA ? 'Option B is cheaper per unit' : 'Same unit price';

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <h4 className="text-[13px] font-semibold">Option A</h4>
          <div className="grid grid-cols-2 gap-2">
            <div><FieldLabel>Price ($)</FieldLabel><input type="number" step="any" value={priceA} onChange={(e) => setPriceA(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
            <div><FieldLabel>Quantity (g/ml/pcs)</FieldLabel><input type="number" step="any" value={qtyA} onChange={(e) => setQtyA(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
          </div>
          <Stat label="Unit Price A" value={Number.isFinite(unitA) ? `$${unitA.toFixed(4)} / unit` : '—'} accent={unitA <= unitB} />
        </div>
        <div className="space-y-2">
          <h4 className="text-[13px] font-semibold">Option B</h4>
          <div className="grid grid-cols-2 gap-2">
            <div><FieldLabel>Price ($)</FieldLabel><input type="number" step="any" value={priceB} onChange={(e) => setPriceB(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
            <div><FieldLabel>Quantity (g/ml/pcs)</FieldLabel><input type="number" step="any" value={qtyB} onChange={(e) => setQtyB(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
          </div>
          <Stat label="Unit Price B" value={Number.isFinite(unitB) ? `$${unitB.toFixed(4)} / unit` : '—'} accent={unitB < unitA} />
        </div>
      </div>
      <div className="text-[13px] font-medium" style={{ color: 'var(--accent)' }}>{better}</div>
    </PanelCard>
  );
}

// 15. VAT / GST Calculator
export function VatCalculatorTool(_props: ToolProps) {
  const [amount, setAmount] = useState(1000);
  const [rate, setRate] = useState(20);
  const [mode, setMode] = useState<'add' | 'extract'>('add');

  const net = mode === 'add' ? amount : amount / (1 + rate / 100);
  const vat = mode === 'add' ? amount * (rate / 100) : amount - net;
  const gross = net + vat;

  return (
    <PanelCard className="space-y-4">
      <div className="flex gap-1.5">
        <button type="button" onClick={() => setMode('add')} className="h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer" style={mode === 'add' ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' } : inputStyle}>Add VAT (Net → Gross)</button>
        <button type="button" onClick={() => setMode('extract')} className="h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer" style={mode === 'extract' ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' } : inputStyle}>Remove VAT (Gross → Net)</button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Amount ($)</FieldLabel><input type="number" step="any" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>VAT / Tax Rate (%)</FieldLabel><input type="number" step="0.5" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Net Amount" value={`$${money(net)}`} />
        <Stat label="VAT / Tax" value={`$${money(vat)}`} />
        <Stat label="Gross Total" value={`$${money(gross)}`} accent />
      </div>
    </PanelCard>
  );
}

// 16. Salary Calculator
export function SalaryCalculatorTool(_props: ToolProps) {
  const [hourly, setHourly] = useState(50);
  const [hoursWk, setHoursWk] = useState(40);
  const [weeksYr, setWeeksYr] = useState(52);

  const annual = hourly * hoursWk * weeksYr;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Hourly Rate ($)</FieldLabel><input type="number" step="any" value={hourly} onChange={(e) => setHourly(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Hours / Week</FieldLabel><input type="number" value={hoursWk} onChange={(e) => setHoursWk(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Weeks / Year</FieldLabel><input type="number" value={weeksYr} onChange={(e) => setWeeksYr(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Annual" value={`$${money(annual)}`} accent />
        <Stat label="Monthly" value={`$${money(annual / 12)}`} />
        <Stat label="Bi-Weekly" value={`$${money(annual / 26)}`} />
        <Stat label="Weekly" value={`$${money(hourly * hoursWk)}`} />
      </div>
    </PanelCard>
  );
}

// 17. ROI Calculator
export function RoiCalculatorTool(_props: ToolProps) {
  const [invested, setInvested] = useState(10000);
  const [returned, setReturned] = useState(14500);

  const gain = returned - invested;
  const roi = invested !== 0 ? (gain / invested) * 100 : 0;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Amount Invested ($)</FieldLabel><input type="number" step="any" value={invested} onChange={(e) => setInvested(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Amount Returned ($)</FieldLabel><input type="number" step="any" value={returned} onChange={(e) => setReturned(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Stat label="ROI (%)" value={`${roi.toFixed(2)}%`} accent />
        <Stat label="Net Profit" value={`$${money(gain)}`} />
      </div>
    </PanelCard>
  );
}

// 18. Freelance Rate Calculator
export function FreelanceRateTool(_props: ToolProps) {
  const [target, setTarget] = useState(95000);
  const [expenses, setExpenses] = useState(8000);
  const [hoursWk, setHoursWk] = useState(28);
  const [weeksYr, setWeeksYr] = useState(48);

  const totalHours = Math.max(1, hoursWk * weeksYr);
  const hourly = (target + expenses) / totalHours;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div><FieldLabel>Target Net Income ($/yr)</FieldLabel><input type="number" value={target} onChange={(e) => setTarget(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Annual Overhead ($/yr)</FieldLabel><input type="number" value={expenses} onChange={(e) => setExpenses(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Billable Hrs / Wk</FieldLabel><input type="number" min={1} value={hoursWk} onChange={(e) => setHoursWk(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Working Wks / Yr</FieldLabel><input type="number" min={1} max={52} value={weeksYr} onChange={(e) => setWeeksYr(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Hourly Rate" value={`$${money(hourly)}/hr`} accent />
        <Stat label="8-Hr Day Rate" value={`$${money(hourly * 8)}/day`} />
        <Stat label="Billable Hours / Yr" value={totalHours.toLocaleString()} />
      </div>
    </PanelCard>
  );
}
