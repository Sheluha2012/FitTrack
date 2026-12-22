import { api } from './client'

export interface Exercise {
  id: number
  name: string
  description: string | null
  muscleGroup: string
  equipment: string | null
  isPublic: boolean
}

export interface ExerciseRequest {
  name: string
  description?: string
  muscleGroup: string
  equipment?: string
}

export async function getExercises(): Promise<Exercise[]> {
  const response = await api.get<Exercise[]>('/exercises')
  return response.data
}

export async function createExercise(
  data: ExerciseRequest,
): Promise<Exercise> {
  const response = await api.post<Exercise>('/exercises', data)
  return response.data
}

export async function deleteExercise(id: number): Promise<void> {
  await api.delete(`/exercises/${id}`)
}