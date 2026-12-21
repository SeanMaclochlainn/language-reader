from typing import Any, Dict

import structlog
from django.conf import settings
from django.contrib.auth.models import AnonymousUser
from django.db import transaction
from django.db.models import Prefetch
from django.http import HttpResponse, HttpResponseNotAllowed, JsonResponse
from django.shortcuts import render
from drf_spectacular.utils import extend_schema
from graphql import (
    GraphQLArgument,
    GraphQLBoolean,
    GraphQLEnumType,
    GraphQLError,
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

from language_reader.core.explainer import answer_preview, sanitize_answer_html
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
    QuestionThread,
    QuestionTurn,
    QuestionTurnStatus,
)
from language_reader.core.tasks import populate_explanation, populate_question_turn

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
        "question_threads": doc.questionthread_set.all(),
        "explanations": {
            "items": [
                serialize_explanation(explanation) for explanation in doc.explanation_set.all()
            ]
        },
    }


GraphQLPrompt = GraphQLObjectType(
    "Prompt",
    fields={
        "id": GraphQLField(GraphQLNonNull(GraphQLID)),
        "title": GraphQLField(GraphQLNonNull(GraphQLString)),
        "text": GraphQLField(GraphQLNonNull(GraphQLString)),
        "explanationType": GraphQLField(
            GraphQLNonNull(
                GraphQLEnumType(
                    "ExplanationType",
                    {name: value for name, value in ExplanationType.__members__.items()},
                )
            )
        ),
    },
)

