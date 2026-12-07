import { Layers, Lightbulb, MessageSquareText, Package } from 'lucide-react'

export type ItemKind = 'product' | 'feature' | 'solution'

/** One icon per kind of item, used everywhere (lists, recent activity, headers). Micro copy solutions get their own. */
export function ItemIcon({ kind, section }: { kind: ItemKind; section?: string }) {
  if (kind === 'product') return <Package />
  if (kind === 'feature') return <Layers />
  return /micro\s*copy/i.test(section ?? '') ? <MessageSquareText /> : <Lightbulb />
}
