import pandas as pd
from dwts_api.models import DWTSStar, DWTSSeasonResult
class StarManager:
    def __init__(self, df):
        self.df = df
    def _get_rows_at_name(self, name:str):
        return self.df[self.df['celebrity_name'].str.lower() == name.lower()]

    def _handle_week_removed(self, df_slice):
        MAX_WEEK = 11
        result_str = df_slice["results"]
        if "Place" in result_str:
            return MAX_WEEK
        else:
            res_week = result_str.replace("Eliminated Week ", "")
            res_int = int(res_week)
            return res_int

    def _handle_total_score(self, df_slice):
        rows_to_count = [f"week{i}_total_judge_score" for i in range(1,12)]
        total_score = 0
        for row in rows_to_count:
            val = df_slice[row]
            if not (pd.isna(val)):
                total_score+= val
        return total_score
    
    def _parse_row_to_star(self, df_slice, name)-> DWTSStar:
        season_results = []
        for i, row in df_slice.iterrows():
            curr_res = self._parse_season_result(row)
            season_results.append(curr_res)
        total_score = sum(res.season_total_score for res in season_results)
        return DWTSStar(name, season_results, total_score) 

    def _parse_season_result(self, df_slice) ->DWTSSeasonResult:

        placement = df_slice['placement']
        week_removed = self._handle_week_removed(df_slice)
        total_score = self._handle_total_score(df_slice)
        season_num = df_slice['season']
        result = df_slice['results']
        name = df_slice['celebrity_name']
        return DWTSSeasonResult(total_score, season_num, result, week_removed)

    def get_star(self, name:str) -> DWTSStar:
        rows_with_star = self._get_rows_at_name(name)
        if rows_with_star.empty:
            null_seas_res = DWTSSeasonResult(0, 0, "Did not compete", 0)
            return DWTSStar(name, [null_seas_res], 0)
        return self._parse_row_to_star(rows_with_star, name)