GraphQLBreakdownExplanationResult = GraphQLObjectType(
    "BreakdownExplanationResult",
    fields={
        "entries": GraphQLField(
            GraphQLNonNull(
                GraphQLList(
                    GraphQLNonNull(
                        GraphQLObjectType(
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
                    )
                )
            )
        ),
    },
)

GraphQLInlineAnnotationsResult = GraphQLObjectType(
    "InlineAnnotationsResult",
    fields={
        "segments": GraphQLField(
            GraphQLNonNull(
                GraphQLList(
                    GraphQLNonNull(
                        GraphQLObjectType(
                            "AnnotatedSegment",
                            fields={
                                "text": GraphQLField(GraphQLNonNull(GraphQLString)),
                                "reading": GraphQLField(GraphQLString),
                            },
                        )
                    )
                )
            )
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
        "status": GraphQLField(
            GraphQLNonNull(
                GraphQLEnumType(
                    "ExplanationStatus",
                    {name: value for name, value in ExplanationStatus.__members__.items()},
                )
            )
        ),
        "isVisible": GraphQLField(GraphQLNonNull(GraphQLBoolean)),
    },
)

GraphQLQuestionTurnStatus = GraphQLEnumType(
    "QuestionTurnStatus",
    {
        status.name: status
        for status in (
            QuestionTurnStatus.GENERATING,
            QuestionTurnStatus.COMPLETED,
            QuestionTurnStatus.FAILED,
        )
    },
)


def _normalize_question_turn_status(status: str) -> str:
    return QuestionTurnStatus.FAILED if status == QuestionTurnStatus.UNUSABLE_ANSWER else status


GraphQLDocument = GraphQLObjectType(
    "Document",
    fields={
        "id": GraphQLField(GraphQLNonNull(GraphQLID)),
        "title": GraphQLField(GraphQLNonNull(GraphQLString)),
        "content": GraphQLField(GraphQLNonNull(GraphQLString)),
        "questionThreads": GraphQLField(
            GraphQLNonNull(
                GraphQLList(
                    GraphQLNonNull(
                        GraphQLObjectType(
                            "QuestionThreadSummary",
                            fields={
                                "id": GraphQLField(
                                    GraphQLNonNull(GraphQLID),
                                    resolve=lambda thread, info: str(thread.uuid),
                                ),
                                "startOffset": GraphQLField(
                                    GraphQLNonNull(GraphQLInt),
                                    resolve=lambda thread, info: thread.start_offset,
                                ),
                                "endOffset": GraphQLField(
                                    GraphQLNonNull(GraphQLInt),
                                    resolve=lambda thread, info: thread.end_offset,
                                ),
                                "firstQuestion": GraphQLField(
                                    GraphQLNonNull(GraphQLString),
                                    resolve=lambda thread, info: thread.first_turns[0].question,
                                ),
                                "firstTurnStatus": GraphQLField(
                                    GraphQLNonNull(GraphQLQuestionTurnStatus),
                                    resolve=lambda thread, info: _normalize_question_turn_status(
                                        thread.first_turns[0].status
                                    ),
                                ),
                                "firstAnswerPreview": GraphQLField(
                                    GraphQLString,
                                    resolve=lambda thread, info: (
                                        answer_preview(answer)
                                        if (answer := thread.first_turns[0].answer) is not None
                                        else None
                                    ),
                                ),
                            },
                        )
                    )
                )
            ),
            resolve=lambda document, info: document["question_threads"].prefetch_related(
                Prefetch(
                    "questionturn_set",
                    queryset=QuestionTurn.objects.all()[:1],
                    to_attr="first_turns",
                )
            ),
        ),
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


def _clean_question_text(question: str) -> str:
    question = question.strip()
    if not 1 <= len(question) <= 1000:
        raise GraphQLError("Enter a question of 1 to 1000 characters.")
    return question


def _queue_turn(turn: QuestionTurn) -> None:
    transaction.on_commit(lambda: populate_question_turn.delay(turn.uuid))


@transaction.atomic
def _start_thread(
    root: Any,
    info: GraphQLResolveInfo,
    documentId: str,
    startOffset: int,
    endOffset: int,
    question: str,
) -> str:
    document = Document.objects.for_user(info.context["user"]).get(uuid=documentId)
    if not 0 <= startOffset < endOffset <= len(document.content):
        raise GraphQLError("Select a non-empty range inside the document.")
    question = _clean_question_text(question)
    thread = QuestionThread.objects.create(
        document=document, start_offset=startOffset, end_offset=endOffset
    )
    _queue_turn(thread.questionturn_set.create(question=question, position=1))
    return str(thread.uuid)


def _lock_idle_thread(info: GraphQLResolveInfo, id: str) -> QuestionThread:
    thread = QuestionThread.objects.select_for_update().get(
        uuid=id, document__created_by=info.context["user"]
    )
    if thread.questionturn_set.filter(status=QuestionTurnStatus.GENERATING).exists():
        raise GraphQLError("An answer is already generating in this thread.")
    return thread


@transaction.atomic
def _append_question_turn(root: Any, info: GraphQLResolveInfo, id: str, question: str) -> bool:
    thread = _lock_idle_thread(info, id)
    _queue_turn(
        thread.questionturn_set.create(
            question=_clean_question_text(question),
            position=(
                thread.questionturn_set.values_list("position", flat=True).latest("position") + 1
            ),
        )
    )
    return True


@transaction.atomic
def _retry_question_turn(root: Any, info: GraphQLResolveInfo, id: str, turnId: str) -> bool:
    thread = _lock_idle_thread(info, id)
    turn = thread.questionturn_set.get(
        uuid=turnId, status__in=[QuestionTurnStatus.FAILED, QuestionTurnStatus.UNUSABLE_ANSWER]
    )
    turn.status = QuestionTurnStatus.GENERATING
    turn.save()
    _queue_turn(turn)
    return True


def generate_schema() -> GraphQLSchema:
    query = GraphQLObjectType(
        "Query",
        fields={
            "questionThread": GraphQLField(
                GraphQLObjectType(
                    "QuestionThread",
                    fields={
                        "id": GraphQLField(
                            GraphQLNonNull(GraphQLID), resolve=lambda thread, info: str(thread.uuid)
                        ),
                        "selectedText": GraphQLField(
                            GraphQLNonNull(GraphQLString),
                            resolve=lambda thread, info: thread.document.content[
                                thread.start_offset : thread.end_offset
                            ],
                        ),
                        "turns": GraphQLField(
                            GraphQLNonNull(
                                GraphQLList(
                                    GraphQLNonNull(
                                        GraphQLObjectType(
                                            "QuestionTurn",
                                            fields={
                                                "id": GraphQLField(
                                                    GraphQLNonNull(GraphQLID),
                                                    resolve=lambda turn, info: str(turn.uuid),
                                                ),
                                                "question": GraphQLField(
                                                    GraphQLNonNull(GraphQLString)
                                                ),
                                                "answerHtml": GraphQLField(
                                                    GraphQLString,
                                                    resolve=lambda turn, info: (
                                                        sanitize_answer_html(turn.answer)
                                                        if turn.answer
                                                        else None
                                                    ),
                                                ),
                                                "status": GraphQLField(
                                                    GraphQLNonNull(GraphQLQuestionTurnStatus),
                                                    resolve=lambda turn, info: (
                                                        _normalize_question_turn_status(turn.status)
                                                    ),
                                                ),
                                            },
                                        )
                                    )
                                )
                            ),
                            resolve=lambda thread, info: thread.questionturn_set.all(),
                        ),
                    },
                ),
                args={"id": GraphQLArgument(GraphQLNonNull(GraphQLID))},
                resolve=lambda root, info, id: QuestionThread.objects.get(
                    uuid=id, document__created_by=info.context["user"]
                ),
            ),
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
            "startQuestionThread": GraphQLField(
                GraphQLNonNull(GraphQLID),
                args={
                    "documentId": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                    "startOffset": GraphQLArgument(GraphQLNonNull(GraphQLInt)),
                    "endOffset": GraphQLArgument(GraphQLNonNull(GraphQLInt)),
                    "question": GraphQLArgument(GraphQLNonNull(GraphQLString)),
                },
                resolve=_start_thread,
            ),
            "appendQuestionTurn": GraphQLField(
                GraphQLNonNull(GraphQLBoolean),
                args={
                    "id": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                    "question": GraphQLArgument(GraphQLNonNull(GraphQLString)),
                },
                resolve=_append_question_turn,
            ),
            "retryQuestionTurn": GraphQLField(
                GraphQLNonNull(GraphQLBoolean),
                args={
                    "id": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                    "turnId": GraphQLArgument(GraphQLNonNull(GraphQLID)),
                },
                resolve=_retry_question_turn,
            ),
            "deleteQuestionThread": GraphQLField(
                GraphQLNonNull(GraphQLBoolean),
                args={"id": GraphQLArgument(GraphQLNonNull(GraphQLID))},
                resolve=lambda root, info, id: bool(
                    QuestionThread.objects.filter(
                        uuid=id, document__created_by=info.context["user"]
                    ).delete()[0]
                ),
            ),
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
