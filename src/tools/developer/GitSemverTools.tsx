import { useEffect, useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

/* 1. Git Commands Cheat Sheet */
const GIT_COMMANDS = [
  { cat: 'Setup', cmd: 'git init', desc: 'Initialize a new local repository' },
  { cat: 'Setup', cmd: 'git clone <url>', desc: 'Clone a remote repository' },
  { cat: 'Staging', cmd: 'git status -s', desc: 'Show compact working tree status' },
  { cat: 'Staging', cmd: 'git add -p', desc: 'Interactively stage hunks' },
  { cat: 'Staging', cmd: 'git commit -m "<msg>"', desc: 'Commit staged snapshot' },
  { cat: 'Staging', cmd: 'git commit --amend --no-edit', desc: 'Amend last commit without changing message' },
  { cat: 'Branching', cmd: 'git switch -c <branch>', desc: 'Create and switch to a new branch' },
  { cat: 'Branching', cmd: 'git branch -d <branch>', desc: 'Delete a merged local branch' },
  { cat: 'Branching', cmd: 'git merge --no-ff <branch>', desc: 'Merge branch preserving merge commit' },
  { cat: 'Rebase', cmd: 'git rebase -i HEAD~3', desc: 'Interactive rebase of last 3 commits' },
  { cat: 'Rebase', cmd: 'git cherry-pick <sha>', desc: 'Apply a specific commit onto current branch' },
  { cat: 'Stash', cmd: 'git stash push -u -m "<label>"', desc: 'Stash tracked and untracked changes with label' },
  { cat: 'Stash', cmd: 'git stash pop', desc: 'Apply and remove latest stash' },
  { cat: 'Undo', cmd: 'git restore --staged <file>', desc: 'Unstage a file without losing changes' },
  { cat: 'Undo', cmd: 'git reset --soft HEAD~1', desc: 'Undo last commit, keeping changes staged' },
  { cat: 'Undo', cmd: 'git reflog', desc: 'Show history of HEAD movements for recovery' },
  { cat: 'Remote', cmd: 'git fetch --prune', desc: 'Fetch updates and prune deleted remote branches' },
  { cat: 'Remote', cmd: 'git push -u origin <branch>', desc: 'Push branch and set upstream tracking' },
];

export function GitCommandsTool({ onStatusChange }: ToolProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const categories = ['All', ...Array.from(new Set(GIT_COMMANDS.map((c) => c.cat)))];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GIT_COMMANDS.filter(
      (c) => (category === 'All' || c.cat === category) && (!q || c.cmd.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q))
    );
  }, [query, category]);

  useEffect(() => {
    onStatusChange?.(`${filtered.length} Git commands`);
  }, [filtered.length, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="flex flex-wrap items-center gap-3">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search git commands (e.g. stash, rebase, undo)..." className="flex-1 min-w-[200px] h-9 rounded-lg border px-3 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        <div className="flex flex-wrap gap-1">
          {categories.map((cat) => (
            <button key={cat} type="button" onClick={() => setCategory(cat)} className="px-2.5 py-1 rounded-md text-[12px] border cursor-pointer" style={{ backgroundColor: category === cat ? 'var(--accent)' : 'var(--bg-raised)', color: category === cat ? 'var(--accent-text)' : 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}>
              {cat}
            </button>
          ))}
        </div>
      </PanelCard>
      <div className="space-y-2">
        {filtered.map((item) => (
          <PanelCard key={item.cmd} padding="p-3" className="flex items-center justify-between gap-3">
            <div>
              <div className="font-mono-code text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>{item.cmd}</div>
              <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{item.cat} — {item.desc}</div>
            </div>
            <CopyButton text={item.cmd} />
          </PanelCard>
        ))}
      </div>
    </div>
  );
}

/* 2. .gitignore Generator */
const GITIGNORE_TEMPLATES: Record<string, string[]> = {
  Node: ['node_modules/', 'npm-debug.log*', 'yarn-error.log*', 'pnpm-debug.log*', '.env', '.env.local', 'dist/', 'build/'],
  TypeScript: ['*.tsbuildinfo', 'dist/', 'out/'],
  'React / Vite': ['dist/', 'dist-ssr/', '*.local', '.vite/'],
  'Next.js': ['.next/', 'out/', 'next-env.d.ts'],
  Python: ['__pycache__/', '*.py[cod]', '.venv/', 'venv/', '.pytest_cache/', '*.egg-info/'],
  Rust: ['target/', '**/*.rs.bk'],
  Go: ['bin/', '*.exe', '*.test', '*.out', 'vendor/'],
  macOS: ['.DS_Store', '.AppleDouble', '.LSOverride'],
  Windows: ['Thumbs.db', 'ehthumbs.db', 'Desktop.ini'],
  VSCode: ['.vscode/*', '!.vscode/extensions.json', '!.vscode/settings.json'],
  JetBrains: ['.idea/', '*.iml', '*.iws'],
  Docker: ['.dockerignore'],
};

export function GitignoreGeneratorTool({ onStatusChange }: ToolProps) {
  const [selected, setSelected] = useState<string[]>(['Node', 'React / Vite', 'macOS', 'Windows', 'VSCode']);

  const toggle = (name: string) => {
    setSelected((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));
  };

  const output = useMemo(() => {
    return selected
      .map((name) => `# === ${name} ===\n${GITIGNORE_TEMPLATES[name].join('\n')}`)
      .join('\n\n');
  }, [selected]);

  useEffect(() => {
    onStatusChange?.(`${selected.length} template(s) selected`);
  }, [selected.length, onStatusChange]);

  const downloadGitignore = () => {
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '.gitignore';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <PanelCard>
        <FieldLabel>Select Stacks, OS &amp; IDEs</FieldLabel>
        <div className="flex flex-wrap gap-2">
          {Object.keys(GITIGNORE_TEMPLATES).map((name) => (
            <button key={name} type="button" onClick={() => toggle(name)} className="px-3 py-1.5 rounded-lg text-[12px] font-medium border cursor-pointer" style={{ backgroundColor: selected.includes(name) ? 'var(--accent)' : 'var(--bg-raised)', color: selected.includes(name) ? 'var(--accent-text)' : 'var(--text-primary)', borderColor: 'var(--border-hairline)' }}>
              {name}
            </button>
          ))}
        </div>
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Generated .gitignore</FieldLabel>
          <div className="flex gap-2">
            <CopyButton text={output} />
            <DownloadButton label="Download .gitignore" onClick={downloadGitignore} disabled={!output} />
          </div>
        </div>
        <textarea readOnly value={output} rows={14} className="w-full rounded-lg border p-3 font-mono-code text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }} />
      </PanelCard>
    </div>
  );
}

/* 3. Conventional Commit Builder */
export function ConventionalCommitTool({ onStatusChange }: ToolProps) {
  const [type, setType] = useState('feat');
  const [scope, setScope] = useState('auth');
  const [breaking, setBreaking] = useState(false);
  const [desc, setDesc] = useState('add OAuth2 PKCE login flow');
  const [body, setBody] = useState('');
  const [footer, setFooter] = useState('');

  const message = useMemo(() => {
    const header = `${type}${scope.trim() ? `(${scope.trim()})` : ''}${breaking ? '!' : ''}: ${desc.trim()}`;
    return [header, body.trim(), footer.trim()].filter(Boolean).join('\n\n');
  }, [type, scope, breaking, desc, body, footer]);

  useEffect(() => {
    onStatusChange?.(`Header: ${message.split('\n')[0].length} chars`);
  }, [message, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <FieldLabel>Type</FieldLabel>
            <select value={type} onChange={(e) => setType(e.target.value)} className="w-full h-9 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
              {['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Scope (optional)</FieldLabel>
            <input value={scope} onChange={(e) => setScope(e.target.value)} placeholder="e.g. api, ui, auth" className="w-full h-9 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
              <input type="checkbox" checked={breaking} onChange={(e) => setBreaking(e.target.checked)} />
              <span>Breaking Change (!)</span>
            </label>
          </div>
        </div>
        <div className="mt-3">
          <FieldLabel>Short Description</FieldLabel>
          <input value={desc} onChange={(e) => setDesc(e.target.value)} className="w-full h-9 rounded-lg border px-3 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
          <div>
            <FieldLabel>Body (optional)</FieldLabel>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} className="w-full rounded-lg border p-2.5 text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </div>
          <div>
            <FieldLabel>Footer (optional, e.g. Closes #42)</FieldLabel>
            <textarea value={footer} onChange={(e) => setFooter(e.target.value)} rows={3} className="w-full rounded-lg border p-2.5 text-[12px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
          </div>
        </div>
      </PanelCard>
      <PanelCard>
        <div className="flex items-center justify-between mb-2">
          <FieldLabel>Commit Message</FieldLabel>
          <div className="flex gap-2">
            <CopyButton text={message} label="Copy Message" />
            <CopyButton text={`git commit -m ${JSON.stringify(message)}`} label="Copy git commit" />
          </div>
        </div>
        <pre className="rounded-lg border p-3 font-mono-code text-[13px] whitespace-pre-wrap" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>{message}</pre>
      </PanelCard>
    </div>
  );
}

/* 4. Git Branch Name Generator */
export function GitBranchNameTool({ onStatusChange }: ToolProps) {
  const [prefix, setPrefix] = useState('feat');
  const [ticket, setTicket] = useState('ADY-142');
  const [title, setTitle] = useState('Add CSV SVG chart export & tooltips');

  const branchName = useMemo(() => {
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 60);
    const ticketPart = ticket.trim() ? `${ticket.trim().toUpperCase()}-` : '';
    return `${prefix}/${ticketPart}${slug || 'update'}`;
  }, [prefix, ticket, title]);

  useEffect(() => {
    onStatusChange?.(branchName);
  }, [branchName, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <FieldLabel>Prefix</FieldLabel>
          <select value={prefix} onChange={(e) => setPrefix(e.target.value)} className="w-full h-9 rounded-lg border px-2.5 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            {['feat', 'fix', 'chore', 'hotfix', 'refactor', 'docs', 'release'].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel>Ticket ID (optional)</FieldLabel>
          <input value={ticket} onChange={(e) => setTicket(e.target.value)} className="w-full h-9 rounded-lg border px-2.5 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </div>
        <div className="sm:col-span-2">
          <FieldLabel>Issue / Task Title</FieldLabel>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full h-9 rounded-lg border px-3 text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </div>
      </PanelCard>
      <PanelCard className="flex flex-wrap items-center justify-between gap-3">
        <code className="font-mono-code text-[14px] font-semibold">{branchName}</code>
        <div className="flex gap-2">
          <CopyButton text={branchName} label="Copy Branch" />
          <CopyButton text={`git checkout -b ${branchName}`} label="Copy git checkout -b" />
        </div>
      </PanelCard>
    </div>
  );
}

/* 5. Semver Calculator & Parser */
interface ParsedSemver { major: number; minor: number; patch: number; pre: string; build: string }

function parseSemver(v: string): ParsedSemver | null {
  const m = v.trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre: m[4] || '', build: m[5] || '' };
}

function cmpSemver(a: ParsedSemver, b: ParsedSemver): number {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (a.pre === b.pre) return 0;
  if (!a.pre) return 1;
  if (!b.pre) return -1;
  return a.pre.localeCompare(b.pre);
}

function satisfiesRange(vStr: string, rangeStr: string): boolean {
  const v = parseSemver(vStr);
  if (!v) return false;
  const r = rangeStr.trim();
  if (r.startsWith('^')) {
    const base = parseSemver(r.slice(1));
    if (!base) return false;
    const upper: ParsedSemver =
      base.major > 0 ? { major: base.major + 1, minor: 0, patch: 0, pre: '', build: '' } :
      base.minor > 0 ? { major: 0, minor: base.minor + 1, patch: 0, pre: '', build: '' } :
      { major: 0, minor: 0, patch: base.patch + 1, pre: '', build: '' };
    return cmpSemver(v, base) >= 0 && cmpSemver(v, upper) < 0;
  }
  if (r.startsWith('~')) {
    const base = parseSemver(r.slice(1));
    if (!base) return false;
    const upper: ParsedSemver = { major: base.major, minor: base.minor + 1, patch: 0, pre: '', build: '' };
    return cmpSemver(v, base) >= 0 && cmpSemver(v, upper) < 0;
  }
  const parts = r.split(/\s+/).filter(Boolean);
  return parts.every((p) => {
    const m = p.match(/^(>=|<=|>|<|=)?\s*(.+)$/);
    if (!m) return false;
    const op = m[1] || '=';
    const target = parseSemver(m[2]);
    if (!target) return false;
    const c = cmpSemver(v, target);
    return op === '>=' ? c >= 0 : op === '<=' ? c <= 0 : op === '>' ? c > 0 : op === '<' ? c < 0 : c === 0;
  });
}

export function SemverTool({ initialText, onStatusChange }: ToolProps) {
  const [version, setVersion] = useState(initialText || '2.4.1-beta.1+build.42');
  const [range, setRange] = useState('^2.0.0');
  const parsed = useMemo(() => parseSemver(version), [version]);

  useEffect(() => {
    onStatusChange?.(parsed ? `v${parsed.major}.${parsed.minor}.${parsed.patch}` : 'Invalid SemVer');
  }, [parsed, onStatusChange]);

  const bumps = parsed
    ? [
        ['Next Major', `${parsed.major + 1}.0.0`],
        ['Next Minor', `${parsed.major}.${parsed.minor + 1}.0`],
        ['Next Patch', `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`],
        ['Release (strip pre)', `${parsed.major}.${parsed.minor}.${parsed.patch}`],
      ]
    : [];

  return (
    <div className="space-y-4">
      <PanelCard className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <FieldLabel>SemVer Version</FieldLabel>
          <input value={version} onChange={(e) => setVersion(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </div>
        <div>
          <FieldLabel>Range Check (^, ~, &gt;=, &lt;)</FieldLabel>
          <input value={range} onChange={(e) => setRange(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
        </div>
      </PanelCard>
      {parsed ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              ['Major', String(parsed.major)],
              ['Minor', String(parsed.minor)],
              ['Patch', String(parsed.patch)],
              ['Pre-release', parsed.pre || '—'],
              ['Build', parsed.build || '—'],
            ].map(([k, v]) => (
              <PanelCard key={k} padding="p-3">
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{k}</div>
                <div className="font-mono-code text-[16px] font-semibold mt-0.5">{v}</div>
              </PanelCard>
            ))}
          </div>
          <PanelCard className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-[13px]">
              Satisfies <code>{range}</code>:{' '}
              <strong style={{ color: satisfiesRange(version, range) ? 'var(--positive)' : 'var(--negative)' }}>
                {satisfiesRange(version, range) ? 'YES' : 'NO'}
              </strong>
            </div>
            <div className="flex flex-wrap gap-2">
              {bumps.map(([label, val]) => (
                <button key={label} type="button" onClick={() => setVersion(val)} className="px-2.5 py-1 rounded border text-[12px] font-mono-code cursor-pointer" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
                  {label}: {val}
                </button>
              ))}
            </div>
          </PanelCard>
        </>
      ) : (
        <PanelCard><div className="text-[13px]" style={{ color: 'var(--negative)' }}>Invalid SemVer string.</div></PanelCard>
      )}
    </div>
  );
}

/* 6. GitHub URL Parser */
export function GithubUrlParserTool({ initialText, onStatusChange }: ToolProps) {
  const [url, setUrl] = useState(initialText || 'https://github.com/facebook/react/blob/main/packages/react/index.js');

  const parsed = useMemo(() => {
    try {
      const u = new URL(url.trim());
      if (!u.hostname.includes('github.com')) return null;
      const parts = u.pathname.split('/').filter(Boolean);
      if (parts.length < 2) return null;
      const [owner, repoRaw, kind, ref, ...rest] = parts;
      const repo = repoRaw.replace(/\.git$/, '');
      const filePath = rest.join('/');
      const rawUrl = kind === 'blob' && ref ? `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${filePath}` : '';
      return {
        owner,
        repo,
        kind: kind || 'repo',
        ref: ref || 'main',
        filePath: filePath || '—',
        httpsClone: `git clone https://github.com/${owner}/${repo}.git`,
        sshClone: `git clone git@github.com:${owner}/${repo}.git`,
        rawUrl,
      };
    } catch {
      return null;
    }
  }, [url]);

  useEffect(() => {
    onStatusChange?.(parsed ? `${parsed.owner}/${parsed.repo}` : 'Enter a GitHub URL');
  }, [parsed, onStatusChange]);

  return (
    <div className="space-y-4">
      <PanelCard>
        <FieldLabel>GitHub URL</FieldLabel>
        <input value={url} onChange={(e) => setUrl(e.target.value)} className="w-full h-9 rounded-lg border px-3 font-mono-code text-[13px]" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }} />
      </PanelCard>
      {parsed ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            ['Owner', parsed.owner],
            ['Repository', parsed.repo],
            ['Resource Type', parsed.kind],
            ['Branch / Ref / ID', parsed.ref],
            ['Path', parsed.filePath],
            ['HTTPS Clone', parsed.httpsClone],
            ['SSH Clone', parsed.sshClone],
            ...(parsed.rawUrl ? [['Raw Content URL', parsed.rawUrl]] : []),
          ].map(([k, v]) => (
            <PanelCard key={k} padding="p-3">
              <div className="flex items-center justify-between mb-1">
                <FieldLabel>{k}</FieldLabel>
                <CopyButton text={v} />
              </div>
              <div className="font-mono-code text-[12px] break-all">{v}</div>
            </PanelCard>
          ))}
        </div>
      ) : (
        <PanelCard><div className="text-[13px]" style={{ color: 'var(--text-muted)' }}>Paste a valid github.com repository, blob, tree, PR, or issue URL.</div></PanelCard>
      )}
    </div>
  );
}
