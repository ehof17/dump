from litestar import Litestar, get, Router
from pathlib import Path
from litestar.di import Provide
from dwts_api.managers.star_manager import StarManager
from dwts_api.controllers.star_controller import StarController
import pandas as pd
from litestar.config.cors import CORSConfig

cors_config = CORSConfig(allow_origins=[
        "http://192.168.0.138:3000",
        "https://game.elijah-hoffman.org",
    ])

BASE_DIR = Path(__file__).parent
DATASET_PATH = BASE_DIR / "dwts_api" / "dataset" / "dwts_dataset.csv"
def on_startup(app: Litestar) -> None:
    df = pd.read_csv(DATASET_PATH)
    app.state.star_manager = StarManager(df)

def provide_star_manager() -> StarManager:
    df = pd.read_csv(DATASET_PATH)
    print("star manager initted", df.shape)
    return StarManager(df)

internal_router = Router(path="/dwts_api", route_handlers=[StarController])
app = Litestar(route_handlers=[internal_router],
               dependencies={"star_manager": Provide(provide_star_manager)},
               cors_config = cors_config
               )
