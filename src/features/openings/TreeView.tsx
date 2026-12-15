import { ChevronDown, ChevronRight, Zap } from 'lucide-react';
import { useState } from 'react';
import type { TreeNode } from '@/data/types';
import { whoMoved } from '@/lib/repertoire/parse';

function label(n: TreeNode): string {
  const num = Math.ceil(n.ply / 2);
  return whoMoved(n.ply) === 'white' ? `${num}. ${n.san}` : `${num}... ${n.san}`;
}

interface Ctx {
  current: string[];
  onSelect: (path: string[]) => void;
}

function Row({ node, path, ctx }: { node: TreeNode; path: string[]; ctx: Ctx }) {
  const me = [...path, node.san];
  const active = me.join(' ') === ctx.current.join(' ');
  const onPath = ctx.current.join(' ').startsWith(me.join(' '));
  return (
    <li>
      <button
        onClick={() => ctx.onSelect(me)}
        aria-current={active ? 'true' : undefined}
        className={`flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-1 text-left text-sm ${
          active ? 'bg-raise' : 'hover:bg-panel-2'
        } ${onPath ? 'font-bold text-ink' : 'text-ink/85'}`}
      >
        <span className="font-mono">{label(node)}</span>
        {node.trap && <Zap size={12} className="text-warn" aria-label="Trap" />}
        {node.avoid && <span className="rounded bg-danger/20 px-1 text-[10px] font-bold text-danger-text">avoid</span>}
        {node.frequency !== undefined && node.frequency > 0 && (
          <span className="ml-auto text-xs text-muted">{Math.round(node.frequency * 100)}%</span>
        )}
      </button>
    </li>
  );
}

function Variation({ node, path, ctx }: { node: TreeNode; path: string[]; ctx: Ctx }) {
  const [open, setOpen] = useState(true);
  return (
    <li className="ml-2 border-l border-line pl-1">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={`${open ? 'Collapse' : 'Expand'} variation ${label(node)}`}
        className="flex items-center gap-1 px-1 text-[11px] font-semibold uppercase tracking-wide text-muted hover:text-ink"
      >
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />} Variation
      </button>
      {open && (
        <ul>
          <Seq siblings={[node]} path={path} ctx={ctx} />
        </ul>
      )}
    </li>
  );
}

/** One line of play: the first sibling continues flat; other siblings become indented variations. */
function Seq({ siblings, path, ctx }: { siblings: TreeNode[]; path: string[]; ctx: Ctx }) {
  const [main, ...alts] = siblings;
  if (!main) return null;
  const me = [...path, main.san];
  return (
    <>
      <Row node={main} path={path} ctx={ctx} />
      {alts.map((a) => (
        <Variation key={a.san} node={a} path={path} ctx={ctx} />
      ))}
      {main.children.length > 0 && <Seq siblings={main.children} path={me} ctx={ctx} />}
    </>
  );
}

export function TreeView({ root, current, onSelect }: { root: TreeNode; current: string[]; onSelect: (path: string[]) => void }) {
  return (
    <ul className="p-2" data-testid="tree-view">
      <Seq siblings={root.children} path={[]} ctx={{ current, onSelect }} />
    </ul>
  );
}
