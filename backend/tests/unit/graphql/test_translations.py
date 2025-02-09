import pytest
from graphql import graphql_sync
from pytest_mock import MockerFixture

from language_reader.core.models import Breakdown, Document
from language_reader.core.translator import Translator
from language_reader.core.views.graphql import generate_schema


class MockTranslator(Translator):
    def translate(self, text: str) -> str:
        return "Sample translation"


@pytest.fixture
def mock_translator(mocker: MockerFixture) -> None:
    mocker.patch("language_reader.core.views.graphql.OpenAITranslator", MockTranslator)


def test_translation_text(db: None, mock_translator: None) -> None:
    mutation = f"""
    mutation {{
      translateDocument(documentId: "{Document.objects.create(content='Sample content').uuid}")
    }}
    """
    graphql_sync(generate_schema(), mutation)

    Breakdown.objects.get().content == "Sample translation"
