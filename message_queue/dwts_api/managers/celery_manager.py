import time
import os

from celery import Celery
from dwts_api.managers.sportSearch_manager import SportSearchManager
import requests
from dotenv import load_dotenv, find_dotenv

ss_m = SportSearchManager()
load_dotenv(find_dotenv())

celery_app = Celery(main="sports_search", broker ="pyamqp://guest:guest@localhost//")

@celery_app.task
def process_and_respond(chat_id:str, text:str):

    # call the sportSearch here 
    time.sleep(10)
    response = f"Response to {text}"
    return "Procesed"

def send_game_message(chat_id:str, text:str):
    url = "sgdsgd"
    payload = {"chat_id":chat_id, "text": text}
    response = ss_m.print_status()
    return response




