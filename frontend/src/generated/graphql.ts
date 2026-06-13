import { TypedDocumentNode as DocumentNode } from "@graphql-typed-document-node/core";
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
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
};

export type AnnotatedSegment = {
  __typename?: "AnnotatedSegment";
  reading: Maybe<Scalars["String"]["output"]>;
  text: Scalars["String"]["output"];
};

export type BreakdownExplanationEntry = {
  __typename?: "BreakdownExplanationEntry";
  explanation: Scalars["String"]["output"];
  reading: Maybe<Scalars["String"]["output"]>;
  sourceText: Scalars["String"]["output"];
};

export type BreakdownExplanationResult = {
  __typename?: "BreakdownExplanationResult";
  entries: Array<BreakdownExplanationEntry>;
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
  content: Maybe<ExplanationContent>;
  endPosition: Scalars["Int"]["output"];
  id: Scalars["ID"]["output"];
  isVisible: Scalars["Boolean"]["output"];
  prompt: Prompt;
  startPosition: Scalars["Int"]["output"];
  status: ExplanationStatus;
};

export type ExplanationContent =
  | BreakdownExplanationResult
  | InlineAnnotationsResult
  | PlainExplanationResult;

export type ExplanationList = {
  __typename?: "ExplanationList";
  items: Array<Explanation>;
};

export enum ExplanationStatus {
  Completed = "COMPLETED",
  Failed = "FAILED",
  Generating = "GENERATING",
}

export enum ExplanationType {
  BreakdownExplanation = "BREAKDOWN_EXPLANATION",
  FuriganaAnnotations = "FURIGANA_ANNOTATIONS",
  PlainExplanation = "PLAIN_EXPLANATION",
  RomajiAnnotations = "ROMAJI_ANNOTATIONS",
}

export type InlineAnnotationsResult = {
  __typename?: "InlineAnnotationsResult";
  segments: Array<AnnotatedSegment>;
};

export type Mutation = {
  __typename?: "Mutation";
  createDocument: Document;
  deleteDocument: Scalars["Boolean"]["output"];
  deleteExplanation: Scalars["Boolean"]["output"];
  explainSelection: Scalars["Boolean"]["output"];
  retryExplanation: Scalars["Boolean"]["output"];
  setExplanationVisibility: Explanation;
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

export type MutationRetryExplanationArgs = {
  id: Scalars["ID"]["input"];
};

export type MutationSetExplanationVisibilityArgs = {
  id: Scalars["ID"]["input"];
  isVisible: Scalars["Boolean"]["input"];
};

export type PlainExplanationResult = {
  __typename?: "PlainExplanationResult";
  note: Maybe<Scalars["String"]["output"]>;
  translation: Scalars["String"]["output"];
};

export type Prompt = {
  __typename?: "Prompt";
  explanationType: ExplanationType;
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
  document: Document;
  documents: DocumentList;
  prompts: PromptList;
};

export type QueryDocumentArgs = {
  id: Scalars["ID"]["input"];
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

export type RetryExplanationMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
}>;

export type RetryExplanationMutation = {
  __typename?: "Mutation";
  retryExplanation: boolean;
};

export type SetExplanationVisibilityMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
  isVisible: Scalars["Boolean"]["input"];
}>;

export type SetExplanationVisibilityMutation = {
  __typename?: "Mutation";
  setExplanationVisibility: {
    __typename: "Explanation";
    id: string;
    isVisible: boolean;
  };
};

export type GetDocumentQueryVariables = Exact<{
  id: Scalars["ID"]["input"];
}>;

export type GetDocumentQuery = {
  __typename?: "Query";
  document: {
    __typename?: "Document";
    id: string;
    title: string;
    content: string;
    explanations: {
      __typename?: "ExplanationList";
      items: Array<{
        __typename?: "Explanation";
        id: string;
        startPosition: number;
        endPosition: number;
        status: ExplanationStatus;
        isVisible: boolean;
        content:
          | {
              __typename: "BreakdownExplanationResult";
              entries: Array<{
                __typename?: "BreakdownExplanationEntry";
                sourceText: string;
                reading: string | null;
                explanation: string;
              }>;
            }
          | {
              __typename: "InlineAnnotationsResult";
              segments: Array<{
                __typename?: "AnnotatedSegment";
                text: string;
                reading: string | null;
              }>;
            }
          | {
              __typename: "PlainExplanationResult";
              translation: string;
              note: string | null;
            }
          | null;
        prompt: {
          __typename?: "Prompt";
          id: string;
          title: string;
          explanationType: ExplanationType;
        };
      }>;
    };
  };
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
      explanationType: ExplanationType;
    }>;
  };
};

