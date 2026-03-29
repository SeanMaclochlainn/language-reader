from graphql import ExecutionResult, graphql_sync

from language_reader.core.models import LRUser as User
from language_reader.core.views.graphql import generate_schema


def execute_graphql(operation: str, *, user: User) -> ExecutionResult:
    return graphql_sync(
        generate_schema(),
        operation,
        context_value={"user": user},
    )
