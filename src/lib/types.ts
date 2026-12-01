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

/** One entry in a solution's timeline. Private to the owner (never shown to visitors). */
export interface Note {
  id: string
  solutionId: string
  featureId: string
  tag: NoteTag
  title: string
  body: string
  date: string // YYYY-MM-DD, the day it happened (can be back-dated)
  link: { label: string; url: string } | null
  createdAt: number
  updatedAt: number
}
