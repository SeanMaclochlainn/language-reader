import { gql } from "@apollo/client";
import * as ApolloReactCommon from "@apollo/client/react";
import * as ApolloReactHooks from "@apollo/client/react";
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = {
  [K in keyof T]: T[K];
};
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & {
  [SubKey in K]?: Maybe<T[SubKey]>;
};
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & {
  [SubKey in K]: Maybe<T[SubKey]>;
};
export type MakeEmpty<
  T extends { [key: string]: unknown },
  K extends keyof T,
> = { [_ in K]?: never };
export type Incremental<T> =
  | T
  | {
      [P in keyof T]?: P extends " $fragmentName" | "__typename" ? T[P] : never;
    };
const defaultOptions = {} as const;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
};

export type Document = {
  __typename?: "Document";
  content: Scalars["String"]["output"];
  explanations: ExplanationList;
  id: Scalars["ID"]["output"];
  title: Scalars["String"]["output"];
};

export type DocumentList = {
  __typename?: "DocumentList";
  items: Array<Document>;
};

export type Explanation = {
  __typename?: "Explanation";
  content?: Maybe<Scalars["String"]["output"]>;
  endPosition: Scalars["Int"]["output"];
  id: Scalars["ID"]["output"];
  prompt: Prompt;
  startPosition: Scalars["Int"]["output"];
  status: ExplanationStatus;
};

export type ExplanationList = {
  __typename?: "ExplanationList";
  items: Array<Explanation>;
};

export enum ExplanationStatus {
  Completed = "COMPLETED",
  Generating = "GENERATING",
}

export type Mutation = {
  __typename?: "Mutation";
  createDocument: Document;
  deleteDocument: Scalars["Boolean"]["output"];
  deleteExplanation: Scalars["Boolean"]["output"];
  explainSelection: Scalars["Boolean"]["output"];
};

export type MutationCreateDocumentArgs = {
  content: Scalars["String"]["input"];
  title: Scalars["String"]["input"];
};

export type MutationDeleteDocumentArgs = {
  id: Scalars["ID"]["input"];
};

export type MutationDeleteExplanationArgs = {
  id: Scalars["ID"]["input"];
};

export type MutationExplainSelectionArgs = {
  documentId: Scalars["ID"]["input"];
  endPosition: Scalars["Int"]["input"];
  promptId: Scalars["ID"]["input"];
  startPosition: Scalars["Int"]["input"];
};

export type Prompt = {
  __typename?: "Prompt";
  id: Scalars["ID"]["output"];
  text: Scalars["String"]["output"];
  title: Scalars["String"]["output"];
};

export type PromptList = {
  __typename?: "PromptList";
  items: Array<Prompt>;
};

export type Query = {
  __typename?: "Query";
  documents: DocumentList;
  prompts: PromptList;
};

export type CreateDocumentMutationVariables = Exact<{
  title: Scalars["String"]["input"];
  content: Scalars["String"]["input"];
}>;

export type CreateDocumentMutation = {
  __typename?: "Mutation";
  createDocument: {
    __typename?: "Document";
    id: string;
    title: string;
    content: string;
  };
};

export type ExplainSelectionMutationVariables = Exact<{
  documentId: Scalars["ID"]["input"];
  startPosition: Scalars["Int"]["input"];
  endPosition: Scalars["Int"]["input"];
  promptId: Scalars["ID"]["input"];
}>;

export type ExplainSelectionMutation = {
  __typename?: "Mutation";
  explainSelection: boolean;
};

export type DeleteDocumentMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
}>;

export type DeleteDocumentMutation = {
  __typename?: "Mutation";
  deleteDocument: boolean;
};

export type DeleteExplanationMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
}>;

export type DeleteExplanationMutation = {
  __typename?: "Mutation";
  deleteExplanation: boolean;
};

export type GetDocumentsQueryVariables = Exact<{ [key: string]: never }>;

export type GetDocumentsQuery = {
  __typename?: "Query";
  documents: {
    __typename?: "DocumentList";
    items: Array<{
      __typename?: "Document";
      id: string;
      title: string;
      content: string;
      explanations: {
        __typename?: "ExplanationList";
        items: Array<{
          __typename?: "Explanation";
          id: string;
          content?: string | null;
          startPosition: number;
          endPosition: number;
          status: ExplanationStatus;
        }>;
      };
    }>;
  };
};

