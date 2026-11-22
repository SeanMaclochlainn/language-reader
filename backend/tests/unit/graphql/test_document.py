from datetime import timedelta

from django.utils import timezone

from language_reader.core.models import (
    Document,
    Explanation,
    ExplanationStatus,
    ExplanationType,
    LRUser,
    Prompt,
)
from tests.graphql_helpers import execute_graphql


def test_documents_endpoint_returns_signed_in_users_documents(db: None, user: LRUser) -> None:
    """When we call the documents endpoint then the signed-in user's documents should be returned."""
    doc = Document.objects.create(title="Sample document", created_by=user)
    prompt = Prompt.objects.create(
        title="Sample",
        position=0,
        text="Sample prompt",
        explanation_type=ExplanationType.BREAKDOWN_EXPLANATION,
    )
    explanation = Explanation.objects.create(
        document=doc,
        content={
            "entries": [
                {
                    "source_text": "こんにちは",
                    "reading": "こんにちは",
                    "explanation": "A greeting.",
                }
            ],
        },
        start_offset=0,
        end_offset=1,
        prompt=prompt,
    )

    query = """
    {
      documents{
        items{
          id
          title
          content
          explanations{
            items{
              id
              content{
                __typename
                ... on BreakdownExplanationResult{
                  entries{
                    sourceText
                    reading
                    explanation
                  }
                }
              }
              startOffset
              endOffset
              status
              isVisible
              prompt{
                id
                text
                explanationType
              }
            }
          }
        }
      }
    }
    """
    assert (res := execute_graphql(query, user=user)).data
    assert res.data["documents"]["items"] == [
        {
            "id": str(doc.uuid),
            "title": "Sample document",
            "content": "",
            "explanations": {
                "items": [
                    {
                        "id": str(explanation.uuid),
                        "content": {
                            "__typename": "BreakdownExplanationResult",
                            "entries": [
                                {
                                    "sourceText": "こんにちは",
                                    "reading": "こんにちは",
                                    "explanation": "A greeting.",
                                }
                            ],
                        },
                        "startOffset": 0,
                        "endOffset": 1,
                        "status": "GENERATING",
                        "isVisible": False,
                        "prompt": {
                            "id": str(prompt.uuid),
                            "text": prompt.text,
                            "explanationType": "BREAKDOWN_EXPLANATION",
                        },
                    }
                ]
            },
        }
    ]


def test_documents_endpoint_returns_furigana_annotations_as_inline_segments(
    db: None, user: LRUser
) -> None:
    """When documents are queried, furigana annotations should serialize as inline segments."""
    explanation = Explanation.objects.create(
        document=Document.objects.create(
            title="Sample document", content="犬は、町へ来ました。", created_by=user
        ),
        content={
            "annotations": [
                {
                    "text": "犬",
                    "reading": "いぬ",
                },
                {"text": "町", "reading": "まち"},
                {"text": "来", "reading": "き"},
            ],
        },
        start_offset=0,
        end_offset=10,
        prompt=Prompt.objects.create(
            title="Add furigana",
            position=0,
            text="Add furigana",
            explanation_type=ExplanationType.FURIGANA_ANNOTATIONS,
        ),
        status=ExplanationStatus.COMPLETED,
    )

    query = """
    {
      documents{
        items{
          explanations{
            items{
              id
              content{
                __typename
                ... on InlineAnnotationsResult{
                  segments{
                    text
                    reading
                  }
                }
              }
            }
          }
        }
      }
    }
    """
    assert (res := execute_graphql(query, user=user)).data
    assert res.data["documents"]["items"] == [
        {
            "explanations": {
                "items": [
                    {
                        "id": str(explanation.uuid),
                        "content": {
                            "__typename": "InlineAnnotationsResult",
                            "segments": [
                                {
                                    "text": "犬",
                                    "reading": "いぬ",
                                },
                                {
                                    "text": "は、",
                                    "reading": None,
                                },
                                {
                                    "text": "町",
                                    "reading": "まち",
                                },
                                {
                                    "text": "へ",
                                    "reading": None,
                                },
                                {
                                    "text": "来",
                                    "reading": "き",
                                },
                                {
                                    "text": "ました。",
                                    "reading": None,
                                },
                            ],
                        },
                    }
                ]
            }
        }
    ]


