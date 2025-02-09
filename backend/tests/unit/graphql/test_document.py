from graphql import graphql_sync

from language_reader.core.models import Breakdown, Document
from language_reader.core.views.graphql import generate_schema


def test_documents_endpoint(db: None) -> None:
    """When we call the documents endpoint a list of all documents should be returned"""
    doc = Document.objects.create(title="Sample document")
    breakdown = Breakdown.objects.create(document=doc, content="Sample breakdown")

    query = """
    {
      documents{
        items{
          id
          title
          content
          createdAt
          breakdowns{
            items{
              id
              content
            }
          }
        }
      }
    }
    """
    res = graphql_sync(generate_schema(), query)
    assert res.data
    assert res.data["documents"]["items"] == [
        {
            "id": str(doc.uuid),
            "title": "Sample document",
            "content": "",
            "createdAt": doc.created_at.isoformat(),
            "breakdowns": {"items": [{"id": str(breakdown.uuid), "content": "Sample breakdown"}]},
        }
    ]


def test_create_document(db: None) -> None:
    """When we call the createDocument mutation a document should be created"""
    mutation = """
    mutation {
      createDocument(title: "Sample document", content: "some content"){
        id
      }
    }
    """

    graphql_sync(generate_schema(), mutation)

    assert Document.objects.get(title="Sample document", content="some content")
