import random
import time
import requests
from bs4 import BeautifulSoup
from typing import Optional
from tqdm import tqdm

POSES = ["QB", "RB", "WR", "TE", "FB"]

session = requests.Session()
session.headers.update({
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    )
})
def doICareAboutPlayer(player):
    # Criteria:
    # 1. Active after 2000
    # 2. Played for at least 4 years
    time_line = player["yearsActive"]
    start,end = time_line.split('-')
    start,end = int(start), int(end)
    diff = end-start

    if diff < 4 and end!=2025:
        return False
    if end > 2000:
        return True
    return False

class RateLimiter:
    def __init__(self, rate_per_sec: int):
        self.interval = 1.0 / rate_per_sec
        self.next_allowed = time.monotonic()

    def wait(self):
        now = time.monotonic()
        if now < self.next_allowed:
            time.sleep(self.next_allowed - now)
        self.next_allowed = time.monotonic() + self.interval


av_limiter = RateLimiter(3)  


def get_player_av(player_url: str, max_retries: int = 5) -> Optional[int]:
    for attempt in range(1, max_retries + 1):
        av_limiter.wait()

        try:
            resp = session.get(player_url, timeout=30)

            if resp.status_code == 429:
                raise requests.HTTPError("429 Too Many Requests")

            resp.raise_for_status()
            break

        except requests.HTTPError as e:
            if "429" not in str(e) or attempt == max_retries:
                raise

            backoff = (2 ** attempt) + random.uniform(0.5, 1.5)
            print(f"429 hit, backing off {backoff:.1f}s ({attempt}/{max_retries})")
            time.sleep(backoff)

    soup = BeautifulSoup(resp.text, "html.parser")
    stats = soup.select_one(".stats_pullout")
    if not stats:
        return None

    for strong in stats.find_all("strong"):
        if strong.text.strip() == "AV":
            p = strong.find_parent("span").find_next_sibling("p")
            return int(p.text.strip()) if p else None

    return None

def getPlayersICareAbout(players):
    cared_about_players = []

    for player in tqdm(players, desc="Processing players"):
        if not doICareAboutPlayer(player):
            continue

        try:
            player["AV"] = get_player_av(player["url"])
            cared_about_players.append(player)
        except Exception as e:
            print(f"AV fetch failed for {player['name']}: {e}")

    return cared_about_players

def processLetter(letter):
    file_path = f"/home/ehof/code/new_game/ref_look/jsons/nfl_new_counts_{letter}.json"
    cared_players = {}
    cnts = {pos: {"Old": 0, "New": 0} for pos in POSES}

    with open(file_path, "r") as f:
        data = json.load(f)

    for pos, info in tqdm(data.items()):
        cnts[pos]["Old"] = len(info["players"])

        cared_players_for_pos = getPlayersICareAbout(info["players"])
        cnts[pos]["New"] = len(cared_players_for_pos)

        cared_players[pos] = cared_players_for_pos

    return cared_players, cnts

import json
from pathlib import Path

OUTPUT_PATH = Path("/home/ehof/code/new_game/ref_look/jsons/PlayersICareAbout.json")

def save_players_i_care_about(players_by_pos: dict):
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

    with open(OUTPUT_PATH, "w") as f:
        json.dump(players_by_pos, f, indent=2)

    print(f"Saved {OUTPUT_PATH}")
    
def collect_all_players():
    all_players = {pos: [] for pos in POSES}

    for letter in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
        print(f"Processing letter {letter}...")
        cared_players, _ = processLetter(letter)

        for pos, players in cared_players.items():
            all_players[pos].extend(players)

    return all_players

if __name__ == "__main__":
    all_players = collect_all_players()
    save_players_i_care_about(all_players)

    total = sum(len(v) for v in all_players.values())
    print(f"Total players I care about: {total}")