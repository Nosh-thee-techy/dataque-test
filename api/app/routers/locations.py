from typing import Annotated

from fastapi import APIRouter, Depends

from ..deps import get_store
from ..schemas import CountyOut, ProduceTypeOut, SubCountyOut, WardOut
from ..store.memory import MemoryStore

router = APIRouter(tags=["lookups"])


@router.get("/locations/counties", response_model=list[CountyOut])
def counties(store: Annotated[MemoryStore, Depends(get_store)]):
    return store.counties


@router.get("/locations/sub-counties", response_model=list[SubCountyOut])
def sub_counties(county_id: str, store: Annotated[MemoryStore, Depends(get_store)]):
    return [row for row in store.sub_counties if row["county_id"] == county_id]


@router.get("/locations/wards", response_model=list[WardOut])
def wards(sub_county_id: str, store: Annotated[MemoryStore, Depends(get_store)]):
    return [row for row in store.wards if row["sub_county_id"] == sub_county_id]


@router.get("/produce-types", response_model=list[ProduceTypeOut])
def produce_types(store: Annotated[MemoryStore, Depends(get_store)]):
    return store.produce_types
