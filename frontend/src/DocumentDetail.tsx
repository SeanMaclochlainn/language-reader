import { useParams, Link } from "react-router-dom";
import { Fragment, useState, type JSX } from "react";
import { FaTrashAlt, FaArrowLeft } from "react-icons/fa";
import { useQuery, useMutation } from "@apollo/client/react";
import {
  GetDocumentDocument,
  GetPromptsDocument,
  ExplainSelectionDocument,
  DeleteExplanationDocument,
  RetryExplanationDocument,
  ExplanationStatus,
  type GetDocumentQuery,
  type GetDocumentQueryVariables,
  type GetPromptsQuery,
  type GetPromptsQueryVariables,
  type ExplainSelectionMutation,
  type ExplainSelectionMutationVariables,
  type DeleteExplanationMutation,
  type DeleteExplanationMutationVariables,
  type RetryExplanationMutation,
  type RetryExplanationMutationVariables,
} from "./generated/graphql";
import { ExplanationContent } from "./ExplanationContent";
import "./styles/delete-icon-button.css";
import "./styles/navigation.css";
import "./DocumentDetail.css";

type TextSpan = {
  start: number;
  end: number;
  text: string;
};

const DocumentDetail = (): JSX.Element => {
  const id = useParams<{ id: string }>().id!;
  const {
    loading: documentLoading,
    error: documentError,
    data: documentData,
  } = useQuery<GetDocumentQuery, GetDocumentQueryVariables>(
    GetDocumentDocument,
    { pollInterval: 2000, variables: { id } },
  );
  const {
    loading: promptsLoading,
    error: promptsError,
    data: promptsData,
  } = useQuery<GetPromptsQuery, GetPromptsQueryVariables>(GetPromptsDocument);
  const [explainDocument] = useMutation<
    ExplainSelectionMutation,
    ExplainSelectionMutationVariables
  >(ExplainSelectionDocument);
  const [deleteExplanation] = useMutation<
    DeleteExplanationMutation,
    DeleteExplanationMutationVariables
  >(DeleteExplanationDocument);
  const [retryExplanation] = useMutation<
    RetryExplanationMutation,
    RetryExplanationMutationVariables
  >(RetryExplanationDocument);
  const [selectedPromptId, setSelectedPromptId] = useState<string>("");
  const [expandedExplanationPromptIds, setExpandedExplanationPromptIds] =
    useState<Set<string>>(new Set());
  const [expandedExplanationIds, setExpandedExplanationIds] = useState<
    Set<string>
  >(new Set());
  const [activeSentenceId, setActiveSentenceId] = useState<string | null>(null);
  const [isPromptMenuOpen, setIsPromptMenuOpen] = useState(false);

  if ((documentLoading && !documentData) || (promptsLoading && !promptsData))
    return <p>Loading…</p>;
  if (documentError) return <p>Error loading document. Please try again</p>;
  if (promptsError) return <p>Error loading prompts. Please try again</p>;
  const document = documentData!.document;
  const prompts = promptsData!.prompts.items;
  const promptId = selectedPromptId || prompts[0].id;
  const selectedPrompt = prompts.find((prompt) => prompt.id === promptId)!;

  const textSpans: TextSpan[] = [];
  const unitDelimiters = new Set(["。", "！", "？", ".", "!", "?", "\n"]);
  let unitStartOffset = 0;

  for (let i = 0; i < document.content.length; i += 1) {
    const character = document.content[i];
    if (!unitDelimiters.has(character)) continue;

    const textEndOffset = character === "\n" ? i : i + 1;
    const text = document.content.slice(unitStartOffset, textEndOffset);
    if (text.length > 0) {
      const start = unitStartOffset + 1;
      const end = textEndOffset;
      textSpans.push({ text, start, end });
    }
    unitStartOffset = i + 1;
  }

  const remainingText = document.content.slice(unitStartOffset);
  if (remainingText.length > 0) {
    const start = unitStartOffset + 1;
    const end = document.content.length;
    textSpans.push({ text: remainingText, start, end });
  }

  return (
    <div
      className="document-detail-page"
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          !event.target.closest(".document-sentence, .sentence-followup")
        ) {
          setExpandedExplanationPromptIds(new Set());
          setIsPromptMenuOpen(false);
          setActiveSentenceId(null);
        }
      }}
    >
      <div className="document-toolbar">
        <div className="document-toolbar-main">
          <Link to="/documents" className="back-link">
            <FaArrowLeft /> Documents
          </Link>
          <h1>{document.title}</h1>
        </div>
      </div>

      <div className="document-content">
        <div className="document-reading-surface">
          {textSpans.map((textSpan) => {
            const explanations = document.explanations.items.filter(
              (e) =>
                e.startPosition === textSpan.start &&
                e.endPosition === textSpan.end,
            );
            const completedExplanations = explanations.filter(
              (e) => e.status === ExplanationStatus.Completed,
            );
            const hasCompletedExplanations = completedExplanations.length > 0;
            const hasPendingExplanation = explanations.some(
              (e) => e.status === ExplanationStatus.Generating,
            );
            const failedExplanation = explanations.find(
              (e) => e.status === ExplanationStatus.Failed,
            );
            const sentenceId = `${textSpan.start}-${textSpan.end}`;
            const visibleCompletedExplanations =
              activeSentenceId === sentenceId
                ? completedExplanations
                : completedExplanations.filter((e) =>
                    expandedExplanationIds.has(e.id),
                  );
            const shouldShowCompletedExplanations =
              visibleCompletedExplanations.length > 0;

            return (
              <Fragment key={sentenceId}>
                <span
                  className={`document-sentence${
                    hasCompletedExplanations ? " has-explanations" : ""
                  }${activeSentenceId === sentenceId ? " is-active" : ""}`}
                  onClick={() => {
                    if (activeSentenceId !== sentenceId) {
                      setExpandedExplanationPromptIds(new Set());
                      setIsPromptMenuOpen(false);
                    }

                    setActiveSentenceId(sentenceId);
                  }}
                >
                  {textSpan.text}
                  {activeSentenceId === sentenceId && (
                    <span className="sentence-generate-actions">
                      <button
                        type="button"
                        className="explain-button sentence-generate-button-primary"
                        onClick={() => {
                          setIsPromptMenuOpen(false);
                          explainDocument({
                            variables: {
                              documentId: document.id,
                              startPosition: textSpan.start,
                              endPosition: textSpan.end,
                              promptId,
                            },
                          });
                        }}
                        disabled={hasPendingExplanation}
                      >
                        {hasPendingExplanation ? "Generating..." : "Generate"}
                      </button>
                      <button
                        type="button"
                        className="sentence-generate-button-toggle"
                        onClick={() =>
                          setIsPromptMenuOpen((current) => !current)
                        }
                        disabled={hasPendingExplanation}
                      >
                        <span className="sentence-generate-button-toggle-label">
                          {selectedPrompt.title}
                        </span>
                        <span>▾</span>
                      </button>
                      {isPromptMenuOpen && (
                        <span className="sentence-prompt-menu">
                          {prompts.map((prompt) => (
                            <button
                              key={prompt.id}
                              type="button"
                              className={`sentence-prompt-menu-item${
                                prompt.id === promptId ? " is-selected" : ""
                              }`}
                              onClick={() => {
                                setSelectedPromptId(prompt.id);
                                setIsPromptMenuOpen(false);
                              }}
                            >
                              {prompt.title}
                            </button>
                          ))}
                        </span>
                      )}
                    </span>
                  )}
                </span>
                {(failedExplanation || shouldShowCompletedExplanations) && (
                  <div className="sentence-followup">
                    {failedExplanation && (
                      <div className="explanation-error">
                        Failed to generate explanation.
                        <button
                          className="retry-button"
                          onClick={() => {
                            setExpandedExplanationIds((current) =>
                              new Set(current).add(failedExplanation.id),
                            );
                            retryExplanation({
                              variables: { id: failedExplanation.id },
                            });
                          }}
                        >
                          Retry
                        </button>
                      </div>
                    )}
                    {shouldShowCompletedExplanations && (
                      <div className="explanations-container">
                        {visibleCompletedExplanations.map((explanation) => {
                          const isPromptExpanded =
                            expandedExplanationPromptIds.has(explanation.id);
                          const isExplanationExpanded =
                            expandedExplanationIds.has(explanation.id);

                          return (
                            <div
                              key={explanation.id}
                              className="explanation-box"
                            >
                              <div className="explanation-prompt">
                                <p className="explanation-prompt-label">
                                  Prompt
                                </p>
                                <p className="explanation-prompt-title">
                                  {explanation.prompt.title}
                                </p>
                                <div className="explanation-actions">
                                  <button
                                    type="button"
                                    className="explanation-toggle-button"
                                    onClick={() =>
                                      setExpandedExplanationPromptIds(
                                        (current) => {
                                          const next = new Set(current);
                                          if (next.has(explanation.id)) {
                                            next.delete(explanation.id);
                                          } else {
                                            next.add(explanation.id);
                                          }

                                          return next;
                                        },
                                      )
                                    }
                                  >
                                    {isPromptExpanded
                                      ? "Hide prompt"
                                      : "Show prompt"}
                                  </button>
                                  {explanation.content && (
                                    <button
                                      type="button"
                                      className="explanation-toggle-button"
                                      onClick={() =>
                                        setExpandedExplanationIds((current) => {
                                          const next = new Set(current);
                                          if (next.has(explanation.id)) {
                                            next.delete(explanation.id);
                                          } else {
                                            next.add(explanation.id);
                                          }
                                          return next;
                                        })
                                      }
                                    >
                                      {isExplanationExpanded
                                        ? "Hide explanation"
                                        : "Show explanation"}
                                    </button>
                                  )}
                                </div>
                              </div>
                              {isPromptExpanded && (
                                <p className="explanation-prompt-text">
                                  {explanation.prompt.text}
                                </p>
                              )}
                              {explanation.content && isExplanationExpanded && (
                                <div
                                  className="explanation-content"
                                  data-explanation-uuid={explanation.id}
                                >
                                  <ExplanationContent
                                    content={explanation.content}
                                  />
                                </div>
                              )}
                              <button
                                onClick={() =>
                                  deleteExplanation({
                                    variables: { id: explanation.id },
                                    refetchQueries: [
                                      {
                                        query: GetDocumentDocument,
                                        variables: { id },
                                      },
                                    ],
                                  })
                                }
                                className="delete-icon-button delete-explanation-button"
                                title="Delete explanation"
                              >
                                <FaTrashAlt size={14} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DocumentDetail;
