import { api } from './client'

export interface GoalRequest {
  title: string
  description: string | null
  targetValue: number
  currentValue: number
  unit: string
  dueDate: string | null
}

export interface GoalResponse {
  id: number
  title: string
  description: string | null
  targetValue: number
  currentValue: number
  unit: string
  dueDate: string | null
  completed: boolean
  createdAt: string
}

export async function getGoals(): Promise<GoalResponse[]> {
  const response = await api.get<GoalResponse[]>('/goals')
  return response.data
}

export async function createGoal(data: GoalRequest): Promise<GoalResponse> {
  const response = await api.post<GoalResponse>('/goals', data)
  return response.data
}

export async function updateGoal(
  id: number,
  data: GoalRequest,
): Promise<GoalResponse> {
  const response = await api.put<GoalResponse>(`/goals/${id}`, data)
  return response.data
}

export async function deleteGoal(id: number): Promise<void> {
  await api.delete(`/goals/${id}`)
}