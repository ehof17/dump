import json
import requests
from bs4 import BeautifulSoup
from typing import Optional
import pandas as pd

AV_LEADS = pd.read_csv('av_lead.csv')
player_codes = AV_LEADS['Player-additional']
def doICareAboutPlayer(player):
    # Criteria:
    # 1. Active after 2020
    # 2. Played for at least 4 years
    # 3. AV leader
    time_line = player["yearsActive"]
    start,end = time_line.split('-')
    start,end = int(start), int(end)
    diff = end-start
    

    if end<2011:
        return False
   
    
    return True

POSES = ["QB", "RB", "WR", "TE", "FB"]
def doICareAboutPlayerOld(player):
    # Criteria:
    # 1. Active after 2020
    # 2. Played for at least 4 years
    # 3. AV leader
    time_line = player["yearsActive"]
    start,end = time_line.split('-')
    start,end = int(start), int(end)
    diff = end-start

    if diff < 4 and end!=2025:
        return False
    if end > 2020:
        return True
    
    return False



import time

import time

class RateLimiter:
    def __init__(self, rate_per_sec: int):
        self.interval = 1.0 / rate_per_sec
        self.next_allowed = time.monotonic()

    def wait(self):
        now = time.monotonic()
        if now < self.next_allowed:
            time.sleep(self.next_allowed - now)
        self.next_allowed = time.monotonic() + self.interval


def getPlayersICareAboutLimited(players):
    cared_about_players = []

    for player in players:
        limiter.wait()
        if doICareAboutPlayer(player):
            cared_about_players.append(player)

    return cared_about_players

def getPlayersICareAbout(players):
    cared_about_players = []
    for player in players:
        if doICareAboutPlayer(player):
            cared_about_players.append(player)
    return cared_about_players

def processLetter(letter):
    file_path = f"/home/ehof/code/new_game/ref_look/jsons/nfl_new_counts_{letter}.json"
    cared_players = {}
    cnts = {}
    
    for pos in POSES:
        cnts[pos] = {"Old":0, "New":0}
    with open(file_path, "r") as f:
        data = json.load(f)
    for pos, info in data.items():
        cnts[pos]["Old"] = len(info["players"])
        cared_players_for_pos = getPlayersICareAbout(info["players"])
        cnts[pos]["New"] = len(cared_players_for_pos)
        cared_players[pos] = cared_players_for_pos
    return cared_players, cnts



    
if __name__ == "__main__":
    all_players = {pos: [] for pos in POSES}
    total_cnts = {pos: {"Old": 0, "New": 0} for pos in POSES}

    for cr in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
        print(f"Processing {cr}...")
        res, cnts = processLetter(cr)

        for pos in POSES:
            total_cnts[pos]["Old"] += cnts[pos]["Old"]
            total_cnts[pos]["New"] += cnts[pos]["New"]
            all_players[pos].extend(res.get(pos, []))

    # Save to JSON
    output_path = "/home/ehof/code/new_game/ref_look/jsons/PlayersICareAbout.json"
    with open(output_path, "w") as f:
        json.dump(all_players, f, indent=2)

    print(f"Saved Players I Care About → {output_path}")

    # Stats
    total_cnt_of_players = sum(len(v) for v in all_players.values())
    print(f"Total Count of Players I Care About: {total_cnt_of_players}")

    ONE_PAGE_SIZE = 364
    est_size = total_cnt_of_players * ONE_PAGE_SIZE
    print(f"Estimated size: {est_size} KB")
    print(f"Estimated size: {est_size / 1024:.2f} MB")
    print(f"Estimated size: {est_size / 1024 / 1024:.2f} GB")

    