from typing import Any

from django.conf import settings
from django.contrib.auth.models import AnonymousUser
from django.http import HttpResponse, HttpResponseNotAllowed, JsonResponse
from django.shortcuts import render
from graphql import (
    GraphQLField,
    GraphQLNonNull,
    GraphQLObjectType,
    GraphQLSchema,
    GraphQLString,
    graphql_sync,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.views import APIView


class GraphQLView(APIView):
    http_method_names = ["get", "post", "options"]
    template_name = "graphql_playground.html"
    permission_classes = [IsAuthenticated]

    def get_schema(self, request: Request, *args: Any, **kwargs: Any) -> GraphQLSchema:
        assert not isinstance(request.user, AnonymousUser)
        Document = GraphQLObjectType(
            "Document", fields={"name": GraphQLField(GraphQLNonNull(GraphQLString))}
        )
        query = GraphQLObjectType(
            "Query",
            fields={
                "documents": GraphQLField(Document, resolve=lambda doc, info: {"name": "test"})
            },
        )
        return GraphQLSchema(query=query)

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
        return JsonResponse(
            {
                "data": graphql_sync(
                    self.get_schema(request, *args, **kwargs),
                    query,
                    variable_values=variables,
                    operation_name=operation_name,
                ).data
            }
        )