export type GetPromptsQueryVariables = Exact<{ [key: string]: never }>;

export type GetPromptsQuery = {
  __typename?: "Query";
  prompts: {
    __typename?: "PromptList";
    items: Array<{
      __typename?: "Prompt";
      id: string;
      title: string;
      text: string;
    }>;
  };
};

export const CreateDocumentDocument = gql`
  mutation CreateDocument($title: String!, $content: String!) {
    createDocument(title: $title, content: $content) {
      id
      title
      content
    }
  }
`;

/**
 * __useCreateDocumentMutation__
 *
 * To run a mutation, you first call `useCreateDocumentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateDocumentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createDocumentMutation, { data, loading, error }] = useCreateDocumentMutation({
 *   variables: {
 *      title: // value for 'title'
 *      content: // value for 'content'
 *   },
 * });
 */
export function useCreateDocumentMutation(
  baseOptions?: ApolloReactHooks.MutationHookOptions<
    CreateDocumentMutation,
    CreateDocumentMutationVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return ApolloReactHooks.useMutation<
    CreateDocumentMutation,
    CreateDocumentMutationVariables
  >(CreateDocumentDocument, options);
}
export type CreateDocumentMutationHookResult = ReturnType<
  typeof useCreateDocumentMutation
>;
export type CreateDocumentMutationResult =
  ApolloReactCommon.MutationResult<CreateDocumentMutation>;
export const ExplainSelectionDocument = gql`
  mutation ExplainSelection(
    $documentId: ID!
    $startPosition: Int!
    $endPosition: Int!
    $promptId: ID!
  ) {
    explainSelection(
      documentId: $documentId
      startPosition: $startPosition
      endPosition: $endPosition
      promptId: $promptId
    )
  }
`;

/**
 * __useExplainSelectionMutation__
 *
 * To run a mutation, you first call `useExplainSelectionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useExplainSelectionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [explainSelectionMutation, { data, loading, error }] = useExplainSelectionMutation({
 *   variables: {
 *      documentId: // value for 'documentId'
 *      startPosition: // value for 'startPosition'
 *      endPosition: // value for 'endPosition'
 *      promptId: // value for 'promptId'
 *   },
 * });
 */
export function useExplainSelectionMutation(
  baseOptions?: ApolloReactHooks.MutationHookOptions<
    ExplainSelectionMutation,
    ExplainSelectionMutationVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return ApolloReactHooks.useMutation<
    ExplainSelectionMutation,
    ExplainSelectionMutationVariables
  >(ExplainSelectionDocument, options);
}
export type ExplainSelectionMutationHookResult = ReturnType<
  typeof useExplainSelectionMutation
>;
export type ExplainSelectionMutationResult =
  ApolloReactCommon.MutationResult<ExplainSelectionMutation>;
export const DeleteDocumentDocument = gql`
  mutation DeleteDocument($id: ID!) {
    deleteDocument(id: $id)
  }
`;

