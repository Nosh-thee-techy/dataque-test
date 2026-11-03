import { api, toQuery } from './client';
import type { County, ProduceType, SubCounty, Ward } from './types';

export function listCounties() {
  return api<County[]>('/locations/counties', { skipAuth: true });
}

export function listSubCounties(countyId: string) {
  return api<SubCounty[]>(
    `/locations/sub-counties${toQuery({ county_id: countyId })}`,
    { skipAuth: true },
  );
}

export function listWards(subCountyId: string) {
  return api<Ward[]>(
    `/locations/wards${toQuery({ sub_county_id: subCountyId })}`,
    { skipAuth: true },
  );
}

export function listProduceTypes() {
  return api<ProduceType[]>('/produce-types');
}
