from typing import Any, Dict

import structlog
from django.conf import settings
from django.contrib.auth.models import AnonymousUser
from django.http import HttpResponse, HttpResponseNotAllowed, JsonResponse
from django.shortcuts import render
from drf_spectacular.utils import extend_schema
from graphql import (
    GraphQLArgument,
    GraphQLBoolean,
    GraphQLEnumType,
    GraphQLField,
    GraphQLID,
    GraphQLInt,
    GraphQLList,
    GraphQLNonNull,
    GraphQLObjectType,
    GraphQLResolveInfo,
    GraphQLSchema,
    GraphQLString,
    GraphQLUnionType,
    graphql_sync,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.views import APIView

from language_reader.core.explanation_schemas import (
    SCHEMA_BY_EXPLANATION_TYPE,
    BreakdownExplanation,
    FuriganaAnnotationExplanation,
    PlainExplanation,
    RomajiAnnotationExplanation,
)
from language_reader.core.models import (
    Document,
    Explanation,
    ExplanationStatus,
    ExplanationType,
    Prompt,
)
from language_reader.core.tasks import populate_explanation

logger = structlog.get_logger(__name__)
variables_logger = structlog.get_logger(__name__ + ".variables")


def serialize_prompt(prompt: Prompt) -> Dict[str, Any]:
    return {
        "id": str(prompt.uuid),
        "title": prompt.title,
        "text": prompt.text,
        "explanationType": prompt.explanation_type,
    }


def serialize_explanation(explanation: Explanation) -> Dict[str, Any]:
    content: Any = None
    if explanation.content is not None:
        parsed_content = SCHEMA_BY_EXPLANATION_TYPE[
            ExplanationType(explanation.prompt.explanation_type)
        ].model_validate(explanation.content)
        if isinstance(parsed_content, FuriganaAnnotationExplanation | RomajiAnnotationExplanation):
            source_text = explanation.document.content[
                explanation.start_offset : explanation.end_offset
            ]
            segments: list[dict[str, str | None]] = []
            cursor = 0

            for annotation in parsed_content.annotations:
                if (start := source_text.find(annotation.text, cursor)) == -1:
                    raise ValueError("Annotation text not found in source text")

                if cursor < start:
                    segments.append({"text": source_text[cursor:start], "reading": None})

                segments.append({"text": annotation.text, "reading": annotation.reading})
                cursor = start + len(annotation.text)

            if cursor < len(source_text):
                segments.append({"text": source_text[cursor:], "reading": None})

            content = {"segments": segments}
        else:
            content = parsed_content

    return {
        "id": str(explanation.uuid),
        "content": content,
        "startOffset": explanation.start_offset,
        "endOffset": explanation.end_offset,
        "prompt": serialize_prompt(explanation.prompt),
        "status": explanation.status,
        "isVisible": explanation.is_visible,
    }


def serialize_document(doc: Document) -> Dict[str, Any]:
    return {
        "id": str(doc.uuid),
        "title": doc.title,
        "content": doc.content,
        "explanations": {
            "items": [
                serialize_explanation(explanation) for explanation in doc.explanation_set.all()
            ]
        },
    }


GraphQLExplanationStatus = GraphQLEnumType(
    "ExplanationStatus",
    {name: value for name, value in ExplanationStatus.__members__.items()},
)

GraphQLExplanationType = GraphQLEnumType(
    "ExplanationType",
    {name: value for name, value in ExplanationType.__members__.items()},
)

GraphQLPrompt = GraphQLObjectType(
    "Prompt",
    fields={
        "id": GraphQLField(GraphQLNonNull(GraphQLID)),
        "title": GraphQLField(GraphQLNonNull(GraphQLString)),
        "text": GraphQLField(GraphQLNonNull(GraphQLString)),
        "explanationType": GraphQLField(GraphQLNonNull(GraphQLExplanationType)),
    },
)

GraphQLAnnotatedSegment = GraphQLObjectType(
    "AnnotatedSegment",
    fields={
        "text": GraphQLField(GraphQLNonNull(GraphQLString)),
        "reading": GraphQLField(GraphQLString),
    },
)

GraphQLBreakdownExplanationEntry = GraphQLObjectType(
    "BreakdownExplanationEntry",
    fields={
        "sourceText": GraphQLField(
            GraphQLNonNull(GraphQLString),
            resolve=lambda entry, info: entry.source_text,
        ),
        "reading": GraphQLField(GraphQLString),
        "explanation": GraphQLField(GraphQLNonNull(GraphQLString)),
    },
)
GraphQLBreakdownExplanationResult = GraphQLObjectType(
    "BreakdownExplanationResult",
    fields={
        "entries": GraphQLField(
            GraphQLNonNull(GraphQLList(GraphQLNonNull(GraphQLBreakdownExplanationEntry)))
        ),
    },
)

GraphQLInlineAnnotationsResult = GraphQLObjectType(
    "InlineAnnotationsResult",
    fields={
        "segments": GraphQLField(
            GraphQLNonNull(GraphQLList(GraphQLNonNull(GraphQLAnnotatedSegment)))
        ),
    },
)


GraphQLPlainExplanationResult = GraphQLObjectType(
    "PlainExplanationResult",
    fields={
        "translation": GraphQLField(GraphQLNonNull(GraphQLString)),
        "note": GraphQLField(GraphQLString),
    },
)

GraphQLExplanationContent = GraphQLUnionType(
    "ExplanationContent",
    types=[
        GraphQLBreakdownExplanationResult,
        GraphQLInlineAnnotationsResult,
        GraphQLPlainExplanationResult,
    ],
    resolve_type=lambda content, info, _abstract_type: (
        "BreakdownExplanationResult"
        if isinstance(content, BreakdownExplanation)
        else (
            "PlainExplanationResult"
            if isinstance(content, PlainExplanation)
            else "InlineAnnotationsResult"
        )
    ),
)

GraphQLExplanation = GraphQLObjectType(
    "Explanation",
    fields={
        "id": GraphQLField(GraphQLNonNull(GraphQLID)),
        "content": GraphQLField(GraphQLExplanationContent),
        "startOffset": GraphQLField(GraphQLNonNull(GraphQLInt)),
        "endOffset": GraphQLField(GraphQLNonNull(GraphQLInt)),
        "prompt": GraphQLField(GraphQLNonNull(GraphQLPrompt)),
        "status": GraphQLField(GraphQLNonNull(GraphQLExplanationStatus)),
        "isVisible": GraphQLField(GraphQLNonNull(GraphQLBoolean)),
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
                            GraphQLNonNull(GraphQLList(GraphQLNonNull(GraphQLExplanation)))
                        ),
                    },
                )
            ),
        ),
    },
)


