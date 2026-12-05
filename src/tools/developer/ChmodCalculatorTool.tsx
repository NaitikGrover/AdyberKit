import { useEffect, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

type RoleKey = 'owner' | 'group' | 'public';
type PermKey = 'read' | 'write' | 'exec';

interface PermSet {
  read: boolean;
  write: boolean;
  exec: boolean;
}

type ChmodState = Record<RoleKey, PermSet>;

function digitToPerms(d: number): PermSet {
  return {
    read: (d & 4) !== 0,
    write: (d & 2) !== 0,
    exec: (d & 1) !== 0,
  };
}

function permsToDigit(p: PermSet): number {
  return (p.read ? 4 : 0) + (p.write ? 2 : 0) + (p.exec ? 1 : 0);
}

function permsToSymbolic(p: PermSet): string {
  return `${p.read ? 'r' : '-'}${p.write ? 'w' : '-'}${p.exec ? 'x' : '-'}`;
}

export function ChmodCalculatorTool({ onStatusChange }: ToolProps) {
  const [state, setState] = useState<ChmodState>({
    owner: digitToPerms(7),
    group: digitToPerms(5),
    public: digitToPerms(5),
  });
  const [octalInput, setOctalInput] = useState('755');

  const octal = useMemo(
    () => `${permsToDigit(state.owner)}${permsToDigit(state.group)}${permsToDigit(state.public)}`,
    [state]
  );

  const symbolic = useMemo(
    () => `${permsToSymbolic(state.owner)}${permsToSymbolic(state.group)}${permsToSymbolic(state.public)}`,
    [state]
  );

  useEffect(() => {
    setOctalInput(octal);
    onStatusChange?.(`chmod ${octal} (${symbolic})`);
  }, [octal, symbolic, onStatusChange]);

  const handleOctalChange = (val: string) => {
    setOctalInput(val);
    if (/^[0-7]{3}$/.test(val)) {
      setState({
        owner: digitToPerms(Number(val[0])),
        group: digitToPerms(Number(val[1])),
        public: digitToPerms(Number(val[2])),
      });
    }
  };

  const toggle = (role: RoleKey, perm: PermKey) => {
    setState((prev) => ({
      ...prev,
      [role]: { ...prev[role], [perm]: !prev[role][perm] },
    }));
  };

  const roles: { key: RoleKey; label: string }[] = [
    { key: 'owner', label: 'Owner (User)' },
    { key: 'group', label: 'Group' },
    { key: 'public', label: 'Public (Others)' },
  ];

  const perms: { key: PermKey; label: string; bit: number }[] = [
    { key: 'read', label: 'Read (r)', bit: 4 },
    { key: 'write', label: 'Write (w)', bit: 2 },
    { key: 'exec', label: 'Execute (x)', bit: 1 },
  ];

  const presets = [
    { label: '755 (Executable / Dir)', code: '755' },
    { label: '644 (Standard File)', code: '644' },
    { label: '600 (Private Key)', code: '600' },
    { label: '777 (Full Access)', code: '777' },
    { label: '400 (Read-Only Owner)', code: '400' },
  ];

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {presets.map((p) => (
            <button
              key={p.code}
              type="button"
              onClick={() => handleOctalChange(p.code)}
              className="px-2.5 py-1 rounded-lg border text-[12px] font-medium cursor-pointer hover:bg-[var(--bg-hover)]"
              style={
                octal === p.code
                  ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent)' }
                  : { backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }
              }
            >
              {p.label}
            </button>
          ))}
        </div>
      </PanelCard>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {roles.map((r) => (
          <PanelCard key={r.key} className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold">{r.label}</span>
              <span className="font-mono-code text-[13px] font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                {permsToDigit(state[r.key])} ({permsToSymbolic(state[r.key])})
              </span>
            </div>
            <div className="space-y-2">
              {perms.map((p) => (
                <label
                  key={p.key}
                  className="flex items-center justify-between p-2 rounded-lg border cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
                >
                  <span className="text-[12px]">{p.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-code text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      +{p.bit}
                    </span>
                    <input
                      type="checkbox"
                      checked={state[r.key][p.key]}
                      onChange={() => toggle(r.key, p.key)}
                    />
                  </div>
                </label>
              ))}
            </div>
          </PanelCard>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <PanelCard className="space-y-2">
          <FieldLabel>Octal Value</FieldLabel>
          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={3}
              value={octalInput}
              onChange={(e) => handleOctalChange(e.target.value)}
              className="flex-1 h-9 px-3 rounded-lg border font-mono-code text-[16px] font-bold tabular-nums focus:outline-none"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            />
            <CopyButton text={octal} />
          </div>
        </PanelCard>

        <PanelCard className="space-y-2">
          <FieldLabel>Symbolic Notation</FieldLabel>
          <div className="flex items-center gap-2">
            <div
              className="flex-1 h-9 px-3 rounded-lg border font-mono-code text-[15px] flex items-center"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
            >
              -{symbolic}
            </div>
            <CopyButton text={symbolic} />
          </div>
        </PanelCard>

        <PanelCard className="space-y-2">
          <FieldLabel>CLI Command</FieldLabel>
          <div className="flex items-center gap-2">
            <div
              className="flex-1 h-9 px-3 rounded-lg border font-mono-code text-[13px] flex items-center gap-2"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
            >
              <Lock size={13} style={{ color: 'var(--text-muted)' }} />
              <span>chmod {octal} file</span>
            </div>
            <CopyButton text={`chmod ${octal}`} />
          </div>
        </PanelCard>
      </div>
    </div>
  );
}