/**
 * __useDeleteDocumentMutation__
 *
 * To run a mutation, you first call `useDeleteDocumentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteDocumentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteDocumentMutation, { data, loading, error }] = useDeleteDocumentMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDeleteDocumentMutation(
  baseOptions?: ApolloReactHooks.MutationHookOptions<
    DeleteDocumentMutation,
    DeleteDocumentMutationVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return ApolloReactHooks.useMutation<
    DeleteDocumentMutation,
    DeleteDocumentMutationVariables
  >(DeleteDocumentDocument, options);
}
export type DeleteDocumentMutationHookResult = ReturnType<
  typeof useDeleteDocumentMutation
>;
export type DeleteDocumentMutationResult =
  ApolloReactCommon.MutationResult<DeleteDocumentMutation>;
export const DeleteExplanationDocument = gql`
  mutation DeleteExplanation($id: ID!) {
    deleteExplanation(id: $id)
  }
`;

/**
 * __useDeleteExplanationMutation__
 *
 * To run a mutation, you first call `useDeleteExplanationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteExplanationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteExplanationMutation, { data, loading, error }] = useDeleteExplanationMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDeleteExplanationMutation(
  baseOptions?: ApolloReactHooks.MutationHookOptions<
    DeleteExplanationMutation,
    DeleteExplanationMutationVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return ApolloReactHooks.useMutation<
    DeleteExplanationMutation,
    DeleteExplanationMutationVariables
  >(DeleteExplanationDocument, options);
}
export type DeleteExplanationMutationHookResult = ReturnType<
  typeof useDeleteExplanationMutation
>;
export type DeleteExplanationMutationResult =
  ApolloReactCommon.MutationResult<DeleteExplanationMutation>;
export const GetDocumentsDocument = gql`
  query GetDocuments {
    documents {
      items {
        id
        title
        content
        explanations {
          items {
            id
            content
            startPosition
            endPosition
            status
          }
        }
      }
    }
  }
`;

/**
 * __useGetDocumentsQuery__
 *
 * To run a query within a React component, call `useGetDocumentsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetDocumentsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetDocumentsQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetDocumentsQuery(
  baseOptions?: ApolloReactHooks.QueryHookOptions<
    GetDocumentsQuery,
    GetDocumentsQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return ApolloReactHooks.useQuery<
    GetDocumentsQuery,
    GetDocumentsQueryVariables
  >(GetDocumentsDocument, options);
}
export function useGetDocumentsLazyQuery(
  baseOptions?: ApolloReactHooks.LazyQueryHookOptions<
    GetDocumentsQuery,
    GetDocumentsQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return ApolloReactHooks.useLazyQuery<
    GetDocumentsQuery,
    GetDocumentsQueryVariables
  >(GetDocumentsDocument, options);
}
export function useGetDocumentsSuspenseQuery(
  baseOptions?:
    | ApolloReactHooks.SkipToken
    | ApolloReactHooks.SuspenseQueryHookOptions<
        GetDocumentsQuery,
        GetDocumentsQueryVariables
      >,
) {
  const options =
    baseOptions === ApolloReactHooks.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return ApolloReactHooks.useSuspenseQuery<
    GetDocumentsQuery,
    GetDocumentsQueryVariables
  >(GetDocumentsDocument, options);
}
export type GetDocumentsQueryHookResult = ReturnType<
  typeof useGetDocumentsQuery
>;
export type GetDocumentsLazyQueryHookResult = ReturnType<
  typeof useGetDocumentsLazyQuery
>;
export type GetDocumentsSuspenseQueryHookResult = ReturnType<
  typeof useGetDocumentsSuspenseQuery
>;
export type GetDocumentsQueryResult = ApolloReactCommon.QueryResult<
  GetDocumentsQuery,
  GetDocumentsQueryVariables
>;
export const GetPromptsDocument = gql`
  query GetPrompts {
    prompts {
      items {
        id
        title
        text
      }
    }
  }
`;

/**
 * __useGetPromptsQuery__
 *
 * To run a query within a React component, call `useGetPromptsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetPromptsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetPromptsQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetPromptsQuery(
  baseOptions?: ApolloReactHooks.QueryHookOptions<
    GetPromptsQuery,
    GetPromptsQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return ApolloReactHooks.useQuery<GetPromptsQuery, GetPromptsQueryVariables>(
    GetPromptsDocument,
    options,
  );
}
export function useGetPromptsLazyQuery(
  baseOptions?: ApolloReactHooks.LazyQueryHookOptions<
    GetPromptsQuery,
    GetPromptsQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return ApolloReactHooks.useLazyQuery<
    GetPromptsQuery,
    GetPromptsQueryVariables
  >(GetPromptsDocument, options);
}
export function useGetPromptsSuspenseQuery(
  baseOptions?:
    | ApolloReactHooks.SkipToken
    | ApolloReactHooks.SuspenseQueryHookOptions<
        GetPromptsQuery,
        GetPromptsQueryVariables
      >,
) {
  const options =
    baseOptions === ApolloReactHooks.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return ApolloReactHooks.useSuspenseQuery<
    GetPromptsQuery,
    GetPromptsQueryVariables
  >(GetPromptsDocument, options);
}
export type GetPromptsQueryHookResult = ReturnType<typeof useGetPromptsQuery>;
export type GetPromptsLazyQueryHookResult = ReturnType<
  typeof useGetPromptsLazyQuery
>;
export type GetPromptsSuspenseQueryHookResult = ReturnType<
  typeof useGetPromptsSuspenseQuery
>;
export type GetPromptsQueryResult = ApolloReactCommon.QueryResult<
  GetPromptsQuery,
  GetPromptsQueryVariables
>;
