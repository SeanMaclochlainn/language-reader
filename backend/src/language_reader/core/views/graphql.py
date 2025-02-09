from typing import Any, Dict

from django.conf import settings
from django.contrib.auth.models import AnonymousUser
from django.http import HttpResponse, HttpResponseNotAllowed, JsonResponse
from django.shortcuts import render
from django.utils.formats import date_format
from graphql import (
    GraphQLArgument,
    GraphQLBoolean,
    GraphQLField,
    GraphQLID,
    GraphQLList,
    GraphQLNonNull,
    GraphQLObjectType,
    GraphQLResolveInfo,
    GraphQLSchema,
    GraphQLString,
    graphql_sync,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.views import APIView

from language_reader.core.models import Breakdown, Document
from language_reader.core.translator import OpenAITranslator


def serialize_document(doc: Document) -> Dict[str, Any]:
    return {
        "id": str(doc.uuid),
        "title": doc.title,
        "content": doc.content,
        "createdAt": date_format(doc.created_at, settings.DATETIME_FORMAT),
        "breakdowns": {
            "items": [
                {"id": breakdown.uuid, "content": breakdown.content}
                for breakdown in doc.breakdown_set.all()
            ]
        },
    }


GraphQLDocument = GraphQLObjectType(
    "Document",
    fields={
        "id": GraphQLField(GraphQLNonNull(GraphQLID)),
        "title": GraphQLField(GraphQLNonNull(GraphQLString)),
        "content": GraphQLField(GraphQLNonNull(GraphQLString)),
        "createdAt": GraphQLField(GraphQLNonNull(GraphQLString)),
        "breakdowns": GraphQLField(
            GraphQLNonNull(
                GraphQLObjectType(
                    "BreakdownList",
                    fields={
                        "items": GraphQLField(
                            GraphQLNonNull(
                                GraphQLList(
                                    GraphQLNonNull(
                                        GraphQLObjectType(
                                            "Breakdown",
                                            fields={
                                                "id": GraphQLField(GraphQLNonNull(GraphQLID)),
                                                "content": GraphQLField(
                                                    GraphQLNonNull(GraphQLString)
                                                ),
                                            },
                                        )
                                    )
                                )
                            )
                        ),
                    },
                )
            )
        ),
    },
)


def resolve_translate_document(root: Any, info: GraphQLResolveInfo, documentId: str) -> bool:
    document = Document.objects.get(uuid=documentId)
    Breakdown.objects.create(
        document=document, content=OpenAITranslator().translate(document.content)
    )
    return True


def generate_schema() -> GraphQLSchema:
    query = GraphQLObjectType(
        "Query",
        fields={
            "documents": GraphQLField(
                GraphQLNonNull(
                    GraphQLObjectType(
                        "DocumentList",
                        fields={
                            "items": GraphQLField(
                                GraphQLNonNull(GraphQLList(GraphQLNonNull(GraphQLDocument)))
                            )
                        },
                    )
                ),
                resolve=lambda root, info: {
                    "items": [serialize_document(doc) for doc in Document.objects.all()]
                },
            )
        },
    )
    mutation = GraphQLObjectType(
        "Mutation",
        fields={
            "createDocument": GraphQLField(
                GraphQLNonNull(GraphQLDocument),
                args={
                    "title": GraphQLArgument(GraphQLNonNull(GraphQLString)),
                    "content": GraphQLArgument(GraphQLNonNull(GraphQLString)),
                },
                resolve=lambda root, info, title, content: serialize_document(
                    Document.objects.create(title=title, content=content)
                ),
            ),
            "translateDocument": GraphQLField(
                GraphQLNonNull(GraphQLBoolean),
                args={"documentId": GraphQLArgument(GraphQLNonNull(GraphQLID))},
                resolve=resolve_translate_document,
            ),
        },
    )
    return GraphQLSchema(query=query, mutation=mutation)


class GraphQLView(APIView):
    http_method_names = ["get", "post", "options"]
    template_name = "graphql_playground.html"
    permission_classes = [IsAuthenticated]

    def get_schema(self, request: Request, *args: Any, **kwargs: Any) -> GraphQLSchema:
        assert not isinstance(request.user, AnonymousUser)
        return generate_schema()

    def get(self, request: Request, *args: Any, **kwargs: Any) -> HttpResponse:
        if not settings.DEBUG:  # TODO needs test
            return HttpResponseNotAllowed(["GET"])
        return render(request, self.template_name)

    def post(self, request: Request, *args: Any, **kwargs: Any) -> HttpResponse:
        query, variables, operation_name = (
            request.data["query"],
            request.data.get("variables"),
            request.data.get("operationName"),
        )
        assert not isinstance(request.user, AnonymousUser)
        return JsonResponse(
            {
                "data": (
                    graphql_sync(
                        generate_schema(),
                        query,
                        variable_values=variables,
                        operation_name=operation_name,
                    ).data
                )
            }
        )
