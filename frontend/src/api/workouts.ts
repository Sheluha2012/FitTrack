import { api } from './client'

export interface WorkoutExerciseRequest {
  exerciseId: number
  position: number
  targetSets: number
  targetRepsMin: number | null
  targetRepsMax: number | null
  targetWeightKg: number | null
}

export interface WorkoutRequest {
  name: string
  description: string | null
  exercises: WorkoutExerciseRequest[]
}

export interface WorkoutExerciseResponse {
  id: number
  exerciseId: number
  exerciseName: string
  muscleGroup: string
  position: number
  targetSets: number
  targetRepsMin: number | null
  targetRepsMax: number | null
  targetWeightKg: number | null
}

export interface WorkoutResponse {
  id: number
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
  exercises: WorkoutExerciseResponse[]
}

export interface ExerciseOption {
  id: number
  name: string
  muscleGroup: string
  equipment: string | null
  isPublic: boolean
}

export async function getWorkouts(): Promise<WorkoutResponse[]> {
  const response = await api.get<WorkoutResponse[]>('/workouts')
  return response.data
}

export async function getWorkout(id: number): Promise<WorkoutResponse> {
  const response = await api.get<WorkoutResponse>(`/workouts/${id}`)
  return response.data
}

export async function createWorkout(
  data: WorkoutRequest,
): Promise<WorkoutResponse> {
  const response = await api.post<WorkoutResponse>('/workouts', data)
  return response.data
}

export async function updateWorkout(
  id: number,
  data: WorkoutRequest,
): Promise<WorkoutResponse> {
  const response = await api.put<WorkoutResponse>(`/workouts/${id}`, data)
  return response.data
}

export async function deleteWorkout(id: number): Promise<void> {
  await api.delete(`/workouts/${id}`)
}

export async function getExerciseOptions(): Promise<ExerciseOption[]> {
  const response = await api.get<ExerciseOption[]>('/exercises')
  return response.data
}