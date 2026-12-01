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