export const CreateDocumentDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "CreateDocument" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "title" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "content" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createDocument" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "title" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "title" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "content" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "content" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "title" } },
                { kind: "Field", name: { kind: "Name", value: "content" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  CreateDocumentMutation,
  CreateDocumentMutationVariables
>;
export const ExplainSelectionDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "ExplainSelection" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "documentId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "startPosition" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "endPosition" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "promptId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "explainSelection" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "documentId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "documentId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "startPosition" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "startPosition" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "endPosition" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "endPosition" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "promptId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "promptId" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  ExplainSelectionMutation,
  ExplainSelectionMutationVariables
>;
export const DeleteDocumentDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteDocument" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteDocument" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DeleteDocumentMutation,
  DeleteDocumentMutationVariables
>;
export const DeleteExplanationDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "DeleteExplanation" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteExplanation" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  DeleteExplanationMutation,
  DeleteExplanationMutationVariables
>;
export const RetryExplanationDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "RetryExplanation" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "retryExplanation" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  RetryExplanationMutation,
  RetryExplanationMutationVariables
>;
export const SetExplanationVisibilityDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "SetExplanationVisibility" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "isVisible" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "Boolean" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "setExplanationVisibility" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "isVisible" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "isVisible" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "__typename" } },
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "isVisible" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  SetExplanationVisibilityMutation,
  SetExplanationVisibilityMutationVariables
>;
export const GetDocumentDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetDocument" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "document" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "title" } },
                { kind: "Field", name: { kind: "Name", value: "content" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "explanations" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "items" },
                        selectionSet: {
                          kind: "SelectionSet",
                          selections: [
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "id" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "content" },
                              selectionSet: {
                                kind: "SelectionSet",
                                selections: [
                                  {
                                    kind: "Field",
                                    name: { kind: "Name", value: "__typename" },
                                  },
                                  {
                                    kind: "InlineFragment",
                                    typeCondition: {
                                      kind: "NamedType",
                                      name: {
                                        kind: "Name",
                                        value: "BreakdownExplanationResult",
                                      },
                                    },
                                    selectionSet: {
                                      kind: "SelectionSet",
                                      selections: [
                                        {
                                          kind: "Field",
                                          name: {
                                            kind: "Name",
                                            value: "entries",
                                          },
                                          selectionSet: {
                                            kind: "SelectionSet",
                                            selections: [
                                              {
                                                kind: "Field",
                                                name: {
                                                  kind: "Name",
                                                  value: "sourceText",
                                                },
                                              },
                                              {
                                                kind: "Field",
                                                name: {
                                                  kind: "Name",
                                                  value: "reading",
                                                },
                                              },
                                              {
                                                kind: "Field",
                                                name: {
                                                  kind: "Name",
                                                  value: "explanation",
                                                },
                                              },
                                            ],
                                          },
                                        },
                                      ],
                                    },
                                  },
                                  {
                                    kind: "InlineFragment",
                                    typeCondition: {
                                      kind: "NamedType",
                                      name: {
                                        kind: "Name",
                                        value: "InlineAnnotationsResult",
                                      },
                                    },
                                    selectionSet: {
                                      kind: "SelectionSet",
                                      selections: [
                                        {
                                          kind: "Field",
                                          name: {
                                            kind: "Name",
                                            value: "segments",
                                          },
                                          selectionSet: {
                                            kind: "SelectionSet",
                                            selections: [
                                              {
                                                kind: "Field",
                                                name: {
                                                  kind: "Name",
                                                  value: "text",
                                                },
                                              },
                                              {
                                                kind: "Field",
                                                name: {
                                                  kind: "Name",
                                                  value: "reading",
                                                },
                                              },
                                            ],
                                          },
                                        },
                                      ],
                                    },
                                  },
                                  {
                                    kind: "InlineFragment",
                                    typeCondition: {
                                      kind: "NamedType",
                                      name: {
                                        kind: "Name",
                                        value: "PlainExplanationResult",
                                      },
                                    },
                                    selectionSet: {
                                      kind: "SelectionSet",
                                      selections: [
                                        {
                                          kind: "Field",
                                          name: {
                                            kind: "Name",
                                            value: "translation",
                                          },
                                        },
                                        {
                                          kind: "Field",
                                          name: { kind: "Name", value: "note" },
                                        },
                                      ],
                                    },
                                  },
                                ],
                              },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "startPosition" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "endPosition" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "prompt" },
                              selectionSet: {
                                kind: "SelectionSet",
                                selections: [
                                  {
                                    kind: "Field",
                                    name: { kind: "Name", value: "id" },
                                  },
                                  {
                                    kind: "Field",
                                    name: { kind: "Name", value: "title" },
                                  },
                                  {
                                    kind: "Field",
                                    name: {
                                      kind: "Name",
                                      value: "explanationType",
                                    },
                                  },
                                ],
                              },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "status" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "isVisible" },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetDocumentQuery, GetDocumentQueryVariables>;
export const GetDocumentsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetDocuments" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "documents" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "items" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      { kind: "Field", name: { kind: "Name", value: "title" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "content" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetDocumentsQuery, GetDocumentsQueryVariables>;
export const GetPromptsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "GetPrompts" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "prompts" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "items" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      { kind: "Field", name: { kind: "Name", value: "title" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "explanationType" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GetPromptsQuery, GetPromptsQueryVariables>;
