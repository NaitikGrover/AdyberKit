import { useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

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

// 1. BMI Calculator
export function BmiCalculatorTool(_props: ToolProps) {
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [weightKg, setWeightKg] = useState(72);
  const [heightCm, setHeightCm] = useState(176);
  const [weightLb, setWeightLb] = useState(160);
  const [heightIn, setHeightIn] = useState(69);

  const bmi = useMemo(() => {
    if (unit === 'metric') {
      const m = heightCm / 100;
      return m > 0 ? weightKg / (m * m) : 0;
    }
    return heightIn > 0 ? (703 * weightLb) / (heightIn * heightIn) : 0;
  }, [unit, weightKg, heightCm, weightLb, heightIn]);

  const category = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal weight' : bmi < 30 ? 'Overweight' : 'Obese';

  return (
    <PanelCard className="space-y-4">
      <div className="flex gap-1.5">
        {(['metric', 'imperial'] as const).map((u) => (
          <button key={u} type="button" onClick={() => setUnit(u)} className="h-8 px-3 rounded-lg text-[12px] font-medium border cursor-pointer capitalize" style={unit === u ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' } : inputStyle}>
            {u}
          </button>
        ))}
      </div>
      {unit === 'metric' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><FieldLabel>Weight (kg)</FieldLabel><input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
          <div><FieldLabel>Height (cm)</FieldLabel><input type="number" step="0.5" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><FieldLabel>Weight (lbs)</FieldLabel><input type="number" step="0.5" value={weightLb} onChange={(e) => setWeightLb(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
          <div><FieldLabel>Height (inches)</FieldLabel><input type="number" step="0.5" value={heightIn} onChange={(e) => setHeightIn(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Stat label="BMI" value={bmi > 0 ? bmi.toFixed(1) : '—'} accent />
        <Stat label="Category" value={bmi > 0 ? category : '—'} />
      </div>
    </PanelCard>
  );
}

// 2. Calorie / TDEE Calculator
export function CalorieCalculatorTool(_props: ToolProps) {
  const [sex, setSex] = useState<'male' | 'female'>('male');
  const [age, setAge] = useState(28);
  const [weightKg, setWeightKg] = useState(74);
  const [heightCm, setHeightCm] = useState(176);
  const [activity, setActivity] = useState(1.55);

  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
  const tdee = bmr * activity;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <FieldLabel>Sex</FieldLabel>
          <select value={sex} onChange={(e) => setSex(e.target.value as 'male' | 'female')} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
        <div><FieldLabel>Age</FieldLabel><input type="number" value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Weight (kg)</FieldLabel><input type="number" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Height (cm)</FieldLabel><input type="number" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div>
          <FieldLabel>Activity</FieldLabel>
          <select value={activity} onChange={(e) => setActivity(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle}>
            <option value={1.2}>Sedentary (1.2×)</option>
            <option value={1.375}>Light (1.375×)</option>
            <option value={1.55}>Moderate (1.55×)</option>
            <option value={1.725}>Very Active (1.725×)</option>
            <option value={1.9}>Athlete (1.9×)</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Maintenance (TDEE)" value={`${Math.round(tdee)} kcal`} accent />
        <Stat label="BMR (Resting)" value={`${Math.round(bmr)} kcal`} />
        <Stat label="Mild Cut (-300)" value={`${Math.round(tdee - 300)} kcal`} />
        <Stat label="Lean Bulk (+300)" value={`${Math.round(tdee + 300)} kcal`} />
      </div>
    </PanelCard>
  );
}

// 3. Age Calculator
export function AgeCalculatorTool(_props: ToolProps) {
  const [dob, setDob] = useState('1996-06-15');

  const stats = useMemo(() => {
    const birth = new Date(`${dob}T00:00:00`);
    const now = new Date();
    if (Number.isNaN(birth.getTime()) || birth > now) return null;

    let years = now.getFullYear() - birth.getFullYear();
    let months = now.getMonth() - birth.getMonth();
    let days = now.getDate() - birth.getDate();
    if (days < 0) {
      months--;
      const prevMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
      days += prevMonthDays;
    }
    if (months < 0) {
      years--;
      months += 12;
    }
    const totalDays = Math.floor((now.getTime() - birth.getTime()) / 86_400_000);
    const nextBday = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
    if (nextBday < now) nextBday.setFullYear(now.getFullYear() + 1);
    const daysUntilBday = Math.ceil((nextBday.getTime() - now.getTime()) / 86_400_000);
    return { exact: `${years}y ${months}m ${days}d`, totalDays, totalWeeks: Math.floor(totalDays / 7), daysUntilBday };
  }, [dob]);

  return (
    <PanelCard className="space-y-4">
      <div>
        <FieldLabel>Date of Birth</FieldLabel>
        <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full h-10 px-3 rounded-lg border text-[13px]" style={inputStyle} />
      </div>
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat label="Exact Age" value={stats.exact} accent />
          <Stat label="Total Days" value={stats.totalDays.toLocaleString()} />
          <Stat label="Total Weeks" value={stats.totalWeeks.toLocaleString()} />
          <Stat label="Next Birthday" value={`${stats.daysUntilBday} days`} />
        </div>
      )}
    </PanelCard>
  );
}

// 4. Fuel Cost Calculator
export function FuelCostCalculatorTool(_props: ToolProps) {
  const [distance, setDistance] = useState(350);
  const [efficiency, setEfficiency] = useState(7.5); // L/100km
  const [pricePerLiter, setPricePerLiter] = useState(1.65);

  const fuelNeeded = (distance / 100) * efficiency;
  const totalCost = fuelNeeded * pricePerLiter;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Trip Distance (km)</FieldLabel><input type="number" step="any" value={distance} onChange={(e) => setDistance(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Consumption (L / 100km)</FieldLabel><input type="number" step="0.1" value={efficiency} onChange={(e) => setEfficiency(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Fuel Price ($ / L)</FieldLabel><input type="number" step="0.01" value={pricePerLiter} onChange={(e) => setPricePerLiter(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Estimated Trip Cost" value={`$${totalCost.toFixed(2)}`} accent />
        <Stat label="Fuel Needed" value={`${fuelNeeded.toFixed(2)} L`} />
        <Stat label="Cost / km" value={`$${distance > 0 ? (totalCost / distance).toFixed(3) : '0.000'}`} />
      </div>
    </PanelCard>
  );
}

// 5. Electricity Cost Calculator
export function ElectricityCostCalculatorTool(_props: ToolProps) {
  const [watts, setWatts] = useState(750);
  const [hoursDay, setHoursDay] = useState(8);
  const [rateKwh, setRateKwh] = useState(0.16);

  const dailyKwh = (watts * hoursDay) / 1000;
  const monthlyCost = dailyKwh * 30 * rateKwh;
  const yearlyCost = dailyKwh * 365 * rateKwh;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Power Draw (Watts)</FieldLabel><input type="number" value={watts} onChange={(e) => setWatts(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Hours / Day</FieldLabel><input type="number" step="0.5" max={24} value={hoursDay} onChange={(e) => setHoursDay(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Rate ($ / kWh)</FieldLabel><input type="number" step="0.01" value={rateKwh} onChange={(e) => setRateKwh(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Monthly Cost (30d)" value={`$${monthlyCost.toFixed(2)}`} accent />
        <Stat label="Yearly Cost" value={`$${yearlyCost.toFixed(2)}`} />
        <Stat label="Daily Energy" value={`${dailyKwh.toFixed(2)} kWh`} />
      </div>
    </PanelCard>
  );
}

// 6. Pace Calculator
function fmtPace(minPerUnit: number): string {
  if (!Number.isFinite(minPerUnit) || minPerUnit <= 0) return '—';
  const m = Math.floor(minPerUnit);
  const s = Math.round((minPerUnit - m) * 60);
  return `${m}:${String(s === 60 ? 0 : s).padStart(2, '0')}`;
}

export function PaceCalculatorTool(_props: ToolProps) {
  const [distKm, setDistKm] = useState(10);
  const [mins, setMins] = useState(50);
  const [secs, setSecs] = useState(0);

  const totalMins = mins + secs / 60;
  const paceKm = distKm > 0 ? totalMins / distKm : 0;
  const paceMi = distKm > 0 ? totalMins / (distKm / 1.609344) : 0;
  const speedKph = totalMins > 0 ? (distKm / totalMins) * 60 : 0;

  return (
    <PanelCard className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><FieldLabel>Distance (km)</FieldLabel><input type="number" step="0.1" value={distKm} onChange={(e) => setDistKm(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Time (Minutes)</FieldLabel><input type="number" min={0} value={mins} onChange={(e) => setMins(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
        <div><FieldLabel>Time (Seconds)</FieldLabel><input type="number" min={0} max={59} value={secs} onChange={(e) => setSecs(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border text-[13px]" style={inputStyle} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Stat label="Pace (/ km)" value={`${fmtPace(paceKm)} /km`} accent />
        <Stat label="Pace (/ mile)" value={`${fmtPace(paceMi)} /mi`} />
        <Stat label="Average Speed" value={`${speedKph.toFixed(2)} km/h`} />
      </div>
    </PanelCard>
  );
}
