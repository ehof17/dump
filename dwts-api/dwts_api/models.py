from dataclasses import dataclass
from typing import List
@dataclass
class DWTSSeasonResult:
    season_total_score:int
    season_number: int
    season_result: str
    week_removed: int

@dataclass
class DWTSStar:
    name: str
    season_results: List[DWTSSeasonResult]
    total_score: int

# what about people that did multiple competitions

