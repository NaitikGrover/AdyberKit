import { useEffect, useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

function parseIpv4(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    num = (num << 8) | n;
  }
  return num >>> 0;
}

function formatIpv4(num: number): string {
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join('.');
}

function maskFromCidr(cidr: number): number {
  return cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
}

/* 1. Subnet Calculator */
export function SubnetCalculatorTool({ initialText, onStatusChange }: ToolProps) {
  const [cidrInput, setCidrInput] = useState(initialText || '192.168.10.42/24');

  const info = useMemo(() => {
    const [ipStr, prefixStr] = cidrInput.trim().split('/');
    const ip = parseIpv4(ipStr || '');
    const prefix = prefixStr !== undefined ? Number(prefixStr) : 24;
    if (ip === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) return null;
    const mask = maskFromCidr(prefix);
    const wildcard = (~mask) >>> 0;
    const network = (ip & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const totalHosts = Math.pow(2, 32 - prefix);
    const usableHosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : Math.max(0, totalHosts - 2);
    const firstUsable = prefix >= 31 ? network : (network + 1) >>> 0;
    const lastUsable = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0;
    const oct1 = (ip >>> 24) & 255;
    const oct2 = (ip >>> 16) & 255;
    const isPrivate = oct1 === 10 || (oct1 === 172 && oct2 >= 16 && oct2 <= 31) || (oct1 === 192 && oct2 === 168);
    return {
      network: formatIpv4(network),
      broadcast: formatIpv4(broadcast),
      netmask: formatIpv4(mask),
      wildcard: formatIpv4(wildcard),
      firstUsable: formatIpv4(firstUsable),
      lastUsable: formatIpv4(lastUsable),
      totalHosts: totalHosts.toLocaleString(),
      usableHosts: usableHosts.toLocaleString(),
      scope: isPrivate ? 'Private (RFC 1918)' : 'Public',
      binaryIp: formatIpv4(ip).split('.').map((o) => Number(o).toString(2).padStart(8, '0')).join('.'),
    };
  }, [cidrInput]);

  useEffect(() => {
    onStatusChange?.(info ? `${info.network} (${info.usableHosts} usable hosts)` : 'Invalid CIDR');
  }, [info, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <FieldLabel>IPv4 Address / CIDR Prefix</FieldLabel>
        <input value={cidrInput} onChange={(e) => setCidrInput(e.target.value)} placeholder="192.168.1.0/24" className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
      </PanelCard>
      {info ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            ['Network Address', info.network],
            ['Broadcast Address', info.broadcast],
            ['Subnet Mask', info.netmask],
            ['Wildcard Mask', info.wildcard],
            ['First Usable Host', info.firstUsable],
            ['Last Usable Host', info.lastUsable],
            ['Usable Hosts', info.usableHosts],
            ['Total Addresses', info.totalHosts],
            ['Scope', info.scope],
            ['Binary IP', info.binaryIp],
          ].map(([k, v]) => (
            <PanelCard key={k} padding="p-3">
              <div className="flex items-center justify-between mb-1"><FieldLabel>{k}</FieldLabel><CopyButton text={v} /></div>
              <div className="font-mono-code text-[13px] font-medium break-all">{v}</div>
            </PanelCard>
          ))}
        </div>
      ) : (
        <PanelCard><div className="text-[13px]" style={{ color: 'var(--negative)' }}>Enter a valid IPv4 CIDR like 192.168.1.0/24.</div></PanelCard>
      )}
    </div>
  );
}

