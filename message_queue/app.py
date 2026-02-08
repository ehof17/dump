from litestar import Litestar, get, Router
from pathlib import Path
from litestar.di import Provide
from dwts_api.managers.sportSearch_manager import SportSearchManager 
from dwts_api.controllers.sportSearch_controller import SportSearchController
import pandas as pd
from litestar.config.cors import CORSConfig

cors_config = CORSConfig(allow_origins=[
        "http://192.168.0.138:3050",
        "https://game.elijah-hoffman.org",
    ])

internal_router = Router(path="/message_queue", route_handlers=[SportSearchController])
app = Litestar(route_handlers=[internal_router],
               cors_config = cors_config
               )
