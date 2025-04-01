import { gql } from "@apollo/client";
import * as Apollo from "@apollo/client";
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
  content: Scalars["String"]["output"];
  endPosition: Scalars["Int"]["output"];
  id: Scalars["ID"]["output"];
  startPosition: Scalars["Int"]["output"];
};

export type ExplanationList = {
  __typename?: "ExplanationList";
  items: Array<Explanation>;
};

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
  prompt: Scalars["String"]["input"];
  startPosition: Scalars["Int"]["input"];
};

export type Query = {
  __typename?: "Query";
  documents: DocumentList;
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
  prompt: Scalars["String"]["input"];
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
          content: string;
          startPosition: number;
          endPosition: number;
        }>;
      };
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
export type CreateDocumentMutationFn = Apollo.MutationFunction<
  CreateDocumentMutation,
  CreateDocumentMutationVariables
>;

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
  baseOptions?: Apollo.MutationHookOptions<
    CreateDocumentMutation,
    CreateDocumentMutationVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    CreateDocumentMutation,
    CreateDocumentMutationVariables
  >(CreateDocumentDocument, options);
}
export type CreateDocumentMutationHookResult = ReturnType<
  typeof useCreateDocumentMutation
>;
export type CreateDocumentMutationResult =
  Apollo.MutationResult<CreateDocumentMutation>;
export type CreateDocumentMutationOptions = Apollo.BaseMutationOptions<
  CreateDocumentMutation,
  CreateDocumentMutationVariables
>;
export const ExplainSelectionDocument = gql`
  mutation ExplainSelection(
    $documentId: ID!
    $startPosition: Int!
    $endPosition: Int!
    $prompt: String!
  ) {
    explainSelection(
      documentId: $documentId
      startPosition: $startPosition
      endPosition: $endPosition
      prompt: $prompt
    )
  }
`;
export type ExplainSelectionMutationFn = Apollo.MutationFunction<
  ExplainSelectionMutation,
  ExplainSelectionMutationVariables
>;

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
 *      prompt: // value for 'prompt'
 *   },
 * });
 */
export function useExplainSelectionMutation(
  baseOptions?: Apollo.MutationHookOptions<
    ExplainSelectionMutation,
    ExplainSelectionMutationVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    ExplainSelectionMutation,
    ExplainSelectionMutationVariables
  >(ExplainSelectionDocument, options);
}
export type ExplainSelectionMutationHookResult = ReturnType<
  typeof useExplainSelectionMutation
>;
export type ExplainSelectionMutationResult =
  Apollo.MutationResult<ExplainSelectionMutation>;
export type ExplainSelectionMutationOptions = Apollo.BaseMutationOptions<
  ExplainSelectionMutation,
  ExplainSelectionMutationVariables
>;
export const DeleteDocumentDocument = gql`
  mutation DeleteDocument($id: ID!) {
    deleteDocument(id: $id)
  }
`;
export type DeleteDocumentMutationFn = Apollo.MutationFunction<
  DeleteDocumentMutation,
  DeleteDocumentMutationVariables
>;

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
  baseOptions?: Apollo.MutationHookOptions<
    DeleteDocumentMutation,
    DeleteDocumentMutationVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    DeleteDocumentMutation,
    DeleteDocumentMutationVariables
  >(DeleteDocumentDocument, options);
}
export type DeleteDocumentMutationHookResult = ReturnType<
  typeof useDeleteDocumentMutation
>;
export type DeleteDocumentMutationResult =
  Apollo.MutationResult<DeleteDocumentMutation>;
export type DeleteDocumentMutationOptions = Apollo.BaseMutationOptions<
  DeleteDocumentMutation,
  DeleteDocumentMutationVariables
>;
export const DeleteExplanationDocument = gql`
  mutation DeleteExplanation($id: ID!) {
    deleteExplanation(id: $id)
  }
`;
export type DeleteExplanationMutationFn = Apollo.MutationFunction<
  DeleteExplanationMutation,
  DeleteExplanationMutationVariables
>;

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
  baseOptions?: Apollo.MutationHookOptions<
    DeleteExplanationMutation,
    DeleteExplanationMutationVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    DeleteExplanationMutation,
    DeleteExplanationMutationVariables
  >(DeleteExplanationDocument, options);
}
export type DeleteExplanationMutationHookResult = ReturnType<
  typeof useDeleteExplanationMutation
>;
export type DeleteExplanationMutationResult =
  Apollo.MutationResult<DeleteExplanationMutation>;
export type DeleteExplanationMutationOptions = Apollo.BaseMutationOptions<
  DeleteExplanationMutation,
  DeleteExplanationMutationVariables
>;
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
  baseOptions?: Apollo.QueryHookOptions<
    GetDocumentsQuery,
    GetDocumentsQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<GetDocumentsQuery, GetDocumentsQueryVariables>(
    GetDocumentsDocument,
    options,
  );
}
export function useGetDocumentsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    GetDocumentsQuery,
    GetDocumentsQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<GetDocumentsQuery, GetDocumentsQueryVariables>(
    GetDocumentsDocument,
    options,
  );
}
export function useGetDocumentsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        GetDocumentsQuery,
        GetDocumentsQueryVariables
      >,
) {
  const options =
    baseOptions === Apollo.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<GetDocumentsQuery, GetDocumentsQueryVariables>(
    GetDocumentsDocument,
    options,
  );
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
export type GetDocumentsQueryResult = Apollo.QueryResult<
  GetDocumentsQuery,
  GetDocumentsQueryVariables
>;
