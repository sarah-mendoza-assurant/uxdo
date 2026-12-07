import {
  CircleCheck, Clock, Code, GitBranch, Lightbulb, ListChecks, MessageCircle, PenTool, StickyNote, Type, type LucideIcon,
} from 'lucide-react'
import type { NoteTag } from './types'

export const NOTE_TAGS: { id: NoteTag; label: string; desc: string; Icon: LucideIcon }[] = [
  { id: 'design-update', label: 'Design update', desc: 'New designs, iterations or changes to an existing design.', Icon: PenTool },
  { id: 'design-decision', label: 'Design decision', desc: 'Decisions made and the rationale behind them.', Icon: Lightbulb },
  { id: 'edge-case', label: 'Edge case', desc: 'Exceptions, conditional behavior and alternate flows.', Icon: GitBranch },
  { id: 'ux-copy', label: 'UX copy', desc: 'Microcopy, helper text, error messages and content changes.', Icon: Type },
  { id: 'requirements', label: 'Requirements', desc: 'New requirements, constraints or scope changes.', Icon: ListChecks },
  { id: 'feedback', label: 'Feedback', desc: 'Feedback from stakeholders, users or UX peers.', Icon: MessageCircle },
  { id: 'dev-review', label: 'Dev review', desc: 'Technical discussions, feasibility and implementation notes.', Icon: Code },
  { id: 'handoff', label: 'Handoff', desc: 'Final designs, annotations and development deliverables.', Icon: CircleCheck },
  { id: 'future', label: 'Future consideration', desc: 'Potential enhancements that are not part of the current scope.', Icon: Clock },
  { id: 'general', label: 'General note', desc: 'Meeting notes, reminders or other useful context.', Icon: StickyNote },
]

export const tagInfo = (t: NoteTag) => NOTE_TAGS.find((x) => x.id === t) ?? NOTE_TAGS[NOTE_TAGS.length - 1]

/** Small coloured label with an icon and the tag name (colour is never the only signal). */
export function TagChip({ tag }: { tag: NoteTag }) {
  const { label, Icon } = tagInfo(tag)
  return <span className={`tagchip t-${tag}`}><Icon aria-hidden />{label}</span>
}
