from dataclasses import dataclass
from typing import List
@dataclass
class SportSearchRequest:
    text:str # future will add differetn ways of consuminig. so we don't need to cjhange the paylaod in multiple placed
    chat_id:str

@dataclass
class WebhookResponse:
    status:str
