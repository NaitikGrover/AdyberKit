import { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

type UnitCategory =
  | 'length'
  | 'weight'
  | 'temperature'
  | 'area'
  | 'volume'
  | 'speed'
  | 'storage'
  | 'base';

interface LinearUnit {
  id: string;
  label: string;
  factor: number; // relative to base unit
}

const LINEAR_UNITS: Record<Exclude<UnitCategory, 'temperature' | 'base'>, LinearUnit[]> = {
  length: [
    { id: 'm', label: 'Meter (m)', factor: 1 },
    { id: 'km', label: 'Kilometer (km)', factor: 1000 },
    { id: 'cm', label: 'Centimeter (cm)', factor: 0.01 },
    { id: 'mm', label: 'Millimeter (mm)', factor: 0.001 },
    { id: 'mi', label: 'Mile (mi)', factor: 1609.344 },
    { id: 'yd', label: 'Yard (yd)', factor: 0.9144 },
    { id: 'ft', label: 'Foot (ft)', factor: 0.3048 },
    { id: 'in', label: 'Inch (in)', factor: 0.0254 },
  ],
  weight: [
    { id: 'kg', label: 'Kilogram (kg)', factor: 1 },
    { id: 'g', label: 'Gram (g)', factor: 0.001 },
    { id: 'mg', label: 'Milligram (mg)', factor: 0.000001 },
    { id: 'lb', label: 'Pound (lb)', factor: 0.45359237 },
    { id: 'oz', label: 'Ounce (oz)', factor: 0.028349523125 },
    { id: 't', label: 'Metric Ton (t)', factor: 1000 },
  ],
  area: [
    { id: 'm2', label: 'Square Meter (m²)', factor: 1 },
    { id: 'km2', label: 'Square Kilometer (km²)', factor: 1_000_000 },
    { id: 'ft2', label: 'Square Foot (ft²)', factor: 0.09290304 },
    { id: 'ac', label: 'Acre', factor: 4046.8564224 },
    { id: 'ha', label: 'Hectare (ha)', factor: 10000 },
  ],
  volume: [
    { id: 'L', label: 'Liter (L)', factor: 1 },
    { id: 'mL', label: 'Milliliter (mL)', factor: 0.001 },
    { id: 'm3', label: 'Cubic Meter (m³)', factor: 1000 },
    { id: 'gal', label: 'US Gallon (gal)', factor: 3.785411784 },
    { id: 'floz', label: 'US Fluid Oz (fl oz)', factor: 0.0295735295625 },
    { id: 'cup', label: 'US Cup', factor: 0.2365882365 },
  ],
  speed: [
    { id: 'mps', label: 'Meters / sec (m/s)', factor: 1 },
    { id: 'kph', label: 'Kilometers / hr (km/h)', factor: 1 / 3.6 },
    { id: 'mph', label: 'Miles / hr (mph)', factor: 0.44704 },
    { id: 'kn', label: 'Knot (kn)', factor: 0.5144444444 },
  ],
  storage: [
    { id: 'B', label: 'Byte (B)', factor: 1 },
    { id: 'KB', label: 'Kilobyte (KB, 1024)', factor: 1024 },
    { id: 'MB', label: 'Megabyte (MB, 1024²)', factor: 1024 ** 2 },
    { id: 'GB', label: 'Gigabyte (GB, 1024³)', factor: 1024 ** 3 },
    { id: 'TB', label: 'Terabyte (TB, 1024⁴)', factor: 1024 ** 4 },
    { id: 'PB', label: 'Petabyte (PB, 1024⁵)', factor: 1024 ** 5 },
    { id: 'kB_si', label: 'Kilobyte SI (kB, 1000)', factor: 1000 },
    { id: 'MB_si', label: 'Megabyte SI (MB, 1000²)', factor: 1e6 },
    { id: 'GB_si', label: 'Gigabyte SI (GB, 1000³)', factor: 1e9 },
    { id: 'TB_si', label: 'Terabyte SI (TB, 1000⁴)', factor: 1e12 },
    { id: 'bit', label: 'Bit (b)', factor: 0.125 },
  ],
};

const CATEGORIES: { id: UnitCategory; label: string }[] = [
  { id: 'length', label: 'Length' },
  { id: 'weight', label: 'Weight' },
  { id: 'temperature', label: 'Temperature' },
  { id: 'area', label: 'Area' },
  { id: 'volume', label: 'Volume' },
  { id: 'speed', label: 'Speed' },
  { id: 'storage', label: 'Digital Storage' },
  { id: 'base', label: 'Number Base' },
];

const TEMP_UNITS = [
  { id: 'C', label: 'Celsius (°C)' },
  { id: 'F', label: 'Fahrenheit (°F)' },
  { id: 'K', label: 'Kelvin (K)' },
];

const BASE_UNITS = [
  { id: '10', label: 'Decimal (Base 10)' },
  { id: '16', label: 'Hexadecimal (Base 16)' },
  { id: '2', label: 'Binary (Base 2)' },
  { id: '8', label: 'Octal (Base 8)' },
];

function convertTemp(val: number, from: string, to: string): number {
  let c = val;
  if (from === 'F') c = (val - 32) * (5 / 9);
  else if (from === 'K') c = val - 273.15;
  if (to === 'C') return c;
  if (to === 'F') return c * (9 / 5) + 32;
  return c + 273.15;
}

function formatNum(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) >= 1e12 || (Math.abs(n) > 0 && Math.abs(n) < 1e-6)) {
    return n.toExponential(6);
  }
  return parseFloat(n.toPrecision(10)).toString();
}