def test_documents_endpoint_returns_romaji_annotations(db: None, user: LRUser) -> None:
    """When documents are queried, romaji annotations should serialize as inline segments."""
    explanation = Explanation.objects.create(
        document=Document.objects.create(
            title="Sample document", content="犬は、町へ来ました。", created_by=user
        ),
        content={
            "annotations": [
                {
                    "text": "犬",
                    "reading": "inu",
                },
                {"text": "は", "reading": "wa"},
                {"text": "町", "reading": "machi"},
                {"text": "へ", "reading": "e"},
                {"text": "来ました", "reading": "kimashita"},
            ],
        },
        start_offset=0,
        end_offset=10,
        prompt=Prompt.objects.create(
            title="Add romaji",
            position=0,
            text="Add romaji",
            explanation_type=ExplanationType.ROMAJI_ANNOTATIONS,
        ),
        status=ExplanationStatus.COMPLETED,
    )

    query = """
    {
      documents{
        items{
          explanations{
            items{
              id
              content{
                __typename
                ... on InlineAnnotationsResult{
                  segments{
                    text
                    reading
                  }
                }
              }
            }
          }
        }
      }
    }
    """
    assert (res := execute_graphql(query, user=user)).data
    assert res.data["documents"]["items"] == [
        {
            "explanations": {
                "items": [
                    {
                        "id": str(explanation.uuid),
                        "content": {
                            "__typename": "InlineAnnotationsResult",
                            "segments": [
                                {
                                    "text": "犬",
                                    "reading": "inu",
                                },
                                {
                                    "text": "は",
                                    "reading": "wa",
                                },
                                {
                                    "text": "、",
                                    "reading": None,
                                },
                                {
                                    "text": "町",
                                    "reading": "machi",
                                },
                                {
                                    "text": "へ",
                                    "reading": "e",
                                },
                                {
                                    "text": "来ました",
                                    "reading": "kimashita",
                                },
                                {
                                    "text": "。",
                                    "reading": None,
                                },
                            ],
                        },
                    }
                ]
            }
        }
    ]


def test_documents_endpoint_returns_plain_explanations(db: None, user: LRUser) -> None:
    """When documents are queried, plain explanations should use their own content type."""
    explanation = Explanation.objects.create(
        document=Document.objects.create(title="Sample document", created_by=user),
        content={
            "translation": "How are you?",
            "note": None,
        },
        start_offset=0,
        end_offset=5,
        prompt=Prompt.objects.create(
            title="Translate",
            position=0,
            text="Translate into natural English. Set note to null unless nuance matters.",
            explanation_type=ExplanationType.PLAIN_EXPLANATION,
        ),
        status=ExplanationStatus.COMPLETED,
    )

    query = """
    {
      documents{
        items{
          explanations{
            items{
              id
              content{
                __typename
                ... on PlainExplanationResult{
                  translation
                  note
                }
              }
            }
          }
        }
      }
    }
    """
    assert (res := execute_graphql(query, user=user)).data
    assert res.data["documents"]["items"] == [
        {
            "explanations": {
                "items": [
                    {
                        "id": str(explanation.uuid),
                        "content": {
                            "__typename": "PlainExplanationResult",
                            "translation": "How are you?",
                            "note": None,
                        },
                    }
                ]
            }
        }
    ]


def test_documents_endpoint_excludes_documents_created_by_other_users(
    db: None, user: LRUser
) -> None:
    """When we call the documents endpoint then documents created by another user should not be returned."""
    doc = Document.objects.create(title="Sample document", created_by=user)
    Document.objects.create(
        title="Other user's document",
        created_by=LRUser.objects.create_user(
            username="other@example.com", email="other@example.com"
        ),
    )

    query = """
    {
      documents{
        items{
          id
        }
      }
    }
    """
    assert (res := execute_graphql(query, user=user)).data
    assert res.data["documents"]["items"] == [{"id": str(doc.uuid)}]


