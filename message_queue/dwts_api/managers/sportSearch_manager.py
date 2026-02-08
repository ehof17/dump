import pandas as pd
from dwts_api.models import SportSearchRequest
class SportSearchManager:
    def __init__(self):
        self.inited = True

    def print_status(self):
        print(f"status of the maanger: {self.inited}")
        return {"chat_id":3, "text":"Printing status in sportSearchManager"}

