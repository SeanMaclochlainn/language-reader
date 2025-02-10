import pytest
from graphql import graphql_sync
from pytest_mock import MockerFixture

from language_reader.core.explainer import Explainer
from language_reader.core.models import Document, Explanation
from language_reader.core.views.graphql import generate_schema


class MockExplainer(Explainer):
    def explain(self, text: str) -> str:
        return "Sample explanation"


@pytest.fixture
def mock_explainer(mocker: MockerFixture) -> None:
    mocker.patch("language_reader.core.views.graphql.OpenAIExplainer", MockExplainer)


def test_explain_document(db: None, mock_explainer: None) -> None:
    mutation = f"""
    mutation {{
      explainDocument(documentId: "{Document.objects.create(content='Sample content').uuid}")
    }}
    """
    graphql_sync(generate_schema(), mutation)

    Explanation.objects.get().content == "Sample explanation"
