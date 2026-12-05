import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, BarChart3, LineChart, PieChart } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, FileDropZone, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';
import { detectDelimiter, escapeCsvCell, parseDelimited, SAMPLE_CSV } from './CsvStudio';

function downloadText(content: string, filename: string, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function serializeCsv(headers: string[], rows: string[][], delimiter = ','): string {
  return [headers, ...rows]
    .map((r) => r.map((c) => escapeCsvCell(c, delimiter)).join(delimiter))
    .join('\n');
}

function useCsvInput(initialText?: string | null, initialFile?: File | null, fallback = SAMPLE_CSV) {
  const [raw, setRaw] = useState<string>(initialText || fallback);
  const [delimiter, setDelimiter] = useState<string>(() => detectDelimiter(initialText || fallback));

  useEffect(() => {
    if (initialText) {
      setRaw(initialText);
      setDelimiter(detectDelimiter(initialText));
    }
  }, [initialText]);

  useEffect(() => {
    if (!initialFile) return;
    initialFile.text().then((txt) => {
      setRaw(txt);
      setDelimiter(detectDelimiter(txt));
    }).catch(() => {});
  }, [initialFile]);

  const parsed = useMemo(() => {
    const rows = parseDelimited(raw, delimiter);
    const headers = rows[0] || [];
    const dataRows = rows.slice(1).map((r) => headers.map((_, i) => r[i] ?? ''));
    return { headers, rows: dataRows };
  }, [raw, delimiter]);

  return { raw, setRaw, delimiter, setDelimiter, parsed };
}

function CsvInputPanel({
  raw,
  setRaw,
  setDelimiter,
  label = 'CSV Input',
}: {
  raw: string;
  setRaw: (v: string) => void;
  setDelimiter?: (d: string) => void;
  label?: string;
}) {
  return (
    <PanelCard>
      <div className="flex items-center justify-between gap-2 mb-2">
        <FieldLabel>{label}</FieldLabel>
        <button
          type="button"
          onClick={() => {
            setRaw(SAMPLE_CSV);
            setDelimiter?.(',');
          }}
          className="text-[12px] underline cursor-pointer"
          style={{ color: 'var(--text-muted)' }}
        >
          Sample
        </button>
      </div>
      <FileDropZone
        compact
        accept=".csv,.tsv,.txt"
        title="Drop CSV/TSV file or click to browse"
        onFiles={(files) => {
          files[0].text().then((txt) => {
            setRaw(txt);
            setDelimiter?.(detectDelimiter(txt));
          }).catch(() => {});
        }}
      />
      <textarea
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        rows={7}
        spellCheck={false}
        className="w-full mt-3 rounded-lg border p-3 font-mono-code text-[12px] outline-none resize-y"
        style={{
          backgroundColor: 'var(--bg-raised)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      />
    </PanelCard>
  );
}

/* 1. CSV Analyzer */
export function CsvAnalyzerTool({ initialFile, initialText, onStatusChange }: ToolProps) {
  const { raw, setRaw, setDelimiter, parsed } = useCsvInput(initialText, initialFile);

  const columnStats = useMemo(() => {
    return parsed.headers.map((header, idx) => {
      const vals = parsed.rows.map((r) => (r[idx] ?? '').trim());
      const emptyCount = vals.filter((v) => v === '' || v.toLowerCase() === 'null' || v.toLowerCase() === 'na').length;
      const nonEmpty = vals.filter((v) => v !== '' && v.toLowerCase() !== 'null' && v.toLowerCase() !== 'na');
      const uniqueCount = new Set(nonEmpty).size;
      const nums = nonEmpty.map(Number).filter((n) => Number.isFinite(n) && nonEmpty[0] !== '');
      const isNumeric = nonEmpty.length > 0 && nums.length === nonEmpty.length;
      const isBoolean = nonEmpty.length > 0 && nonEmpty.every((v) => /^(true|false|yes|no|0|1)$/i.test(v));
      const type = isNumeric ? 'Number' : isBoolean ? 'Boolean' : 'String';
      const min = isNumeric ? Math.min(...nums) : null;
      const max = isNumeric ? Math.max(...nums) : null;
      const mean = isNumeric ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
      return { header: header || `Col ${idx + 1}`, type, nonEmpty: nonEmpty.length, emptyCount, uniqueCount, min, max, mean };
    });
  }, [parsed]);

  useEffect(() => {
    onStatusChange?.(`${parsed.rows.length} rows × ${parsed.headers.length} columns analyzed`);
  }, [parsed, onStatusChange]);

  return (
    <div className="space-y-4">
      <CsvInputPanel raw={raw} setRaw={setRaw} setDelimiter={setDelimiter} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Rows', value: parsed.rows.length },
          { label: 'Columns', value: parsed.headers.length },
          { label: 'Total Cells', value: parsed.rows.length * parsed.headers.length },
          { label: 'Missing Cells', value: columnStats.reduce((a, c) => a + c.emptyCount, 0) },
        ].map((s) => (
          <PanelCard key={s.label}>
            <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{s.label}</div>
            <div className="text-[20px] font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>{s.value}</div>
          </PanelCard>
        ))}
      </div>
      <PanelCard>
        <FieldLabel>Column Profiling</FieldLabel>
        <div className="overflow-x-auto">
          <table className="w-full text-[12px] border-collapse">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
                <th className="text-left py-2 pr-3">Column</th>
                <th className="text-left py-2 pr-3">Type</th>
                <th className="text-right py-2 pr-3">Non-Empty</th>
                <th className="text-right py-2 pr-3">Missing</th>
                <th className="text-right py-2 pr-3">Unique</th>
                <th className="text-right py-2 pr-3">Min</th>
                <th className="text-right py-2 pr-3">Max</th>
                <th className="text-right py-2">Mean</th>
              </tr>
            </thead>
            <tbody>
              {columnStats.map((c) => (
                <tr key={c.header} className="border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                  <td className="py-2 pr-3 font-medium" style={{ color: 'var(--text-primary)' }}>{c.header}</td>
                  <td className="py-2 pr-3"><span className="px-2 py-0.5 rounded text-[11px]" style={{ backgroundColor: 'var(--bg-raised)', color: 'var(--text-secondary)' }}>{c.type}</span></td>
                  <td className="py-2 pr-3 text-right font-mono-code">{c.nonEmpty}</td>
                  <td className="py-2 pr-3 text-right font-mono-code">{c.emptyCount}</td>
                  <td className="py-2 pr-3 text-right font-mono-code">{c.uniqueCount}</td>
                  <td className="py-2 pr-3 text-right font-mono-code">{c.min !== null ? c.min.toLocaleString() : '—'}</td>
                  <td className="py-2 pr-3 text-right font-mono-code">{c.max !== null ? c.max.toLocaleString() : '—'}</td>
                  <td className="py-2 text-right font-mono-code">{c.mean !== null ? c.mean.toFixed(2) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PanelCard>
    </div>
  );
}

/* 2. CSV Cleaner */
export function CsvCleanerTool({ initialFile, initialText, onStatusChange }: ToolProps) {
  const { raw, setRaw, delimiter, setDelimiter } = useCsvInput(initialText, initialFile);
  const [trimCells, setTrimCells] = useState(true);
  const [removeEmptyRows, setRemoveEmptyRows] = useState(true);
  const [collapseSpaces, setCollapseSpaces] = useState(true);
  const [deduplicate, setDeduplicate] = useState(false);

  const cleaned = useMemo(() => {
    const cleanText = raw.replace(/^\uFEFF/, '');
    let rows = parseDelimited(cleanText, delimiter);
    rows = rows.map((row) =>
      row.map((cell) => {
        let val = cell;
        if (trimCells) val = val.trim();
        if (collapseSpaces) val = val.replace(/\s+/g, ' ');
        return val;
      })
    );
    if (removeEmptyRows) {
      rows = rows.filter((r) => r.some((c) => c.trim() !== ''));
    }
    if (deduplicate && rows.length > 1) {
      const seen = new Set<string>();
      const header = rows[0];
      const body = rows.slice(1).filter((r) => {
        const key = JSON.stringify(r);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      rows = [header, ...body];
    }
    return rows.map((r) => r.map((c) => escapeCsvCell(c, delimiter)).join(delimiter)).join('\n');
  }, [raw, delimiter, trimCells, removeEmptyRows, collapseSpaces, deduplicate]);

  useEffect(() => {
    onStatusChange?.(`Cleaned CSV (${cleaned.split('\n').length} lines)`);
  }, [cleaned, onStatusChange]);

  return (
    <div className="space-y-4">
      <CsvInputPanel raw={raw} setRaw={setRaw} setDelimiter={setDelimiter} />
      <PanelCard>
        <div className="flex flex-wrap gap-4 text-[13px]">
          {[
            ['Trim whitespace', trimCells, setTrimCells],
            ['Remove empty rows', removeEmptyRows, setRemoveEmptyRows],
            ['Collapse multiple spaces', collapseSpaces, setCollapseSpaces],
            ['Remove duplicate rows', deduplicate, setDeduplicate],
          ].map(([label, val, setter]) => (
            <label key={label as string} className="inline-flex items-center gap-2 cursor-pointer" style={{ color: 'var(--text-primary)' }}>
              <input type="checkbox" checked={val as boolean} onChange={(e) => (setter as (v: boolean) => void)(e.target.checked)} />
              <span>{label as string}</span>
            </label>
          ))}
        </div>
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Cleaned CSV Output</FieldLabel>
          <div className="flex items-center gap-2">
            <CopyButton text={cleaned} />
            <DownloadButton onClick={() => downloadText(cleaned, 'cleaned.csv')} />
          </div>
        </div>
        <textarea
          readOnly
          value={cleaned}
          rows={9}
          className="w-full rounded-lg border p-3 font-mono-code text-[12px] outline-none"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        />
      </PanelCard>
    </div>
  );
}

/* 3. CSV Chart (Real SVG Bar / Line / Pie chart) */
const CHART_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];

export function CsvChartTool({ initialFile, initialText, onStatusChange }: ToolProps) {
  const { raw, setRaw, setDelimiter, parsed } = useCsvInput(initialText, initialFile);
  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie'>('bar');
  const [labelCol, setLabelCol] = useState<number>(0);
  const [valueCol, setValueCol] = useState<number>(3);
  const [agg, setAgg] = useState<'raw' | 'sum' | 'avg' | 'count'>('sum');
  const [hovered, setHovered] = useState<number | null>(null);

  useEffect(() => {
    if (parsed.headers.length > 0 && valueCol >= parsed.headers.length) {
      const numericIdx = parsed.headers.findIndex((_, idx) =>
        parsed.rows.some((r) => Number.isFinite(Number(r[idx])) && r[idx]?.trim() !== '')
      );
      setValueCol(numericIdx >= 0 ? numericIdx : 0);
    }
  }, [parsed, valueCol]);

  const series = useMemo(() => {
    const map = new Map<string, number[]>();
    parsed.rows.forEach((row, idx) => {
      const label = (row[labelCol] || `Row ${idx + 1}`).trim();
      const num = Number(row[valueCol]);
      const val = Number.isFinite(num) ? num : 0;
      if (agg === 'raw') {
        map.set(`${label} (#${idx + 1})`, [val]);
      } else {
        const arr = map.get(label) || [];
        arr.push(val);
        map.set(label, arr);
      }
    });
    return Array.from(map.entries())
      .map(([label, vals]) => {
        let value = 0;
        if (agg === 'count') value = vals.length;
        else if (agg === 'avg') value = vals.reduce((a, b) => a + b, 0) / vals.length;
        else value = vals.reduce((a, b) => a + b, 0);
        return { label, value };
      })
      .slice(0, 24);
  }, [parsed, labelCol, valueCol, agg]);

  useEffect(() => {
    onStatusChange?.(`Rendering ${chartType} chart with ${series.length} data points`);
  }, [chartType, series.length, onStatusChange]);

  const width = 680;
  const height = 320;
  const pad = { top: 24, right: 24, bottom: 56, left: 60 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const maxVal = Math.max(1, ...series.map((d) => d.value));
  const totalVal = series.reduce((a, d) => a + Math.max(0, d.value), 0) || 1;

  const svgMarkup = useMemo(() => {
    const el = document.getElementById('csv-chart-svg');
    return el ? el.outerHTML : '';
  }, [series, chartType]);

  return (
    <div className="space-y-4">
      <CsvInputPanel raw={raw} setRaw={setRaw} setDelimiter={setDelimiter} />
      <PanelCard>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <FieldLabel>Chart Type</FieldLabel>
            <div className="flex gap-1">
              {([
                ['bar', 'Bar', BarChart3],
                ['line', 'Line', LineChart],
                ['pie', 'Pie', PieChart],
              ] as const).map(([id, name, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setChartType(id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 rounded-lg text-[12px] font-medium border cursor-pointer"
                  style={{
                    backgroundColor: chartType === id ? 'var(--accent)' : 'var(--bg-raised)',
                    color: chartType === id ? 'var(--accent-text)' : 'var(--text-primary)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <Icon size={13} />
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <FieldLabel>Label Column</FieldLabel>
            <select
              value={labelCol}
              onChange={(e) => setLabelCol(Number(e.target.value))}
              className="w-full h-8 rounded-lg border px-2 text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              {parsed.headers.map((h, i) => <option key={i} value={i}>{h || `Col ${i + 1}`}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel>Value Column</FieldLabel>
            <select
              value={valueCol}
              onChange={(e) => setValueCol(Number(e.target.value))}
              className="w-full h-8 rounded-lg border px-2 text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              {parsed.headers.map((h, i) => <option key={i} value={i}>{h || `Col ${i + 1}`}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel>Aggregation</FieldLabel>
            <select
              value={agg}
              onChange={(e) => setAgg(e.target.value as typeof agg)}
              className="w-full h-8 rounded-lg border px-2 text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              <option value="sum">Sum</option>
              <option value="avg">Average</option>
              <option value="count">Count</option>
              <option value="raw">Raw Rows</option>
            </select>
          </div>
        </div>
      </PanelCard>

      <PanelCard>
        <div className="flex items-center justify-between mb-3">
          <FieldLabel>SVG Chart Preview {hovered !== null && series[hovered] ? `— ${series[hovered].label}: ${series[hovered].value.toLocaleString()}` : ''}</FieldLabel>
          <DownloadButton
            label="Download SVG"
            onClick={() => {
              const el = document.getElementById('csv-chart-svg');
              if (el) downloadText(el.outerHTML, 'chart.svg', 'image/svg+xml');
              else if (svgMarkup) downloadText(svgMarkup, 'chart.svg', 'image/svg+xml');
            }}
          />
        </div>
        <div className="overflow-x-auto">
          <svg id="csv-chart-svg" viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[740px] mx-auto block" xmlns="http://www.w3.org/2000/svg">
            {chartType !== 'pie' && (
              <>
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = pad.top + innerH * (1 - t);
                  const val = maxVal * t;
                  return (
                    <g key={t}>
                      <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="currentColor" strokeOpacity={0.12} />
                      <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="currentColor" opacity={0.6}>
                        {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val.toFixed(0)}
                      </text>
                    </g>
                  );
                })}
                <line x1={pad.left} y1={pad.top + innerH} x2={width - pad.right} y2={pad.top + innerH} stroke="currentColor" strokeOpacity={0.25} />
              </>
            )}

            {chartType === 'bar' && series.map((d, i) => {
              const barW = Math.max(8, (innerW / Math.max(1, series.length)) * 0.64);
              const step = innerW / Math.max(1, series.length);
              const x = pad.left + step * i + (step - barW) / 2;
              const h = Math.max(2, (Math.max(0, d.value) / maxVal) * innerH);
              const y = pad.top + innerH - h;
              const color = CHART_COLORS[i % CHART_COLORS.length];
              return (
                <g key={d.label} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} className="cursor-pointer">
                  <rect x={x} y={y} width={barW} height={h} rx={4} fill={color} opacity={hovered === null || hovered === i ? 0.9 : 0.45} />
                  <text x={x + barW / 2} y={pad.top + innerH + 16} textAnchor="middle" fontSize="10" fill="currentColor" opacity={0.75}>
                    {d.label.length > 10 ? `${d.label.slice(0, 9)}…` : d.label}
                  </text>
                </g>
              );
            })}

            {chartType === 'line' && series.length > 0 && (() => {
              const pts = series.map((d, i) => {
                const x = pad.left + (series.length === 1 ? innerW / 2 : (i / (series.length - 1)) * innerW);
                const y = pad.top + innerH - (Math.max(0, d.value) / maxVal) * innerH;
                return { x, y, ...d };
              });
              const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
              return (
                <>
                  <path d={pathD} fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinejoin="round" />
                  {pts.map((p, i) => (
                    <g key={p.label} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} className="cursor-pointer">
                      <circle cx={p.x} cy={p.y} r={hovered === i ? 6 : 4} fill="#6366f1" stroke="#fff" strokeWidth="1.5" />
                      <text x={p.x} y={pad.top + innerH + 16} textAnchor="middle" fontSize="10" fill="currentColor" opacity={0.75}>
                        {p.label.length > 9 ? `${p.label.slice(0, 8)}…` : p.label}
                      </text>
                    </g>
                  ))}
                </>
              );
            })()}

            {chartType === 'pie' && (() => {
              const cx = 210;
              const cy = height / 2;
              const r = 115;
              let startAngle = -Math.PI / 2;
              return (
                <>
                  {series.map((d, i) => {
                    const slice = (Math.max(0, d.value) / totalVal) * Math.PI * 2;
                    const endAngle = startAngle + slice;
                    const x1 = cx + r * Math.cos(startAngle);
                    const y1 = cy + r * Math.sin(startAngle);
                    const x2 = cx + r * Math.cos(endAngle);
                    const y2 = cy + r * Math.sin(endAngle);
                    const largeArc = slice > Math.PI ? 1 : 0;
                    const path = series.length === 1
                      ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
                      : `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
                    startAngle = endAngle;
                    const color = CHART_COLORS[i % CHART_COLORS.length];
                    return (
                      <g key={d.label} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} className="cursor-pointer">
                        <path d={path} fill={color} opacity={hovered === null || hovered === i ? 0.92 : 0.45} stroke="#fff" strokeWidth="1.5" />
                      </g>
                    );
                  })}
                  {series.slice(0, 12).map((d, i) => (
                    <g key={`leg-${d.label}`} transform={`translate(360, ${28 + i * 22})`}>
                      <rect width="12" height="12" rx="3" fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      <text x="18" y="10" fontSize="11" fill="currentColor">
                        {d.label} ({((Math.max(0, d.value) / totalVal) * 100).toFixed(1)}%)
                      </text>
                    </g>
                  ))}
                </>
              );
            })()}
          </svg>
        </div>
      </PanelCard>
    </div>
  );
}

/* 4. CSV Duplicates */
export function CsvDuplicatesTool({ initialFile, initialText, onStatusChange }: ToolProps) {
  const { raw, setRaw, delimiter, setDelimiter, parsed } = useCsvInput(initialText, initialFile);
  const [keyCol, setKeyCol] = useState<number>(-1); // -1 = all columns
  const [keepMode, setKeepMode] = useState<'first' | 'last'>('first');

  const result = useMemo(() => {
    const getKey = (r: string[]) => (keyCol === -1 ? JSON.stringify(r) : (r[keyCol] ?? '').trim());
    const seen = new Map<string, number>();
    const dupRows: string[][] = [];
    const kept: string[][] = [];

    const ordered = keepMode === 'last' ? [...parsed.rows].reverse() : parsed.rows;
    ordered.forEach((r) => {
      const k = getKey(r);
      if (seen.has(k)) {
        dupRows.push(r);
      } else {
        seen.set(k, 1);
        kept.push(r);
      }
    });
    const finalRows = keepMode === 'last' ? kept.reverse() : kept;
    const output = serializeCsv(parsed.headers, finalRows, delimiter);
    return { dupCount: dupRows.length, keptCount: finalRows.length, output };
  }, [parsed, keyCol, keepMode, delimiter]);

  useEffect(() => {
    onStatusChange?.(`${result.dupCount} duplicates removed (${result.keptCount} unique rows)`);
  }, [result, onStatusChange]);

  return (
    <div className="space-y-4">
      <CsvInputPanel raw={raw} setRaw={setRaw} setDelimiter={setDelimiter} />
      <PanelCard>
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <FieldLabel>Match Duplicates By</FieldLabel>
            <select
              value={keyCol}
              onChange={(e) => setKeyCol(Number(e.target.value))}
              className="h-8 rounded-lg border px-2.5 text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              <option value={-1}>Entire Row (All Columns)</option>
              {parsed.headers.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel>Keep</FieldLabel>
            <select
              value={keepMode}
              onChange={(e) => setKeepMode(e.target.value as 'first' | 'last')}
              className="h-8 rounded-lg border px-2.5 text-[13px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              <option value="first">First Occurrence</option>
              <option value="last">Last Occurrence</option>
            </select>
          </div>
          <div className="text-[12px] mt-4" style={{ color: 'var(--text-secondary)' }}>
            Removed <strong>{result.dupCount}</strong> duplicate(s), kept <strong>{result.keptCount}</strong> row(s).
          </div>
        </div>
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Deduplicated CSV</FieldLabel>
          <div className="flex items-center gap-2">
            <CopyButton text={result.output} />
            <DownloadButton onClick={() => downloadText(result.output, 'deduplicated.csv')} />
          </div>
        </div>
        <textarea readOnly value={result.output} rows={8} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
      </PanelCard>
    </div>
  );
}

/* 5. CSV Missing Values */
export function CsvMissingTool({ initialFile, initialText, onStatusChange }: ToolProps) {
  const { raw, setRaw, delimiter, setDelimiter, parsed } = useCsvInput(
    initialText,
    initialFile,
    `id,name,score,city\n1,Ada,95,London\n2,Alan,,Cambridge\n3,Grace,88,\n4,,91,New York`
  );
  const [strategy, setStrategy] = useState<'fill' | 'mean' | 'ffill' | 'drop'>('fill');
  const [fillValue, setFillValue] = useState('N/A');

  const result = useMemo(() => {
    const isEmpty = (v: string) => {
      const t = v.trim();
      return t === '' || /^(null|na|n\/a|nan|undefined)$/i.test(t);
    };
    const colMeans = parsed.headers.map((_, idx) => {
      const nums = parsed.rows.map((r) => Number(r[idx])).filter((n) => Number.isFinite(n));
      return nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2) : fillValue;
    });

    let missingCount = 0;
    parsed.rows.forEach((r) => r.forEach((c) => { if (isEmpty(c)) missingCount++; }));

    let outRows: string[][] = [];
    if (strategy === 'drop') {
      outRows = parsed.rows.filter((r) => r.every((c) => !isEmpty(c)));
    } else if (strategy === 'ffill') {
      const prev = new Array(parsed.headers.length).fill('');
      outRows = parsed.rows.map((r) =>
        r.map((c, idx) => {
          if (!isEmpty(c)) { prev[idx] = c; return c; }
          return prev[idx] || fillValue;
        })
      );
    } else {
      outRows = parsed.rows.map((r) =>
        r.map((c, idx) => (isEmpty(c) ? (strategy === 'mean' ? colMeans[idx] : fillValue) : c))
      );
    }

    return { missingCount, output: serializeCsv(parsed.headers, outRows, delimiter) };
  }, [parsed, strategy, fillValue, delimiter]);

  useEffect(() => {
    onStatusChange?.(`${result.missingCount} missing cells handled (${strategy})`);
  }, [result.missingCount, strategy, onStatusChange]);

  return (
    <div className="space-y-4">
      <CsvInputPanel raw={raw} setRaw={setRaw} setDelimiter={setDelimiter} />
      <PanelCard>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <FieldLabel>Missing Value Strategy</FieldLabel>
            <select value={strategy} onChange={(e) => setStrategy(e.target.value as typeof strategy)} className="h-8 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
              <option value="fill">Fill with constant</option>
              <option value="mean">Fill numeric columns with Mean</option>
              <option value="ffill">Forward Fill (previous row)</option>
              <option value="drop">Drop rows with missing values</option>
            </select>
          </div>
          {strategy !== 'drop' && (
            <div>
              <FieldLabel>Fallback / Fill Value</FieldLabel>
              <input value={fillValue} onChange={(e) => setFillValue(e.target.value)} className="h-8 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
            </div>
          )}
          <div className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
            Detected <strong>{result.missingCount}</strong> missing cell(s).
          </div>
        </div>
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Result CSV</FieldLabel>
          <div className="flex items-center gap-2">
            <CopyButton text={result.output} />
            <DownloadButton onClick={() => downloadText(result.output, 'filled.csv')} />
          </div>
        </div>
        <textarea readOnly value={result.output} rows={8} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
      </PanelCard>
    </div>
  );
}

/* 6. CSV Split Column */
export function CsvSplitColumnTool({ initialFile, initialText, onStatusChange }: ToolProps) {
  const { raw, setRaw, delimiter, setDelimiter, parsed } = useCsvInput(initialText, initialFile);
  const [colIdx, setColIdx] = useState(1);
  const [splitBy, setSplitBy] = useState(' ');
  const [dropSource, setDropSource] = useState(false);

  const output = useMemo(() => {
    if (!parsed.headers.length) return '';
    const safeIdx = Math.min(colIdx, parsed.headers.length - 1);
    const partsPerRow = parsed.rows.map((r) => (r[safeIdx] ?? '').split(splitBy || ' '));
    const maxParts = Math.max(2, ...partsPerRow.map((p) => p.length));
    const baseName = parsed.headers[safeIdx] || `col_${safeIdx + 1}`;
    const newColNames = Array.from({ length: maxParts }, (_, i) => `${baseName}_${i + 1}`);
    const nextHeaders = [
      ...parsed.headers.slice(0, safeIdx),
      ...(dropSource ? [] : [parsed.headers[safeIdx]]),
      ...newColNames,
      ...parsed.headers.slice(safeIdx + 1),
    ];
    const nextRows = parsed.rows.map((r, ri) => {
      const parts = Array.from({ length: maxParts }, (_, pi) => partsPerRow[ri][pi] ?? '');
      return [
        ...r.slice(0, safeIdx),
        ...(dropSource ? [] : [r[safeIdx]]),
        ...parts,
        ...r.slice(safeIdx + 1),
      ];
    });
    return serializeCsv(nextHeaders, nextRows, delimiter);
  }, [parsed, colIdx, splitBy, dropSource, delimiter]);

  useEffect(() => {
    onStatusChange?.('Split column into multiple columns');
  }, [output, onStatusChange]);

  return (
    <div className="space-y-4">
      <CsvInputPanel raw={raw} setRaw={setRaw} setDelimiter={setDelimiter} />
      <PanelCard>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <FieldLabel>Column to Split</FieldLabel>
            <select value={colIdx} onChange={(e) => setColIdx(Number(e.target.value))} className="h-8 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
              {parsed.headers.map((h, i) => <option key={i} value={i}>{h || `Col ${i + 1}`}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel>Split Delimiter</FieldLabel>
            <input value={splitBy} onChange={(e) => setSplitBy(e.target.value)} className="h-8 w-28 rounded-lg border px-2.5 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer pb-1" style={{ color: 'var(--text-primary)' }}>
            <input type="checkbox" checked={dropSource} onChange={(e) => setDropSource(e.target.checked)} />
            <span>Drop original column</span>
          </label>
        </div>
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Output CSV</FieldLabel>
          <div className="flex items-center gap-2">
            <CopyButton text={output} />
            <DownloadButton onClick={() => downloadText(output, 'split-columns.csv')} />
          </div>
        </div>
        <textarea readOnly value={output} rows={8} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
      </PanelCard>
    </div>
  );
}

/* 7. CSV Merge Columns */
export function CsvMergeColumnsTool({ initialFile, initialText, onStatusChange }: ToolProps) {
  const { raw, setRaw, delimiter, setDelimiter, parsed } = useCsvInput(initialText, initialFile);
  const [selectedCols, setSelectedCols] = useState<number[]>([1, 2]);
  const [separator, setSeparator] = useState(' - ');
  const [newColName, setNewColName] = useState('merged');
  const [dropSources, setDropSources] = useState(false);

  const toggleCol = (idx: number) => {
    setSelectedCols((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));
  };

  const output = useMemo(() => {
    if (!parsed.headers.length) return '';
    const dropSet = new Set(dropSources ? selectedCols : []);
    const nextHeaders = [
      ...parsed.headers.filter((_, i) => !dropSet.has(i)),
      newColName || 'merged',
    ];
    const nextRows = parsed.rows.map((r) => {
      const mergedVal = selectedCols.map((i) => r[i] ?? '').filter((v) => v !== '').join(separator);
      return [...r.filter((_, i) => !dropSet.has(i)), mergedVal];
    });
    return serializeCsv(nextHeaders, nextRows, delimiter);
  }, [parsed, selectedCols, separator, newColName, dropSources, delimiter]);

  useEffect(() => {
    onStatusChange?.(`Merged ${selectedCols.length} columns into "${newColName}"`);
  }, [selectedCols.length, newColName, onStatusChange]);

  return (
    <div className="space-y-4">
      <CsvInputPanel raw={raw} setRaw={setRaw} setDelimiter={setDelimiter} />
      <PanelCard>
        <FieldLabel>Select Columns to Merge (in order)</FieldLabel>
        <div className="flex flex-wrap gap-2 mb-3">
          {parsed.headers.map((h, i) => (
            <button
              key={i}
              type="button"
              onClick={() => toggleCol(i)}
              className="px-2.5 py-1 rounded-md text-[12px] border cursor-pointer"
              style={{
                backgroundColor: selectedCols.includes(i) ? 'var(--accent)' : 'var(--bg-raised)',
                color: selectedCols.includes(i) ? 'var(--accent-text)' : 'var(--text-primary)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              {h || `Col ${i + 1}`}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <FieldLabel>New Column Name</FieldLabel>
            <input value={newColName} onChange={(e) => setNewColName(e.target.value)} className="h-8 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>Separator</FieldLabel>
            <input value={separator} onChange={(e) => setSeparator(e.target.value)} className="h-8 w-28 rounded-lg border px-2.5 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer pb-1" style={{ color: 'var(--text-primary)' }}>
            <input type="checkbox" checked={dropSources} onChange={(e) => setDropSources(e.target.checked)} />
            <span>Drop source columns</span>
          </label>
        </div>
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Output CSV</FieldLabel>
          <div className="flex items-center gap-2">
            <CopyButton text={output} />
            <DownloadButton onClick={() => downloadText(output, 'merged-columns.csv')} />
          </div>
        </div>
        <textarea readOnly value={output} rows={8} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
      </PanelCard>
    </div>
  );
}

/* 8. CSV Sort & Filter */
export function CsvSortFilterTool({ initialFile, initialText, onStatusChange }: ToolProps) {
  const { raw, setRaw, delimiter, setDelimiter, parsed } = useCsvInput(initialText, initialFile);
  const [filterCol, setFilterCol] = useState(-1);
  const [op, setOp] = useState<'contains' | 'equals' | 'gt' | 'lt'>('contains');
  const [query, setQuery] = useState('');
  const [sortCol, setSortCol] = useState(0);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const result = useMemo(() => {
    const filtered = parsed.rows.filter((r) => {
      if (!query.trim()) return true;
      const target = filterCol === -1 ? r.join(' ') : (r[filterCol] ?? '');
      if (op === 'contains') return target.toLowerCase().includes(query.toLowerCase());
      if (op === 'equals') return target.toLowerCase() === query.toLowerCase();
      const numA = Number(target);
      const numB = Number(query);
      if (!Number.isFinite(numA) || !Number.isFinite(numB)) return false;
      return op === 'gt' ? numA > numB : numA < numB;
    });
    const sorted = [...filtered].sort((a, b) => {
      const av = a[sortCol] ?? '';
      const bv = b[sortCol] ?? '';
      const an = Number(av);
      const bn = Number(bv);
      const cmp = Number.isFinite(an) && Number.isFinite(bn) && av !== '' && bv !== ''
        ? an - bn
        : av.localeCompare(bv);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return { count: sorted.length, output: serializeCsv(parsed.headers, sorted, delimiter) };
  }, [parsed, filterCol, op, query, sortCol, sortDir, delimiter]);

  useEffect(() => {
    onStatusChange?.(`${result.count} rows matched`);
  }, [result.count, onStatusChange]);

  return (
    <div className="space-y-4">
      <CsvInputPanel raw={raw} setRaw={setRaw} setDelimiter={setDelimiter} />
      <PanelCard>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <div>
            <FieldLabel>Filter Column</FieldLabel>
            <select value={filterCol} onChange={(e) => setFilterCol(Number(e.target.value))} className="w-full h-8 rounded-lg border px-2 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
              <option value={-1}>Any Column</option>
              {parsed.headers.map((h, i) => <option key={i} value={i}>{h || `Col ${i + 1}`}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel>Operator</FieldLabel>
            <select value={op} onChange={(e) => setOp(e.target.value as typeof op)} className="w-full h-8 rounded-lg border px-2 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
              <option value="contains">Contains</option>
              <option value="equals">Equals</option>
              <option value="gt">Greater Than (&gt;)</option>
              <option value="lt">Less Than (&lt;)</option>
            </select>
          </div>
          <div>
            <FieldLabel>Filter Value</FieldLabel>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Type to filter…" className="w-full h-8 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <FieldLabel>Sort By</FieldLabel>
            <select value={sortCol} onChange={(e) => setSortCol(Number(e.target.value))} className="w-full h-8 rounded-lg border px-2 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
              {parsed.headers.map((h, i) => <option key={i} value={i}>{h || `Col ${i + 1}`}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel>Direction</FieldLabel>
            <select value={sortDir} onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')} className="w-full h-8 rounded-lg border px-2 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
              <option value="asc">Ascending (A→Z / 0→9)</option>
              <option value="desc">Descending (Z→A / 9→0)</option>
            </select>
          </div>
        </div>
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Filtered & Sorted CSV ({result.count} rows)</FieldLabel>
          <div className="flex items-center gap-2">
            <CopyButton text={result.output} />
            <DownloadButton onClick={() => downloadText(result.output, 'sorted-filtered.csv')} />
          </div>
        </div>
        <textarea readOnly value={result.output} rows={8} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
      </PanelCard>
    </div>
  );
}

/* 9. CSV Delimiter / Format / Validator */
export function CsvConvertFormatTool({
  initialFile,
  initialText,
  onStatusChange,
  mode = 'delimiter',
}: ToolProps & { mode?: 'csv-to-tsv' | 'tsv-to-csv' | 'delimiter' | 'validator' | 'formatter' }) {
  const defaultInput = mode === 'tsv-to-csv' ? SAMPLE_CSV.replace(/,/g, '\t') : SAMPLE_CSV;
  const { raw, setRaw, delimiter, setDelimiter } = useCsvInput(initialText, initialFile, defaultInput);
  const [targetDelim, setTargetDelim] = useState<string>(mode === 'csv-to-tsv' ? '\t' : mode === 'tsv-to-csv' ? ',' : ';');
  const [quoteMode, setQuoteMode] = useState<'minimal' | 'always'>('minimal');

  const validation = useMemo(() => {
    const issues: string[] = [];
    let inQuotes = false;
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] === '"') {
        if (inQuotes && raw[i + 1] === '"') i++;
        else inQuotes = !inQuotes;
      }
    }
    if (inQuotes) issues.push('Unclosed double quote detected.');
    const rows = parseDelimited(raw, delimiter);
    if (rows.length === 0) issues.push('No data rows found.');
    const expectedCols = rows[0]?.length ?? 0;
    rows.forEach((r, idx) => {
      if (r.length !== expectedCols) {
        issues.push(`Row ${idx + 1}: expected ${expectedCols} columns, found ${r.length}.`);
      }
    });
    return { valid: issues.length === 0, issues, rowCount: rows.length, colCount: expectedCols };
  }, [raw, delimiter]);

  const output = useMemo(() => {
    const rows = parseDelimited(raw, delimiter);
    const outDelim = mode === 'formatter' ? delimiter : targetDelim;
    return rows
      .map((r) =>
        r
          .map((cell) =>
            quoteMode === 'always'
              ? `"${cell.replace(/"/g, '""')}"`
              : escapeCsvCell(cell, outDelim)
          )
          .join(outDelim)
      )
      .join('\n');
  }, [raw, delimiter, targetDelim, quoteMode, mode]);

  useEffect(() => {
    onStatusChange?.(
      mode === 'validator'
        ? validation.valid
          ? `Valid CSV (${validation.rowCount} rows × ${validation.colCount} cols)`
          : `${validation.issues.length} validation issue(s)`
        : `Converted ${validation.rowCount} rows`
    );
  }, [mode, validation, onStatusChange]);

  return (
    <div className="space-y-4">
      <CsvInputPanel raw={raw} setRaw={setRaw} setDelimiter={setDelimiter} label={mode === 'tsv-to-csv' ? 'TSV Input' : 'CSV Input'} />
      <PanelCard>
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <FieldLabel>Input Delimiter</FieldLabel>
            <select value={delimiter} onChange={(e) => setDelimiter(e.target.value)} className="h-8 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
              <option value=",">Comma (,)</option>
              <option value={'\t'}>Tab (\t)</option>
              <option value=";">Semicolon (;)</option>
              <option value="|">Pipe (|)</option>
            </select>
          </div>
          {mode !== 'validator' && mode !== 'formatter' && (
            <div>
              <FieldLabel>Output Delimiter</FieldLabel>
              <select value={targetDelim} onChange={(e) => setTargetDelim(e.target.value)} className="h-8 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
                <option value=",">Comma (,)</option>
                <option value={'\t'}>Tab (\t)</option>
                <option value=";">Semicolon (;)</option>
                <option value="|">Pipe (|)</option>
              </select>
            </div>
          )}
          {mode !== 'validator' && (
            <div>
              <FieldLabel>Quoting</FieldLabel>
              <select value={quoteMode} onChange={(e) => setQuoteMode(e.target.value as 'minimal' | 'always')} className="h-8 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
                <option value="minimal">Minimal (only when needed)</option>
                <option value="always">Quote all cells</option>
              </select>
            </div>
          )}
        </div>
      </PanelCard>

      {mode === 'validator' ? (
        <PanelCard>
          <div className="flex items-center gap-2 text-[14px] font-medium mb-2" style={{ color: validation.valid ? 'var(--positive)' : 'var(--negative)' }}>
            {validation.valid ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{validation.valid ? `Valid CSV — ${validation.rowCount} rows × ${validation.colCount} columns` : `${validation.issues.length} issue(s) found`}</span>
          </div>
          {!validation.valid && (
            <ul className="list-disc pl-5 text-[12px] space-y-1 font-mono-code" style={{ color: 'var(--text-secondary)' }}>
              {validation.issues.map((iss, i) => <li key={i}>{iss}</li>)}
            </ul>
          )}
        </PanelCard>
      ) : (
        <PanelCard>
          <div className="flex items-center justify-between mb-2">
            <FieldLabel>Formatted Output</FieldLabel>
            <div className="flex items-center gap-2">
              <CopyButton text={output} />
              <DownloadButton onClick={() => downloadText(output, targetDelim === '\t' ? 'output.tsv' : 'output.csv')} />
            </div>
          </div>
          <textarea readOnly value={output} rows={8} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
        </PanelCard>
      )}
    </div>
  );
}
