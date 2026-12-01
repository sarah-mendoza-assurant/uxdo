export type Visibility = 'private' | 'public'

export type SolutionStatus =
  | 'requirement'
  | 'proposed'
  | 'confirmed'
  | 'shipped'
  | 'pending'
  | 'needs-review'

export const STATUSES: SolutionStatus[] = [
  'proposed',
  'confirmed',
  'shipped',
  'pending',
  'requirement',
  'needs-review',
]

export interface Product {
  id: string
  name: string
  description: string
  createdAt: number
  updatedAt: number
}

export interface Feature {
  id: string
  productId: string
  productName: string
  name: string
  summary: string
  status: string
  visibility: Visibility
  archived?: boolean
  archivedAt?: number
  createdAt: number
  updatedAt: number
}

export interface Ref {
  type: 'figma' | 'ado' | 'prototype' | 'document' | 'other'
  label: string
  url: string
}

export interface Solution {
  id: string
  featureId: string
  visibility: Visibility
  section: string
  title: string
  quickNote: string
  problem: string
  requirements: string
  solution: string
  rationale: string
  edgeCases: string
  status: SolutionStatus
  refs: Ref[]
  relatedIds?: string[] // other solutions this one is linked to
  archived?: boolean
  archivedAt?: number
  archivedBy?: 'feature' | 'solution' // 'feature' = archived because its feature was archived
  createdAt: number
  updatedAt: number
}

export type TaskStatus = 'todo' | 'in-progress' | 'in-review'

export interface Task {
  id: string
  title: string
  date: string // YYYY-MM-DD
  done: boolean
  status?: TaskStatus // optional: older tasks have none and count as 'todo'
  featureId: string
  solutionId: string
  createdAt: number
  updatedAt: number
}

export type NoteTag =
  | 'design-update' | 'design-decision' | 'edge-case' | 'ux-copy' | 'requirements'
  | 'feedback' | 'dev-review' | 'handoff' | 'future' | 'general'

/** Describes a file attached to a note. Images carry a small thumbnail; the file itself is stored under the note (see lib/files.ts). */
export interface Attachment {
  id: string
  name: string
  type: string // MIME type
  size: number // bytes, as stored
  thumb?: string // small JPEG as a data URL (images only)
}

/** One entry in a solution's timeline. Follows its solution's visibility (public only when the feature is public). */
export interface Note {
  id: string
  solutionId: string
  featureId: string
  tag: NoteTag
  title: string
  body: string
  date: string // YYYY-MM-DD, the day it happened (can be back-dated)
  link: { label: string; url: string } | null
  attachments?: Attachment[]
  visibility: Visibility
  createdAt: number
  updatedAt: number
}
