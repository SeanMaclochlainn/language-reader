from graphql import graphql_sync

from language_reader.core.models import Document
from language_reader.core.views.graphql import generate_schema


def test_documents_endpoint(db: None) -> None:
    """When we call the documents endpoint a list of all documents should be returned"""
    doc = Document.objects.create(title="Sample document")

    query = """
    {
      documents{
        items{
          id
          title
          content
          createdAt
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
        }
    ]