/* 2. CIDR Splitter */
export function CidrSplitterTool({ initialText, onStatusChange }: ToolProps) {
  const [parent, setParent] = useState(initialText || '10.0.0.0/22');
  const [targetPrefix, setTargetPrefix] = useState(24);

  const subnets = useMemo(() => {
    const [ipStr, pStr] = parent.trim().split('/');
    const ip = parseIpv4(ipStr || '');
    const p = Number(pStr);
    if (ip === null || !Number.isInteger(p) || p < 0 || p > 32 || targetPrefix < p || targetPrefix > 32) return [];
    const base = (ip & maskFromCidr(p)) >>> 0;
    const count = Math.min(256, Math.pow(2, targetPrefix - p));
    const step = Math.pow(2, 32 - targetPrefix);
    return Array.from({ length: count }, (_, i) => {
      const net = (base + i * step) >>> 0;
      const bcast = (net + step - 1) >>> 0;
      return { cidr: `${formatIpv4(net)}/${targetPrefix}`, range: `${formatIpv4(net)} – ${formatIpv4(bcast)}`, hosts: step };
    });
  }, [parent, targetPrefix]);

  useEffect(() => {
    onStatusChange?.(`${subnets.length} subnet(s)`);
  }, [subnets.length, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <FieldLabel>Parent CIDR Block</FieldLabel>
          <input value={parent} onChange={(e) => setParent(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </div>
        <div>
          <FieldLabel>Target Subnet Prefix (/0–/32)</FieldLabel>
          <input type="number" min={0} max={32} value={targetPrefix} onChange={(e) => setTargetPrefix(Number(e.target.value))} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </div>
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Split Subnets ({subnets.length})</FieldLabel>
          <CopyButton text={subnets.map((s) => s.cidr).join('\n')} />
        </div>
        <div className="max-h-[340px] overflow-y-auto space-y-1.5 font-mono-code text-[12px]">
          {subnets.map((s) => (
            <div key={s.cidr} className="flex flex-wrap justify-between p-2 rounded" style={{ backgroundColor: 'var(--bg-raised)' }}>
              <span className="font-semibold">{s.cidr}</span>
              <span style={{ color: 'var(--text-secondary)' }}>{s.range} ({s.hosts} IPs)</span>
            </div>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}

/* 3. IP Range to CIDR */
export function IpRangeToCidrTool({ onStatusChange }: ToolProps) {
  const [startIp, setStartIp] = useState('192.168.1.0');
  const [endIp, setEndIp] = useState('192.168.1.255');

  const cidrs = useMemo(() => {
    let start = parseIpv4(startIp);
    const end = parseIpv4(endIp);
    if (start === null || end === null || start > end) return null;
    const out: string[] = [];
    while (start <= end) {
      let maxSize = 32;
      while (maxSize > 0) {
        const mask = maskFromCidr(maxSize - 1);
        if (((start & mask) >>> 0) !== start) break;
        maxSize--;
      }
      const x = Math.log2(end - start + 1);
      const maxDiff = 32 - Math.floor(x);
      const prefix = Math.max(maxSize, maxDiff);
      out.push(`${formatIpv4(start)}/${prefix}`);
      const step = Math.pow(2, 32 - prefix);
      if (start + step > 0xffffffff) break;
      start = (start + step) >>> 0;
    }
    return out;
  }, [startIp, endIp]);

  useEffect(() => {
    onStatusChange?.(cidrs ? `${cidrs.length} CIDR block(s)` : 'Invalid IP range');
  }, [cidrs, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><FieldLabel>Start IPv4</FieldLabel><input value={startIp} onChange={(e) => setStartIp(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} /></div>
        <div><FieldLabel>End IPv4</FieldLabel><input value={endIp} onChange={(e) => setEndIp(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} /></div>
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Minimal CIDR Blocks</FieldLabel>
          <CopyButton text={cidrs ? cidrs.join('\n') : ''} />
        </div>
        {cidrs ? (
          <pre className="font-mono-code text-[13px] p-3 rounded-lg" style={{ backgroundColor: 'var(--bg-raised)' }}>{cidrs.join('\n')}</pre>
        ) : (
          <div className="text-[13px]" style={{ color: 'var(--negative)' }}>Start IP must be ≤ End IP.</div>
        )}
      </PanelCard>
    </div>
  );
}

/* 4. IPv6 Calculator */
function expandIpv6(addr: string): string[] | null {
  const clean = addr.trim().toLowerCase();
  if (!clean) return null;
  const halves = clean.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves[1] !== undefined ? (halves[1] ? halves[1].split(':') : []) : [];
  if (halves.length === 1 && left.length !== 8) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return null;
  const full = halves.length === 2 ? [...left, ...new Array(missing).fill('0'), ...right] : left;
  if (full.length !== 8 || full.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  return full.map((g) => g.padStart(4, '0'));
}

function compressIpv6(groups: string[]): string {
  const stripped = groups.map((g) => g.replace(/^0+/, '') || '0');
  let bestStart = -1, bestLen = 0, curStart = -1, curLen = 0;
  stripped.forEach((g, i) => {
    if (g === '0') {
      if (curStart === -1) { curStart = i; curLen = 1; } else curLen++;
      if (curLen > bestLen) { bestStart = curStart; bestLen = curLen; }
    } else { curStart = -1; curLen = 0; }
  });
  if (bestLen < 2) return stripped.join(':');
  const left = stripped.slice(0, bestStart).join(':');
  const right = stripped.slice(bestStart + bestLen).join(':');
  return `${left}::${right}`;
}

export function Ipv6CalculatorTool({ initialText, onStatusChange }: ToolProps) {
  const [input, setInput] = useState(initialText || '2001:db8:85a3::8a2e:370:7334/64');

  const parsed = useMemo(() => {
    const [addr, prefixStr] = input.trim().split('/');
    const groups = expandIpv6(addr || '');
    const prefix = prefixStr !== undefined ? Number(prefixStr) : 64;
    if (!groups || !Number.isInteger(prefix) || prefix < 0 || prefix > 128) return null;
    const expanded = groups.join(':');
    const compressed = compressIpv6(groups);
    const type =
      expanded === '0000:0000:0000:0000:0000:0000:0000:0001' ? 'Loopback (::1)' :
      expanded === '0000:0000:0000:0000:0000:0000:0000:0000' ? 'Unspecified (::)' :
      groups[0].startsWith('fe80') ? 'Link-Local Unicast' :
      groups[0].startsWith('fc') || groups[0].startsWith('fd') ? 'Unique Local (ULA)' :
      groups[0].startsWith('ff') ? 'Multicast' : 'Global Unicast';
    return { expanded, compressed, prefix, type };
  }, [input]);

  useEffect(() => {
    onStatusChange?.(parsed ? `${parsed.compressed}/${parsed.prefix}` : 'Invalid IPv6');
  }, [parsed, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <FieldLabel>IPv6 Address (optional /prefix)</FieldLabel>
        <input value={input} onChange={(e) => setInput(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
      </PanelCard>
      {parsed ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            ['Expanded (Full)', parsed.expanded],
            ['Compressed (RFC 5952)', parsed.compressed],
            ['Prefix Length', `/${parsed.prefix}`],
            ['Address Type', parsed.type],
          ].map(([k, v]) => (
            <PanelCard key={k} padding="p-3">
              <div className="flex items-center justify-between mb-1"><FieldLabel>{k}</FieldLabel><CopyButton text={v} /></div>
              <div className="font-mono-code text-[13px] break-all">{v}</div>
            </PanelCard>
          ))}
        </div>
      ) : (
        <PanelCard><div className="text-[13px]" style={{ color: 'var(--negative)' }}>Invalid IPv6 address.</div></PanelCard>
      )}
    </div>
  );
}

/* 5. IP Converter (Dotted / Integer / Hex / Binary / IPv6-mapped) */
export function IpConverterTool({ initialText, onStatusChange }: ToolProps) {
  const [input, setInput] = useState(initialText || '192.168.1.1');

  const parsed = useMemo(() => {
    const t = input.trim();
    let num: number | null = parseIpv4(t);
    if (num === null && /^\d+$/.test(t)) {
      const n = Number(t);
      if (n >= 0 && n <= 0xffffffff) num = n >>> 0;
    }
    if (num === null && /^0x[0-9a-f]+$/i.test(t)) {
      const n = parseInt(t, 16);
      if (n >= 0 && n <= 0xffffffff) num = n >>> 0;
    }
    if (num === null) return null;
    const dotted = formatIpv4(num);
    const hex = '0x' + num.toString(16).toUpperCase().padStart(8, '0');
    const binary = dotted.split('.').map((o) => Number(o).toString(2).padStart(8, '0')).join('.');
    const ipv6Mapped = `::ffff:${dotted}`;
    return { dotted, intVal: String(num), hex, binary, ipv6Mapped };
  }, [input]);

  useEffect(() => {
    onStatusChange?.(parsed ? parsed.dotted : 'Enter IPv4, integer, or hex');
  }, [parsed, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <FieldLabel>IPv4 (dotted, 32-bit decimal, or 0x hex)</FieldLabel>
        <input value={input} onChange={(e) => setInput(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
      </PanelCard>
      {parsed && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            ['Dotted Decimal', parsed.dotted],
            ['32-bit Integer', parsed.intVal],
            ['Hexadecimal', parsed.hex],
            ['Binary', parsed.binary],
            ['IPv4-mapped IPv6', parsed.ipv6Mapped],
          ].map(([k, v]) => (
            <PanelCard key={k} padding="p-3">
              <div className="flex items-center justify-between mb-1"><FieldLabel>{k}</FieldLabel><CopyButton text={v} /></div>
              <div className="font-mono-code text-[13px] break-all">{v}</div>
            </PanelCard>
          ))}
        </div>
      )}
    </div>
  );
}
