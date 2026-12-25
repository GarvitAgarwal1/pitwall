"""Pydantic v2 schemas for Circuits Directory and Historical Results."""

from typing import List, Optional
from pydantic import BaseModel, Field


class CircuitWinnerItem(BaseModel):
    year: int
    driver_name: str
    constructor_name: str
    time: str
    laps: int
    fastest_lap: Optional[str] = None
    fastest_lap_driver: Optional[str] = None


class CircuitRecord(BaseModel):
    names: List[str]
    wins: int


class CircuitInfo(BaseModel):
    races_held_count: Optional[int] = None
    layout_count: Optional[int] = None
    direction: Optional[str] = None
    driver_record: Optional[CircuitRecord] = None
    team_record: Optional[CircuitRecord] = None
    circuit_id: str
    circuit_name: str
    locality: str
    country: str
    lat: float
    long: float
    length_km: Optional[float] = None
    turns: Optional[int] = None
    laps: Optional[int] = None
    race_distance_km: Optional[float] = None
    drs_zones: Optional[int] = None
    first_grand_prix: Optional[int] = None
    lap_record_time: Optional[str] = None
    lap_record_driver: Optional[str] = None
    lap_record_year: Optional[int] = None
    map_image: Optional[str] = None
    years_hosted: List[int] = Field(default_factory=list)
    is_current_season: bool = False
    round_current: Optional[int] = None
    past_winners: List[CircuitWinnerItem] = Field(default_factory=list)


class CircuitsListResponse(BaseModel):
    archive_start_year: int = 1950
    archive_end_year: int = 2027
    current_season: int = 2027
    circuits: List[CircuitInfo]


class CircuitPoleItem(BaseModel):
    year: int
    driver_name: str
    time: str


class CircuitHistoryResponse(BaseModel):
    circuit_id: str
    circuit_name: str
    first_held_year: Optional[int] = None
    races_held_count: int
    past_winners: List[CircuitWinnerItem]
    past_pole_sitters: List[CircuitPoleItem]
