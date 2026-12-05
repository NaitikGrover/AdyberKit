import { useEffect, useMemo, useState } from 'react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, DownloadButton, PanelCard, FieldLabel } from '../../components/ui/ToolPrimitives';

const SAMPLE_SQL = `select u.id, u.name, u.email, count(o.id) as order_count, sum(o.total) as revenue from users u left join orders o on o.user_id = u.id where u.active = true and o.created_at >= '2026-01-01' group by u.id, u.name, u.email having count(o.id) > 1 order by revenue desc limit 25;`;

const CLAUSE_KEYWORDS = [
  'SELECT',
  'FROM',
  'LEFT OUTER JOIN',
  'RIGHT OUTER JOIN',
  'FULL OUTER JOIN',
  'LEFT JOIN',
  'RIGHT JOIN',
  'INNER JOIN',
  'OUTER JOIN',
  'CROSS JOIN',
  'JOIN',
  'ON',
  'WHERE',
  'GROUP BY',
  'HAVING',
  'ORDER BY',
  'LIMIT',
  'OFFSET',
  'INSERT INTO',
  'VALUES',
  'UPDATE',
  'SET',
  'DELETE FROM',
  'UNION ALL',
  'UNION',
  'RETURNING',
];

const UPPER_KEYWORDS = new Set([
  ...CLAUSE_KEYWORDS.flatMap((k) => k.split(' ')),
  'AND',
  'OR',
  'NOT',
  'IN',
  'IS',
  'NULL',
  'AS',
  'ASC',
  'DESC',
  'DISTINCT',
  'CASE',
  'WHEN',
  'THEN',
  'ELSE',
  'END',
  'TRUE',
  'FALSE',
  'COUNT',
  'SUM',
  'AVG',
  'MIN',
  'MAX',
]);

function tokenizeSql(sql: string): { type: 'string' | 'comment' | 'word' | 'punct' | 'ws'; value: string }[] {
  const tokens: { type: 'string' | 'comment' | 'word' | 'punct' | 'ws'; value: string }[] = [];
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (/\s/.test(ch)) {
      let j = i + 1;
      while (j < sql.length && /\s/.test(sql[j])) j++;
      tokens.push({ type: 'ws', value: sql.slice(i, j) });
      i = j;
    } else if (ch === '-' && sql[i + 1] === '-') {
      let j = i + 2;
      while (j < sql.length && sql[j] !== '\n') j++;
      tokens.push({ type: 'comment', value: sql.slice(i, j) });
      i = j;
    } else if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === quote && sql[j + 1] === quote) j += 2;
        else if (sql[j] === quote) {
          j++;
          break;
        } else j++;
      }
      tokens.push({ type: 'string', value: sql.slice(i, j) });
      i = j;
    } else if (/[a-zA-Z0-9_.]/.test(ch)) {
      let j = i + 1;
      while (j < sql.length && /[a-zA-Z0-9_.]/.test(sql[j])) j++;
      tokens.push({ type: 'word', value: sql.slice(i, j) });
      i = j;
    } else {
      tokens.push({ type: 'punct', value: ch });
      i++;
    }
  }
  return tokens;
}

function formatSql(sql: string, uppercaseKw: boolean, indentSize: number): string {
  const tokens = tokenizeSql(sql).filter((t) => t.type !== 'ws');
  const pad = ' '.repeat(indentSize);
  let out = '';
  let i = 0;

  while (i < tokens.length) {
    const t = tokens[i];
    const next = tokens[i + 1];
    const next2 = tokens[i + 2];

    const w1 = t.type === 'word' ? t.value.toUpperCase() : '';
    const w2 = next?.type === 'word' ? `${w1} ${next.value.toUpperCase()}` : '';
    const w3 = next2?.type === 'word' ? `${w2} ${next2.value.toUpperCase()}` : '';

    let matchedClause = '';
    let advance = 1;
    if (w3 && CLAUSE_KEYWORDS.includes(w3)) {
      matchedClause = w3;
      advance = 3;
    } else if (w2 && CLAUSE_KEYWORDS.includes(w2)) {
      matchedClause = w2;
      advance = 2;
    } else if (w1 && CLAUSE_KEYWORDS.includes(w1)) {
      matchedClause = w1;
      advance = 1;
    }

    if (matchedClause) {
      const kw = uppercaseKw ? matchedClause : matchedClause.toLowerCase();
      if (out.length > 0) out += '\n';
      out += kw;
      i += advance;
      continue;
    }

    if (t.type === 'word' && (w1 === 'AND' || w1 === 'OR')) {
      const kw = uppercaseKw ? w1 : w1.toLowerCase();
      out += `\n${pad}${kw}`;
      i++;
      continue;
    }

    if (t.type === 'punct' && t.value === ',') {
      out += `,\n${pad}`;
      i++;
      continue;
    }

    if (t.type === 'punct' && t.value === ';') {
      out += ';\n';
      i++;
      continue;
    }

    const val = t.type === 'word' && uppercaseKw && UPPER_KEYWORDS.has(w1) ? w1 : t.value;
    const prevChar = out[out.length - 1];
    const needsSpace =
      out.length > 0 &&
      prevChar !== '\n' &&
      prevChar !== ' ' &&
      prevChar !== '(' &&
      !(t.type === 'punct' && (t.value === ')' || t.value === '(' || t.value === ';'));

    out += (needsSpace ? ' ' : '') + val;
    i++;
  }

  return out.trim();
}

