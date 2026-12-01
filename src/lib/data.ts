import { useEffect, useState } from 'react'
import {
  addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, query, updateDoc, where, writeBatch,
  type DocumentData, type QueryConstraint,
} from 'firebase/firestore'
import { db } from './firebase'
import type { Feature, Solution, Visibility } from './types'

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

/** Switch a feature (and all its solutions) between private and public in one step. */
export async function setFeatureVisibility(wid: string, feature: Feature, v: Visibility, solutions: Solution[]) {
  const batch = writeBatch(db!)
  const now = Date.now()
  batch.update(doc(db!, 'workspaces', wid, 'features', feature.id), { visibility: v, updatedAt: now })
  for (const s of solutions) {
    batch.update(doc(db!, 'workspaces', wid, 'solutions', s.id), { visibility: v, updatedAt: now })
  }
  await batch.commit()
}

/** Delete a feature and everything under it (solutions; to-dos are unlinked, not deleted). */
export async function deleteFeature(wid: string, featureId: string, solutions: Solution[], taskIds: string[]) {
  const batch = writeBatch(db!)
  for (const id of await noteIdsBy(wid, 'featureId', featureId)) batch.delete(doc(db!, 'workspaces', wid, 'notes', id))
  for (const s of solutions) batch.delete(doc(db!, 'workspaces', wid, 'solutions', s.id))
  for (const id of taskIds) batch.update(doc(db!, 'workspaces', wid, 'tasks', id), { featureId: '', solutionId: '' })
  batch.delete(doc(db!, 'workspaces', wid, 'features', featureId))
  await batch.commit()
}

/** Delete a solution and its notes. Its to-dos are kept (still on the feature) but unlinked from the solution. */
export async function deleteSolution(wid: string, solutionId: string, taskIds: string[]) {
  const batch = writeBatch(db!)
  for (const id of await noteIdsBy(wid, 'solutionId', solutionId)) batch.delete(doc(db!, 'workspaces', wid, 'notes', id))
  for (const id of taskIds) batch.update(doc(db!, 'workspaces', wid, 'tasks', id), { solutionId: '' })
  batch.delete(doc(db!, 'workspaces', wid, 'solutions', solutionId))
  await batch.commit()
}

/**
 * Move a solution under another feature (which may belong to a different product).
 * The solution takes on the new feature's visibility; its to-dos follow it to the new feature.
 */
export async function moveSolution(wid: string, solution: Solution, target: Feature, taskIds: string[]) {
  const batch = writeBatch(db!)
  const now = Date.now()
  batch.update(doc(db!, 'workspaces', wid, 'solutions', solution.id), { featureId: target.id, visibility: target.visibility, updatedAt: now })
  for (const id of taskIds) batch.update(doc(db!, 'workspaces', wid, 'tasks', id), { featureId: target.id, updatedAt: now })
  for (const id of await noteIdsBy(wid, 'solutionId', solution.id)) batch.update(doc(db!, 'workspaces', wid, 'notes', id), { featureId: target.id })
  await batch.commit()
}

/** Move a feature to another product. Its solutions and to-dos stay attached to the feature. */
export function moveFeature(wid: string, feature: Feature, productId: string, productName: string) {
  return updateDoc(doc(db!, 'workspaces', wid, 'features', feature.id), { productId, productName, updatedAt: Date.now() })
}

/** Ids of the notes attached to a solution (field "solutionId") or to a whole feature (field "featureId"). */
async function noteIdsBy(wid: string, field: 'solutionId' | 'featureId', value: string): Promise<string[]> {
  const snap = await getDocs(query(col(wid, 'notes'), where(field, '==', value)))
  return snap.docs.map((d) => d.id)
}
