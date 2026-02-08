import json

from litestar import Controller, get, post, put, patch, delete
from litestar.dto import DTOData

from dwts_api.managers.celery_manager import process_and_respond
from dwts_api.models import SportSearchRequest, WebhookResponse
class SportSearchController(Controller):
    path = "/api/v1/sports"

    @post(path="/webhook")
    async def sport_webook(self, request:SportSearchRequest) -> WebhookResponse:
        body_bytes = await request.body()
        body_text = body_bytes.decode("utf-8")
        original_message = json.loads(body_text)
        sport_request = SportSearchRequest(**original_message)
        print(original_message)
        new_message = {'chat_id': sport_request.chat_id, 'message_text': body_text}
        process_and_respond.delay(sport_request.chat_id, new_message)
        return WebhookResponse("Message received and queued for processing")

