import { api } from './client'

export interface BodyMetric {
  id: number;
  weightKg: number | null;
  heightCm: number | null;
  measuredAt: string;
}

export interface BodyMetricRequest {
  weightKg: number | null;
  heightCm: number | null;
}

export const getBodyMetrics = async (): Promise<BodyMetric[]> => {
  const response = await api.get<BodyMetric[]>("/body-metrics");
  return response.data;
};

export const getLatestBodyMetric = async (): Promise<BodyMetric> => {
  const response = await api.get<BodyMetric>("/body-metrics/latest");
  return response.data;
};

export const getBodyMetricById = async (
  id: number
): Promise<BodyMetric> => {
  const response = await api.get<BodyMetric>(`/body-metrics/${id}`);
  return response.data;
};

export const createBodyMetric = async (
  data: BodyMetricRequest
): Promise<BodyMetric> => {
  const response = await api.post<BodyMetric>("/body-metrics", data);
  return response.data;
};

export const updateBodyMetric = async (
  id: number,
  data: BodyMetricRequest
): Promise<BodyMetric> => {
  const response = await api.put<BodyMetric>(`/body-metrics/${id}`, data);
  return response.data;
};

export const deleteBodyMetric = async (id: number): Promise<void> => {
  await api.delete(`/body-metrics/${id}`);
};