import requests
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

url = "https://game.elijah-hoffman.org/scraper_api/scrape"


new_names = [""]
payload = {
    "query": "Hunter Henry",
    "scraper": "profootballreference",
    "gameType": "FantasyFootball",
    "additionalRestrict": {
        "Year": 2021,
        "FantPos": "TE"
    }
}

def make_request(i):
    start = time.perf_counter()
    resp = requests.post(url, json=payload)
    elapsed = time.perf_counter() - start
    return i, resp.status_code, elapsed

start_total = time.perf_counter()

with ThreadPoolExecutor(max_workers=8) as executor:
    futures = [executor.submit(make_request, i) for i in range(8)]

    for fut in as_completed(futures):
        i, status, elapsed = fut.result()
        print(f"Request {i}: status={status}, time={elapsed:.3f}s")

total_elapsed = time.perf_counter() - start_total
print(f"\nTotal wall time: {total_elapsed:.3f}s")
