import { api, toQuery } from './client';
import type { InventoryItem, InventoryListQuery, InventoryWrite, Paginated } from './types';

export function listInventory(query: InventoryListQuery) {
  return api<Paginated<InventoryItem>>(
    `/inventory${toQuery({
      page: query.page,
      page_size: query.page_size,
      produce_type_id: query.produce_type_id,
      status: query.status,
    })}`,
  );
}

export function getInventory(id: string) {
  return api<InventoryItem>(`/inventory/${id}`);
}

export function createInventory(input: InventoryWrite) {
  return api<InventoryItem>('/inventory', { method: 'POST', body: input });
}

export function updateInventory(id: string, input: Partial<InventoryWrite>) {
  return api<InventoryItem>(`/inventory/${id}`, { method: 'PATCH', body: input });
}

export function deleteInventory(id: string) {
  return api<null>(`/inventory/${id}`, { method: 'DELETE' });
}
