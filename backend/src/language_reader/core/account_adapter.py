from collections.abc import Iterable
from re import Pattern
from uuid import uuid4

from allauth.account.adapter import DefaultAccountAdapter


class LRAccountAdapter(DefaultAccountAdapter):
    def generate_unique_username(
        self,
        txts: Iterable[object],
        regex: str | Pattern[str] | None = None,
    ) -> str:
        return str(uuid4())