function minifySql(sql: string): string {
  const tokens = tokenizeSql(sql).filter((t) => t.type !== 'ws' && t.type !== 'comment');
  let out = '';
  for (const t of tokens) {
    const prev = out[out.length - 1];
    const noSpaceBefore = t.type === 'punct' && (t.value === ',' || t.value === ';' || t.value === ')');
    const noSpaceAfter = prev === '(' || prev === undefined;
    out += (noSpaceBefore || noSpaceAfter ? '' : ' ') + t.value;
  }
  return out.trim();
}

export function SqlFormatterTool({
  initialText,
  onStatusChange,
  defaultMode = 'format',
}: ToolProps & { defaultMode?: 'format' | 'minify' }) {
  const [input, setInput] = useState(initialText || SAMPLE_SQL);
  const [mode, setMode] = useState<'format' | 'minify'>(defaultMode);
  const [uppercaseKw, setUppercaseKw] = useState(true);
  const [indentSize, setIndentSize] = useState(2);

  useEffect(() => {
    if (initialText) setInput(initialText);
  }, [initialText]);

  const output = useMemo(() => {
    if (!input.trim()) return '';
    return mode === 'format' ? formatSql(input, uppercaseKw, indentSize) : minifySql(input);
  }, [input, mode, uppercaseKw, indentSize]);

  useEffect(() => {
    onStatusChange?.(mode === 'format' ? `Formatted (${output.split('\n').length} lines)` : `Minified (${output.length} chars)`);
  }, [mode, output, onStatusChange]);

  const handleDownload = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'query.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center p-0.5 rounded-lg border" style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}>
            {(['format', 'minify'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className="px-3 py-1 rounded-md text-[12px] font-medium capitalize cursor-pointer"
                style={
                  mode === m
                    ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow-card)' }
                    : { color: 'var(--text-secondary)' }
                }
              >
                {m}
              </button>
            ))}
          </div>

          {mode === 'format' && (
            <>
              <label className="inline-flex items-center gap-1.5 text-[12px] cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                <input type="checkbox" checked={uppercaseKw} onChange={(e) => setUppercaseKw(e.target.checked)} />
                Uppercase keywords
              </label>
              <select
                value={indentSize}
                onChange={(e) => setIndentSize(Number(e.target.value))}
                className="h-8 px-2 rounded-lg border text-[12px]"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                <option value={2}>2 spaces</option>
                <option value={4}>4 spaces</option>
              </select>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <CopyButton text={output} />
          <DownloadButton onClick={handleDownload} disabled={!output} label="Save .sql" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PanelCard>
          <div className="flex items-center justify-between mb-1.5">
            <FieldLabel>SQL Input</FieldLabel>
            <button
              type="button"
              onClick={() => setInput(SAMPLE_SQL)}
              className="text-[12px] font-medium hover:underline cursor-pointer"
              style={{ color: 'var(--accent)' }}
            >
              Sample
            </button>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            className="w-full h-80 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
        <PanelCard>
          <FieldLabel>SQL Output</FieldLabel>
          <textarea
            readOnly
            value={output}
            spellCheck={false}
            className="w-full h-80 p-3 rounded-lg border font-mono-code text-[12px] resize-y focus:outline-none"
            style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          />
        </PanelCard>
      </div>
    </div>
  );
}
