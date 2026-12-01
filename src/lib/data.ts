import { useEffect, useState } from 'react'
import {
  addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, query, updateDoc, where, writeBatch,
  type DocumentData, type QueryConstraint,
} from 'firebase/firestore'
import { db } from './firebase'
import { deleteAttachments } from './storage'
import type { Attachment, Feature, Note, Solution, Visibility } from './types'

const col = (wid: string, name: string) => collection(db!, 'workspaces', wid, name)

interface Live<T> { items: T[]; loading: boolean; error: string }

/** Live list of documents from one collection. Updates on its own when data changes. */
export function useDocs<T extends { id: string }>(
  wid: string | undefined,
  name: string,
  filters: [string, string][] = [],
): Live<T> {
  const key = JSON.stringify([wid, name, filters])
  const [state, setState] = useState<Live<T>>({ items: [], loading: true, error: '' })
  useEffect(() => {
    if (!wid || !db) {
      setState({ items: [], loading: false, error: '' })
      return
    }
    setState((s) => ({ ...s, loading: true, error: '' }))
    const cons: QueryConstraint[] = filters.map(([f, v]) => where(f, '==', v))
    return onSnapshot(
      query(col(wid, name), ...cons),
      (snap) =>
        setState({
          items: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as T),
          loading: false,
          error: '',
        }),
      (err) => setState({ items: [], loading: false, error: err.message }),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return state
}

/** Live single document. `item` is null when it doesn't exist or isn't readable. */
export function useDocById<T extends { id: string }>(wid: string | undefined, name: string, id: string | undefined) {
  const [state, setState] = useState<{ item: T | null; loading: boolean; error: string }>({
    item: null, loading: true, error: '',
  })
  useEffect(() => {
    if (!wid || !id || !db) {
      setState({ item: null, loading: false, error: '' })
      return
    }
    return onSnapshot(
      doc(db, 'workspaces', wid, name, id),
      (d) => setState({ item: d.exists() ? ({ id: d.id, ...d.data() } as unknown as T) : null, loading: false, error: '' }),
      (err) => setState({ item: null, loading: false, error: err.message }),
    )
  }, [wid, name, id])
  return state
}

export async function addItem(wid: string, name: string, data: DocumentData): Promise<string> {
  const now = Date.now()
  const ref = await addDoc(col(wid, name), { ...data, createdAt: now, updatedAt: now })
  return ref.id
}

export function updateItem(wid: string, name: string, id: string, patch: DocumentData) {
  return updateDoc(doc(db!, 'workspaces', wid, name, id), { ...patch, updatedAt: Date.now() })
}

export function removeItem(wid: string, name: string, id: string) {
  return deleteDoc(doc(db!, 'workspaces', wid, name, id))
}

const ref = (wid: string, name: string, id: string) => doc(db!, 'workspaces', wid, name, id)

async function docsBy<T>(wid: string, name: string, field: string, value: string): Promise<(T & { id: string })[]> {
  const snap = await getDocs(query(col(wid, name), where(field, '==', value)))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as T & { id: string })
}
const notesBy = (wid: string, field: 'solutionId' | 'featureId', value: string) => docsBy<Note>(wid, 'notes', field, value)
const attachmentsOf = (notes: Note[]): Attachment[] => notes.flatMap((n) => n.attachments ?? [])

/** Switch a feature, its solutions and their notes between private and public in one step. */
export async function setFeatureVisibility(wid: string, feature: Feature, v: Visibility, solutions: Solution[]) {
  const batch = writeBatch(db!)
  const now = Date.now()
  batch.update(ref(wid, 'features', feature.id), { visibility: v, updatedAt: now })
  for (const s of solutions) batch.update(ref(wid, 'solutions', s.id), { visibility: v, updatedAt: now })
  for (const n of await notesBy(wid, 'featureId', feature.id)) batch.update(ref(wid, 'notes', n.id), { visibility: v })
  await batch.commit()
}

/* ---------- Archive: hide first, delete only from the Archive ---------- */

/** Archive a feature with its solutions. They are hidden everywhere and made private (so no longer shared). */
export async function archiveFeature(wid: string, feature: Feature, solutions: Solution[]) {
  const batch = writeBatch(db!)
  const now = Date.now()
  batch.update(ref(wid, 'features', feature.id), { archived: true, archivedAt: now, visibility: 'private', updatedAt: now })
  for (const s of solutions) {
    if (s.archived) continue // already archived on its own; stays that way when the feature is restored
    batch.update(ref(wid, 'solutions', s.id), { archived: true, archivedAt: now, archivedBy: 'feature', visibility: 'private', updatedAt: now })
  }
  for (const n of await notesBy(wid, 'featureId', feature.id)) batch.update(ref(wid, 'notes', n.id), { visibility: 'private' })
  await batch.commit()
}

/** Restore a feature and the solutions that were archived along with it. Everything stays private until re-shared. */
export async function restoreFeature(wid: string, feature: Feature, solutions: Solution[]) {
  const batch = writeBatch(db!)
  const now = Date.now()
  batch.update(ref(wid, 'features', feature.id), { archived: false, updatedAt: now })
  for (const s of solutions) if (s.archived && s.archivedBy === 'feature') batch.update(ref(wid, 'solutions', s.id), { archived: false, archivedBy: '', updatedAt: now })
  await batch.commit()
}

export async function archiveSolution(wid: string, solution: Solution) {
  const batch = writeBatch(db!)
  const now = Date.now()
  batch.update(ref(wid, 'solutions', solution.id), { archived: true, archivedAt: now, archivedBy: 'solution', visibility: 'private', updatedAt: now })
  for (const n of await notesBy(wid, 'solutionId', solution.id)) batch.update(ref(wid, 'notes', n.id), { visibility: 'private' })
  await batch.commit()
}

export function restoreSolution(wid: string, solution: Solution) {
  return updateItem(wid, 'solutions', solution.id, { archived: false, archivedBy: '' })
}

/** PERMANENT. Delete a feature, its solutions, notes and attached files. To-dos are kept but unlinked. Call only from the Archive. */
export async function deleteFeature(wid: string, featureId: string) {
  const [solutions, notes, tasks] = await Promise.all([
    docsBy<Solution>(wid, 'solutions', 'featureId', featureId), notesBy(wid, 'featureId', featureId), docsBy<{ id: string }>(wid, 'tasks', 'featureId', featureId),
  ])
  await deleteAttachments(attachmentsOf(notes))
  const batch = writeBatch(db!)
  for (const n of notes) batch.delete(ref(wid, 'notes', n.id))
  for (const s of solutions) batch.delete(ref(wid, 'solutions', s.id))
  for (const t of tasks) batch.update(ref(wid, 'tasks', t.id), { featureId: '', solutionId: '' })
  batch.delete(ref(wid, 'features', featureId))
  await batch.commit()
}

/** PERMANENT. Delete a solution, its notes and attached files. Its to-dos stay on the feature but are unlinked from it. Call only from the Archive. */
export async function deleteSolution(wid: string, solutionId: string) {
  const [notes, tasks] = await Promise.all([notesBy(wid, 'solutionId', solutionId), docsBy<{ id: string }>(wid, 'tasks', 'solutionId', solutionId)])
  await deleteAttachments(attachmentsOf(notes))
  const batch = writeBatch(db!)
  for (const n of notes) batch.delete(ref(wid, 'notes', n.id))
  for (const t of tasks) batch.update(ref(wid, 'tasks', t.id), { solutionId: '' })
  batch.delete(ref(wid, 'solutions', solutionId))
  await batch.commit()
}

/** Delete one note and its attached files. */
export async function deleteNote(wid: string, note: Note) {
  await deleteAttachments(note.attachments ?? [])
  await removeItem(wid, 'notes', note.id)
}

/**
 * Move a solution under another feature (which may belong to a different product).
 * The solution and its notes take on the new feature's visibility; its to-dos follow it.
 */
export async function moveSolution(wid: string, solution: Solution, target: Feature, taskIds: string[]) {
  const batch = writeBatch(db!)
  const now = Date.now()
  batch.update(ref(wid, 'solutions', solution.id), { featureId: target.id, visibility: target.visibility, updatedAt: now })
  for (const id of taskIds) batch.update(ref(wid, 'tasks', id), { featureId: target.id, updatedAt: now })
  for (const n of await notesBy(wid, 'solutionId', solution.id)) batch.update(ref(wid, 'notes', n.id), { featureId: target.id, visibility: target.visibility })
  await batch.commit()
}

/** Move a feature to another product. Its solutions and to-dos stay attached to the feature. */
export function moveFeature(wid: string, feature: Feature, productId: string, productName: string) {
  return updateDoc(ref(wid, 'features', feature.id), { productId, productName, updatedAt: Date.now() })
}