function getDefaultsForCategory(cat: UnitCategory): { from: string; to: string; val: string } {
  if (cat === 'temperature') return { from: 'C', to: 'F', val: '25' };
  if (cat === 'base') return { from: '10', to: '16', val: '255' };
  const list = LINEAR_UNITS[cat];
  return { from: list[0].id, to: list[1]?.id ?? list[0].id, val: '1' };
}

export function UnitConverterTool({
  defaultCategory = 'length',
  lockedCategory = false,
}: ToolProps & { defaultCategory?: UnitCategory; lockedCategory?: boolean }) {
  const initial = getDefaultsForCategory(defaultCategory);
  const [category, setCategory] = useState<UnitCategory>(defaultCategory);
  const [inputValue, setInputValue] = useState(initial.val);
  const [fromUnit, setFromUnit] = useState(initial.from);
  const [toUnit, setToUnit] = useState(initial.to);

  const unitOptions = useMemo(() => {
    if (category === 'temperature') return TEMP_UNITS;
    if (category === 'base') return BASE_UNITS;
    return LINEAR_UNITS[category];
  }, [category]);

  const handleCategoryChange = (next: UnitCategory) => {
    setCategory(next);
    if (next === 'temperature') {
      setFromUnit('C');
      setToUnit('F');
      setInputValue('25');
    } else if (next === 'base') {
      setFromUnit('10');
      setToUnit('16');
      setInputValue('255');
    } else {
      const list = LINEAR_UNITS[next];
      setFromUnit(list[0].id);
      setToUnit(list[1]?.id ?? list[0].id);
      setInputValue('1');
    }
  };

  const result = useMemo(() => {
    const trimmed = inputValue.trim();
    if (!trimmed) return '';
    if (category === 'base') {
      const parsed = parseInt(trimmed, Number(fromUnit));
      if (Number.isNaN(parsed)) return 'Invalid number for base';
      return parsed.toString(Number(toUnit)).toUpperCase();
    }
    const num = Number(trimmed);
    if (Number.isNaN(num)) return 'Invalid number';
    if (category === 'temperature') {
      return formatNum(convertTemp(num, fromUnit, toUnit));
    }
    const list = LINEAR_UNITS[category];
    const fromObj = list.find((u) => u.id === fromUnit);
    const toObj = list.find((u) => u.id === toUnit);
    if (!fromObj || !toObj) return '';
    return formatNum((num * fromObj.factor) / toObj.factor);
  }, [category, inputValue, fromUnit, toUnit]);

  const swapUnits = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  return (
    <div className="space-y-4">
      {!lockedCategory && (
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => handleCategoryChange(c.id)}
              className="h-8 px-3 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer"
              style={
                category === c.id
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-text)', borderColor: 'var(--accent)' }
                  : { backgroundColor: 'var(--bg-card)', color: 'var(--text-secondary)', borderColor: 'var(--border-hairline)' }
              }
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      <PanelCard className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
          <div className="space-y-2">
            <FieldLabel>From</FieldLabel>
            <select
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value)}
              className="w-full h-9 px-3 rounded-lg text-[13px] border outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              {unitOptions.map((u) => (
                <option key={u.id} value={u.id}>{u.label}</option>
              ))}
            </select>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-full h-11 px-3 rounded-lg text-[16px] font-mono-code tabular-nums border outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
          </div>

          <button
            type="button"
            onClick={swapUnits}
            className="h-10 w-10 rounded-lg border flex items-center justify-center self-center md:mb-0.5 cursor-pointer"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
            title="Swap units"
          >
            <ArrowLeftRight size={15} />
          </button>

          <div className="space-y-2">
            <FieldLabel>To</FieldLabel>
            <select
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value)}
              className="w-full h-9 px-3 rounded-lg text-[13px] border outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              {unitOptions.map((u) => (
                <option key={u.id} value={u.id}>{u.label}</option>
              ))}
            </select>
            <div
              className="w-full h-11 px-3 rounded-lg text-[16px] font-mono-code tabular-nums border flex items-center justify-between gap-2"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--accent)' }}
            >
              <span className="truncate font-semibold">{result || '—'}</span>
              <CopyButton text={result} />
            </div>
          </div>
        </div>
      </PanelCard>
    </div>
  );
}

export function createUnitConverter(defaultCategory: UnitCategory, lockedCategory = true) {
  return function ParameterizedUnitConverter(props: ToolProps) {
    return <UnitConverterTool {...props} defaultCategory={defaultCategory} lockedCategory={lockedCategory} />;
  };
}
