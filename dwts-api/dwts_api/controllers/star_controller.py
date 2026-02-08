from litestar import Controller, get, post, put, patch, delete
from litestar.dto import DTOData
from dwts_api.managers.star_manager import StarManager
from dwts_api.models import DWTSStar
class StarController(Controller):
    path = "/star"

    @get(path="/{user_name:str}")
    async def search_user(self, star_manager: StarManager, user_name:str) -> DWTSStar:
        print("attempting to search", user_name)
        msg = star_manager.get_star(user_name)
        return msg

