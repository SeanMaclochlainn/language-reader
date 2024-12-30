from rest_framework.test import APIClient


def test_translation_api() -> None:
    """When we call the translate API, we should get back the translated text and the original
    text"""
    assert APIClient().post(
        "/translate/", {"text": "This is a test. Let's translate it!"}
    ).data == {
        "original": "This is a test. Let's translate it!",
        "translation": "This is a test. Let's translate it!",
    }
