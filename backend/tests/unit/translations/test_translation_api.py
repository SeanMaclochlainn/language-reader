import pytest
from pytest_mock import MockerFixture
from rest_framework.test import APIClient

from language_reader.translations.translator import Translator


class MockTranslator(Translator):
    def translate(self, text: str) -> str:
        return "Sample translation"


@pytest.fixture
def mock_translator(mocker: MockerFixture) -> None:
    mocker.patch("language_reader.translations.translator.OpenAITranslator", MockTranslator)


def test_translation_api(mock_translator: None) -> None:
    """When we call the translate API, we should get back the translated text and the original
    text"""
    assert APIClient().post(
        "/translate/", {"text": "This is a test. Let's translate it!"}
    ).data == {
        "original": "This is a test. Let's translate it!",
        "translation": "Sample translation",
    }
