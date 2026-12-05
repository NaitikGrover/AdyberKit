import { useMemo, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import type { ToolProps } from '../../types/tool';
import { CopyButton, FieldLabel, PanelCard } from '../../components/ui/ToolPrimitives';

function splitIntoThread(text: string, limit: number, includeNumbers: boolean): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  const paragraphs = cleaned.split(/\n+/);
  const reserve = includeNumbers ? 8 : 0; // room for " (12/12)"
  const maxLen = Math.max(40, limit - reserve);

  const chunks: string[] = [];
  let current = '';

  const pushWord = (word: string) => {
    if (!current) {
      if (word.length <= maxLen) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += maxLen) {
          chunks.push(word.slice(i, i + maxLen));
        }
      }
      return;
    }
    if (current.length + 1 + word.length <= maxLen) {
      current += ` ${word}`;
    } else {
      chunks.push(current);
      current = '';
      pushWord(word);
    }
  };

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    for (const w of words) pushWord(w);
    if (current) {
      chunks.push(current);
      current = '';
    }
  }
  if (current) chunks.push(current);

  if (!includeNumbers || chunks.length <= 1) return chunks;
  return chunks.map((c, idx) => `${c} (${idx + 1}/${chunks.length})`);
}

export function ThreadSplitterTool({ initialText }: ToolProps) {
  const [text, setText] = useState(
    initialText ||
      'Shipping great developer tools means sweating the small details: fast keyboard navigation, zero-latency local processing, and clean typography.\n\nWhen every utility runs directly in the browser via Web Crypto, Canvas, and Web Audio, users keep complete privacy without waiting on server round-trips.'
  );
  const [charLimit, setCharLimit] = useState(280);
  const [includeNumbers, setIncludeNumbers] = useState(true);

  const posts = useMemo(() => splitIntoThread(text, charLimit, includeNumbers), [text, charLimit, includeNumbers]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <PanelCard className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLabel>Source Text ({text.length} chars)</FieldLabel>
          <div className="flex items-center gap-3 text-[12px]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={includeNumbers} onChange={(e) => setIncludeNumbers(e.target.checked)} />
              <span>Add (1/N)</span>
            </label>
            <select
              value={charLimit}
              onChange={(e) => setCharLimit(Number(e.target.value))}
              className="h-7 px-2 rounded border text-[12px]"
              style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
            >
              <option value={280}>X / Twitter (280)</option>
              <option value={300}>Bluesky (300)</option>
              <option value={500}>Threads / Mastodon (500)</option>
            </select>
          </div>
        </div>
        <textarea
          rows={12}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your long-form post or article here..."
          className="w-full p-3 rounded-lg border text-[13px] leading-relaxed outline-none resize-y"
          style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        />
      </PanelCard>

      <PanelCard className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[13px] font-semibold">
            <MessageSquare size={15} style={{ color: 'var(--accent)' }} />
            <span>Thread Preview ({posts.length} {posts.length === 1 ? 'post' : 'posts'})</span>
          </div>
          <CopyButton text={posts.join('\n\n---\n\n')} label="Copy All" />
        </div>

        <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
          {posts.length === 0 ? (
            <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              Start typing on the left to split your thread.
            </p>
          ) : (
            posts.map((post, idx) => (
              <div
                key={idx}
                className="rounded-lg p-3 border space-y-2"
                style={{ backgroundColor: 'var(--bg-raised)', borderColor: 'var(--border-hairline)' }}
              >
                <p className="text-[13px] whitespace-pre-wrap leading-relaxed">{post}</p>
                <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                  <span
                    className="text-[11px] font-mono-code tabular-nums"
                    style={{ color: post.length > charLimit ? 'var(--negative)' : 'var(--text-muted)' }}
                  >
                    Post {idx + 1} · {post.length}/{charLimit}
                  </span>
                  <CopyButton text={post} />
                </div>
              </div>
            ))
          )}
        </div>
      </PanelCard>
    </div>
  );
}
