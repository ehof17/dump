from abc import ABC, abstractmethod
from typing import Dict, Any
import requests

class Component(ABC):
    @abstractmethod
    def operation(self) -> Dict[str, Any]:
        pass


class RequestComponent(Component):
    def operation(self) -> Dict[str, Any]:
        return {}   # start with empty request

class Decorator(Component):

    def __init__(self, component: Component):
        self._component = component

    def operation(self) -> Dict[str, Any]:
        return self._component.operation()


class TeamDecorator(Decorator):

    def __init__(self, component: Component, team: str):
        super().__init__(component)
        self.team = team

    def operation(self) -> Dict[str, Any]:
        req = self._component.operation()

        new_req = dict(req)
        new_req["TeamAtYear"] = self.team

        return new_req

class YearDecorator(Decorator):

    def __init__(self, component: Component, year: int):
        super().__init__(component)
        self.year = year

    def operation(self) -> Dict[str, Any]:
        req = self._component.operation()

        new_req = dict(req)
        new_req["Year"] = self.year

        return new_req

class PositionDecorator(Decorator):

    def __init__(self, component: Component, position: str):
        super().__init__(component)
        self.position = position

    def operation(self) -> Dict[str, Any]:
        req = self._component.operation()

        new_req = dict(req)
        new_req["FantPos"] = self.position

        return new_req
    
def build_additional_restrict(team=None, year=None, pos=None):
    req = RequestComponent()

    if team:
        req = TeamDecorator(req, team)

    if year:
        req = YearDecorator(req, year)

    if pos:
        req = PositionDecorator(req, pos)

    return req.operation()

if __name__ == "__main__":

    base_request = RequestComponent()


    url = "https://game.elijah-hoffman.org/scraper_api/scrape"

    # Build additionalRestrict using decorators
    req = RequestComponent()
    req = YearDecorator(req, 2021)
    req = PositionDecorator(req, "TE")

    additional_restrict = build_additional_restrict(
        year=2021,
        pos="TE"
    )

    payload = {
        "query": "Hunter Henry",
        "scraper": "profootballreference",
        "gameType": "fantasy",
        "additionalRestrict": additional_restrict
    }

    res = requests.post(url, json=payload)
    print(res.json())