def resolve_explain_selection(
    root: Any,
    info: GraphQLResolveInfo,
    documentId: str,
    startOffset: int,
    endOffset: int,
    promptId: str,
) -> bool:
    explanation = Explanation.objects.create(
        document=Document.objects.get(uuid=documentId),
        content=None,
        start_offset=startOffset,
        end_offset=endOffset,
        prompt=Prompt.objects.get(uuid=promptId),
        status=ExplanationStatus.GENERATING,
    )

    populate_explanation.delay(explanation_uuid=explanation.uuid)

    return True


def resolve_retry_explanation(root: Any, info: GraphQLResolveInfo, id: str) -> bool:
    explanation = Explanation.objects.get(uuid=id)
    explanation.status = ExplanationStatus.GENERATING
    explanation.save()
    populate_explanation.delay(explanation_uuid=explanation.uuid)
    return True


def resolve_set_explanation_visibility(
    root: Any, info: GraphQLResolveInfo, id: str, isVisible: bool
) -> Dict[str, Any]:
    explanation = Explanation.objects.get(uuid=id)
    explanation.is_visible = isVisible
    explanation.save()
    return serialize_explanation(explanation)


def generate_schema() -> GraphQLSchema:
    query = GraphQLObjectType(
        "Query",
        fields={
            "document": GraphQLField(
                GraphQLNonNull(GraphQLDocument),
                args={
                    "id": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                },
                resolve=lambda root, info, id: serialize_document(
                    Document.objects.for_user(info.context["user"]).get(uuid=id)
                ),
            ),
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
                    "items": [
                        serialize_document(doc)
                        for doc in Document.objects.for_user(info.context["user"]).order_by(
                            "-created_at"
                        )
                    ]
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
                    Document.objects.create(
                        title=title,
                        content=content,
                        created_by=info.context["user"],
                    )
                ),
            ),
            "deleteDocument": GraphQLField(
                GraphQLNonNull(GraphQLBoolean),
                args={
                    "id": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                },
                resolve=lambda root, info, id: Document.objects.for_user(info.context["user"])
                .get(uuid=id)
                .delete()[0]
                > 0,
            ),
            "explainSelection": GraphQLField(
                GraphQLNonNull(GraphQLBoolean),
                args={
                    "documentId": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                    "startOffset": GraphQLArgument(GraphQLNonNull(GraphQLInt)),
                    "endOffset": GraphQLArgument(GraphQLNonNull(GraphQLInt)),
                    "promptId": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                },
                resolve=resolve_explain_selection,
            ),
            "deleteExplanation": GraphQLField(
                GraphQLNonNull(GraphQLBoolean),
                args={
                    "id": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                },
                resolve=lambda root, info, id: Explanation.objects.get(uuid=id).delete()[0] > 0,
            ),
            "retryExplanation": GraphQLField(
                GraphQLNonNull(GraphQLBoolean),
                args={
                    "id": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                },
                resolve=resolve_retry_explanation,
            ),
            "setExplanationVisibility": GraphQLField(
                GraphQLNonNull(GraphQLExplanation),
                args={
                    "id": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                    "isVisible": GraphQLArgument(GraphQLNonNull(GraphQLBoolean)),
                },
                resolve=resolve_set_explanation_visibility,
            ),
        },
    )
    return GraphQLSchema(query=query, mutation=mutation)


@extend_schema(exclude=True)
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
        if not isinstance(data := request.data, dict):
            return JsonResponse(
                {"errors": [{"message": "GraphQL request body must be an object"}]},
                status=400,
            )

        query, variables, operation_name = (
            data["query"],
            data.get("variables"),
            data.get("operationName"),
        )
        assert not isinstance(request.user, AnonymousUser)
        variables_logger.debug(
            "GraphQL operation",
            operation_name=operation_name,
            variables=variables,
        )
        result = graphql_sync(
            generate_schema(),
            query,
            variable_values=variables,
            operation_name=operation_name,
            context_value={"user": request.user},
        )
        payload: Dict[str, Any] = {"data": result.data}
        if result.errors:
            for error in result.errors:
                logger.error(
                    "GraphQL operation failed",
                    operation_name=operation_name,
                    path=error.path,
                    exc_info=error.original_error or error,
                )
            if settings.DEBUG:
                payload["errors"] = [error.formatted for error in result.errors]
            else:
                payload["errors"] = [
                    {
                        "message": "Internal error",
                        "locations": [
                            {"line": location.line, "column": location.column}
                            for location in error.locations or []
                        ],
                        "path": error.path,
                    }
                    for error in result.errors
                ]
        return JsonResponse(payload)