def test_documents_endpoint_orders_newest_first(db: None, user: LRUser) -> None:
    """When documents have different creation dates, the newest should come first."""
    older = Document.objects.create(title="Older", created_by=user)
    newer = Document.objects.create(title="Newer", created_by=user)
    Document.objects.filter(pk=older.pk).update(created_at=timezone.now() - timedelta(days=1))

    query = """
    {
      documents {
        items {
          id
        }
      }
    }
    """
    assert (res := execute_graphql(query, user=user)).data
    assert res.data["documents"]["items"] == [
        {"id": str(newer.uuid)},
        {"id": str(older.uuid)},
    ]


def test_document_endpoint_returns_requested_document_for_signed_in_user(
    db: None, user: LRUser
) -> None:
    """When we call the document endpoint then the requested signed-in user's document should be returned."""
    doc = Document.objects.create(
        title="Sample document",
        content="some content",
        created_by=user,
    )

    query = f"""
    {{
      document(id: "{doc.uuid}") {{
        id
        title
        content
      }}
    }}
    """

    assert (res := execute_graphql(query, user=user)).errors is None
    assert res.data == {
        "document": {
            "id": str(doc.uuid),
            "title": "Sample document",
            "content": "some content",
        }
    }


def test_document_endpoint_returns_generating_explanation_without_content(
    db: None, user: LRUser
) -> None:
    """When an explanation is still generating then the document query should return null content."""
    doc = Document.objects.create(
        title="Sample document",
        content="こんにちは",
        created_by=user,
    )
    prompt = Prompt.objects.create(
        title="Break down words",
        position=0,
        text="Explain this",
        explanation_type=ExplanationType.BREAKDOWN_EXPLANATION,
    )
    explanation = Explanation.objects.create(
        document=doc,
        content=None,
        start_offset=0,
        end_offset=5,
        prompt=prompt,
        status=ExplanationStatus.GENERATING,
    )

    query = f"""
    {{
      document(id: "{doc.uuid}") {{
        explanations {{
          items {{
            id
            content {{
              __typename
            }}
            status
          }}
        }}
      }}
    }}
    """

    assert (res := execute_graphql(query, user=user)).errors is None
    assert res.data == {
        "document": {
            "explanations": {
                "items": [
                    {
                        "id": str(explanation.uuid),
                        "content": None,
                        "status": "GENERATING",
                    }
                ]
            }
        }
    }


def test_document_endpoint_errors_for_document_created_by_other_user(
    db: None, user: LRUser
) -> None:
    """When we call the document endpoint for a document created by another user, we should receive an error."""
    other_user_document = Document.objects.create(
        title="Other user's document",
        content="some content",
        created_by=LRUser.objects.create_user(
            username="other@example.com", email="other@example.com"
        ),
    )

    query = f"""
    {{
      document(id: "{other_user_document.uuid}") {{
        id
      }}
    }}
    """

    assert (res := execute_graphql(query, user=user)).errors is not None
    assert res.data is None


def test_create_document(db: None, user: LRUser) -> None:
    """When we call the createDocument mutation then a document should be created."""
    mutation = """
    mutation {
      createDocument(title: "Sample document", content: "some content"){
        id
      }
    }
    """

    execute_graphql(mutation, user=user)

    assert Document.objects.get(title="Sample document", content="some content")


def test_delete_document(db: None, user: LRUser) -> None:
    """When we call the deleteDocument mutation, the document should be deleted."""
    document = Document.objects.create(
        title="Sample document",
        content="some content",
        created_by=user,
    )
    assert Document.objects.count() == 1

    mutation = f"""
    mutation {{
      deleteDocument(id: "{document.uuid}")
    }}
    """
    execute_graphql(mutation, user=user)

    assert Document.objects.count() == 0


def test_delete_document_does_not_delete_document_created_by_other_user(
    db: None, user: LRUser
) -> None:
    """When we call the deleteDocument mutation, a document created by another user should not be deleted."""
    document = Document.objects.create(
        title="Other user's document",
        content="some content",
        created_by=LRUser.objects.create_user(
            username="other@example.com", email="other@example.com"
        ),
    )

    mutation = f"""
    mutation {{
      deleteDocument(id: "{document.uuid}")
    }}
    """

    assert execute_graphql(mutation, user=user).errors is not None
    assert Document.objects.filter(pk=document.pk).exists()
