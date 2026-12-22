import { api } from './client'

export interface StartSessionRequest {
  workoutId: number | null
  notes: string | null
}

export interface CreateExerciseSetRequest {
  exerciseId: number
  setNumber: number
  reps: number
  weightKg: number | null
  completed: boolean
}

export interface UpdateExerciseSetRequest {
  setNumber: number
  reps: number
  weightKg: number | null
  completed: boolean
}

export interface ExerciseSetResponse {
  id: number
  exerciseId: number
  exerciseName: string
  muscleGroup: string
  setNumber: number
  weightKg: number | null
  reps: number
  completed: boolean
  createdAt: string
}

export interface SessionResponse {
  id: number
  workoutId: number | null
  workoutName: string | null
  startedAt: string
  finishedAt: string | null
  notes: string | null
  sets: ExerciseSetResponse[]
}

export async function getSessions(): Promise<SessionResponse[]> {
  const response = await api.get<SessionResponse[]>('/sessions')
  return response.data
}

export async function getSession(id: number): Promise<SessionResponse> {
  const response = await api.get<SessionResponse>(`/sessions/${id}`)
  return response.data
}

export async function startSession(
  data: StartSessionRequest,
): Promise<SessionResponse> {
  const response = await api.post<SessionResponse>('/sessions', data)
  return response.data
}

export async function addExerciseSet(
  sessionId: number,
  data: CreateExerciseSetRequest,
): Promise<SessionResponse> {
  await api.post(`/sessions/${sessionId}/sets`, data)
  return getSession(sessionId)
}

export async function updateExerciseSet(
  sessionId: number,
  setId: number,
  data: UpdateExerciseSetRequest,
): Promise<SessionResponse> {
  await api.put(`/sessions/${sessionId}/sets/${setId}`, data)
  return getSession(sessionId)
}

export async function deleteExerciseSet(
  sessionId: number,
  setId: number,
): Promise<SessionResponse> {
  await api.delete(`/sessions/${sessionId}/sets/${setId}`)
  return getSession(sessionId)
}

export async function finishSession(
  sessionId: number,
): Promise<SessionResponse> {
  const response = await api.put<SessionResponse>(
    `/sessions/${sessionId}/finish`,
  )
  return response.data
}