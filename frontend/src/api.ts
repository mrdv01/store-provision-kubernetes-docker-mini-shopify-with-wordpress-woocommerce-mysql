import axios from 'axios';
import { Store, StoreType } from './types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getStores = async (): Promise<Store[]> => {
  const response = await api.get<Store[]>('/stores');
  return response.data;
};

export const createStore = async (type: StoreType = 'woocommerce'): Promise<Store> => {
  const response = await api.post<Store>('/stores', { type });
  return response.data;
};

export const deleteStore = async (id: string): Promise<void> => {
  await api.delete(`/stores/${id}`);
};
