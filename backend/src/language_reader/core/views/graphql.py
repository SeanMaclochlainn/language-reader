from typing import Any, Dict

from django.conf import settings
from django.contrib.auth.models import AnonymousUser
from django.http import HttpResponse, HttpResponseNotAllowed, JsonResponse
from django.shortcuts import render
from graphql import (
    GraphQLArgument,
    GraphQLBoolean,
    GraphQLField,
    GraphQLID,
    GraphQLInt,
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

from language_reader.core.explainer import OpenAIExplainer
from language_reader.core.models import Document, Explanation, Prompt


def serialize_prompt(prompt: Prompt) -> Dict[str, Any]:
    return {
        "id": str(prompt.uuid),
        "title": prompt.title,
        "text": prompt.text,
    }


def serialize_document(doc: Document) -> Dict[str, Any]:
    return {
        "id": str(doc.uuid),
        "title": doc.title,
        "content": doc.content,
        "explanations": {
            "items": [
                {
                    "id": explanation.uuid,
                    "content": explanation.content,
                    "startPosition": explanation.start_position,
                    "endPosition": explanation.end_position,
                    "prompt": serialize_prompt(explanation.prompt),
                }
                for explanation in doc.explanation_set.all()
            ]
        },
    }


GraphQLPrompt = GraphQLObjectType(
    "Prompt",
    fields={
        "id": GraphQLField(GraphQLNonNull(GraphQLID)),
        "title": GraphQLField(GraphQLNonNull(GraphQLString)),
        "text": GraphQLField(GraphQLNonNull(GraphQLString)),
    },
)

GraphQLDocument = GraphQLObjectType(
    "Document",
    fields={
        "id": GraphQLField(GraphQLNonNull(GraphQLID)),
        "title": GraphQLField(GraphQLNonNull(GraphQLString)),
        "content": GraphQLField(GraphQLNonNull(GraphQLString)),
        "explanations": GraphQLField(
            GraphQLNonNull(
                GraphQLObjectType(
                    "ExplanationList",
                    fields={
                        "items": GraphQLField(
                            GraphQLNonNull(
                                GraphQLList(
                                    GraphQLNonNull(
                                        GraphQLObjectType(
                                            "Explanation",
                                            fields={
                                                "id": GraphQLField(GraphQLNonNull(GraphQLID)),
                                                "content": GraphQLField(
                                                    GraphQLNonNull(GraphQLString)
                                                ),
                                                "startPosition": GraphQLField(
                                                    GraphQLNonNull(GraphQLInt)
                                                ),
                                                "endPosition": GraphQLField(
                                                    GraphQLNonNull(GraphQLInt)
                                                ),
                                                "prompt": GraphQLField(
                                                    GraphQLNonNull(GraphQLPrompt)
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


def resolve_explain_document(
    root: Any,
    info: GraphQLResolveInfo,
    documentId: str,
    startPosition: int,
    endPosition: int,
    promptId: str,
) -> bool:
    document = Document.objects.get(uuid=documentId)
    prompt = Prompt.objects.get(uuid=promptId)
    Explanation.objects.create(
        document=document,
        content=OpenAIExplainer().explain(
            document.content[startPosition - 1 : endPosition], prompt.text
        ),
        start_position=startPosition,
        end_position=endPosition,
        prompt=prompt,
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
            ),
            "prompts": GraphQLField(
                GraphQLNonNull(
                    GraphQLObjectType(
                        "PromptList",
                        fields={
                            "items": GraphQLField(
                                GraphQLNonNull(GraphQLList(GraphQLNonNull(GraphQLPrompt))),
                            )
                        },
                    )
                ),
                resolve=lambda root, info: {
                    "items": [serialize_prompt(prompt) for prompt in Prompt.objects.all()]
                },
            ),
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
            "deleteDocument": GraphQLField(
                GraphQLNonNull(GraphQLBoolean),
                args={
                    "id": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                },
                resolve=lambda root, info, id: Document.objects.get(uuid=id).delete()[0] > 0,
            ),
            "explainSelection": GraphQLField(
                GraphQLNonNull(GraphQLBoolean),
                args={
                    "documentId": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                    "startPosition": GraphQLArgument(GraphQLNonNull(GraphQLInt)),
                    "endPosition": GraphQLArgument(GraphQLNonNull(GraphQLInt)),
                    "promptId": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                },
                resolve=resolve_explain_document,
            ),
            "deleteExplanation": GraphQLField(
                GraphQLNonNull(GraphQLBoolean),
                args={
                    "id": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                },
                resolve=lambda root, info, id: Explanation.objects.get(uuid=id).delete()[0] > 0,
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
