import { useParams, Link } from "react-router-dom";
import { Fragment, useState, type JSX } from "react";
import { FaTrashAlt, FaArrowLeft } from "react-icons/fa";
import { MdAutoAwesome } from "react-icons/md";
import { useQuery, useMutation } from "@apollo/client/react";
import {
  GetDocumentDocument,
  GetPromptsDocument,
  ExplainSelectionDocument,
  DeleteExplanationDocument,
  RetryExplanationDocument,
  SetExplanationVisibilityDocument,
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
  type SetExplanationVisibilityMutation,
  type SetExplanationVisibilityMutationVariables,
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

type ExplanationItem =
  GetDocumentQuery["document"]["explanations"]["items"][number];

const isLongExplanation = (explanation: ExplanationItem): boolean => {
  if (explanation.content === null) return false;

  const { content } = explanation;
  let textLength: number;

  if (content.__typename === "InlineAnnotationsResult") {
    return false;
  }

  if (content.__typename === "PlainExplanationResult") {
    textLength = content.translation.length + (content.note?.length ?? 0);
  } else {
    textLength = content.entries.reduce(
      (length, entry) =>
        length + entry.sourceText.length + entry.explanation.length,
      0,
    );
  }

  return textLength > 160;
};

const getExplanationPreviewText = (
  content: Extract<
    NonNullable<ExplanationItem["content"]>,
    { __typename: "PlainExplanationResult" | "BreakdownExplanationResult" }
  >,
): string => {
  if (content.__typename === "PlainExplanationResult") {
    return content.note
      ? `${content.translation} ${content.note}`
      : content.translation;
  }

  return content.entries
    .map((entry) => `${entry.sourceText}: ${entry.explanation}`)
    .join(" ");
};

const PreviewAnnotatedText = ({
  text,
  reading,
}: {
  text: string;
  reading: string | null;
}): JSX.Element => {
  if (!reading) return <>{text}</>;

  return (
    <ruby>
      {text}
      <rt>{reading}</rt>
    </ruby>
  );
};

const ExplanationPreviewContent = ({
  content,
}: {
  content: NonNullable<ExplanationItem["content"]>;
}): JSX.Element => {
  if (content.__typename === "InlineAnnotationsResult") {
    return (
      <span className="sentence-explanation-preview-line">
        {content.segments.map((segment, index) => (
          <PreviewAnnotatedText
            key={index}
            text={segment.text}
            reading={segment.reading}
          />
        ))}
      </span>
    );
  }

  if (content.__typename === "PlainExplanationResult") {
    return (
      <>
        <span className="sentence-explanation-preview-line">
          {content.translation}
        </span>
        {content.note && (
          <span className="sentence-explanation-preview-note">
            {content.note}
          </span>
        )}
      </>
    );
  }

  return (
    <span className="sentence-explanation-preview-breakdown">
      {content.entries.map((entry, index) => (
        <span
          className="sentence-explanation-preview-breakdown-entry"
          key={index}
        >
          <span className="sentence-explanation-preview-breakdown-source">
            <PreviewAnnotatedText
              text={entry.sourceText}
              reading={entry.reading}
            />
          </span>
          <span className="sentence-explanation-preview-breakdown-explanation">
            {entry.explanation}
          </span>
        </span>
      ))}
    </span>
  );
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
  const [setExplanationVisibility] = useMutation<
    SetExplanationVisibilityMutation,
    SetExplanationVisibilityMutationVariables
  >(SetExplanationVisibilityDocument);
  const [selectedPromptId, setSelectedPromptId] = useState<string>("");
  const [activeSentenceId, setActiveSentenceId] = useState<string | null>(null);
  const [isPromptMenuOpen, setIsPromptMenuOpen] = useState(false);
  const [pendingGenerationKeys, setPendingGenerationKeys] = useState<
    Set<string>
  >(() => new Set());
  const [drawerExplanationId, setDrawerExplanationId] = useState<string | null>(
    null,
  );

  if ((documentLoading && !documentData) || (promptsLoading && !promptsData))
    return <p>Loading…</p>;
  if (documentError) return <p>Error loading document. Please try again</p>;
  if (promptsError) return <p>Error loading prompts. Please try again</p>;
  const document = documentData!.document;
  const prompts = promptsData!.prompts.items;
  const promptId = selectedPromptId || prompts[0].id;
  const selectedPrompt = prompts.find((prompt) => prompt.id === promptId)!;
  const drawerExplanation = document.explanations.items.find(
    (explanation) => explanation.id === drawerExplanationId,
  );
  const updateExplanationVisibility = (
    explanationId: string,
    isVisible: boolean,
  ) => {
    void setExplanationVisibility({
      optimisticResponse: {
        setExplanationVisibility: {
          __typename: "Explanation",
          id: explanationId,
          isVisible,
        },
      },
      variables: { id: explanationId, isVisible },
    });
  };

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
      className="document-detail-shell"
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest(
            ".document-sentence, .sentence-followup, .sentence-explanation-popover, .explanation-drawer-overlay",
          )
        ) {
          return;
        }

        setIsPromptMenuOpen(false);
        setActiveSentenceId(null);
      }}
    >
      <div className="document-detail-page">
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
              const failedExplanation = explanations.find(
                (e) => e.status === ExplanationStatus.Failed,
              );
              const sentenceId = `${textSpan.start}-${textSpan.end}`;
              const generationKey = `${sentenceId}-${promptId}`;
              const isGenerationPending =
                pendingGenerationKeys.has(generationKey) ||
                explanations.some(
                  (e) =>
                    e.status === ExplanationStatus.Generating &&
                    e.prompt.id === promptId,
                );
              const isActiveSentence = activeSentenceId === sentenceId;
              const visibleCompletedExplanations = completedExplanations.filter(
                (e) => e.isVisible,
              );
              const previewExplanations = isActiveSentence
                ? completedExplanations.filter((e) => !e.isVisible)
                : [];
              const shouldShowCompletedExplanations =
                visibleCompletedExplanations.length > 0;

              return (
                <Fragment key={sentenceId}>
                  <span
                    className={`document-sentence${
                      hasCompletedExplanations ? " has-explanations" : ""
                    }${
                      shouldShowCompletedExplanations
                        ? " has-expanded-explanations"
                        : ""
                    }${isActiveSentence ? " is-active" : ""}`}
                    onClick={() => {
                      if (activeSentenceId !== sentenceId) {
                        setIsPromptMenuOpen(false);
                      }
                      setActiveSentenceId(sentenceId);
                    }}
                  >
                    {textSpan.text}
                    {isActiveSentence && (
                      <span className="sentence-generate-actions">
                        <button
                          type="button"
                          className="explain-button sentence-generate-button-primary"
                          onClick={() => {
                            setIsPromptMenuOpen(false);
                            setPendingGenerationKeys((current) =>
                              new Set(current).add(generationKey),
                            );
                            void explainDocument({
                              variables: {
                                documentId: document.id,
                                startPosition: textSpan.start,
                                endPosition: textSpan.end,
                                promptId,
                              },
                              refetchQueries: [
                                {
                                  query: GetDocumentDocument,
                                  variables: { id },
                                },
                              ],
                              awaitRefetchQueries: true,
                            }).finally(() =>
                              setPendingGenerationKeys((current) => {
                                const next = new Set(current);
                                next.delete(generationKey);
                                return next;
                              }),
                            );
                          }}
                          disabled={isGenerationPending}
                          title={
                            isGenerationPending ? "Generating..." : "Generate"
                          }
                        >
                          {isGenerationPending ? (
                            <span className="sentence-generate-spinner" />
                          ) : (
                            <MdAutoAwesome />
                          )}
                        </button>
                        <button
                          type="button"
                          className="sentence-generate-button-toggle"
                          onClick={() =>
                            setIsPromptMenuOpen((current) => !current)
                          }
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
                    {previewExplanations.length > 0 && (
                      <span
                        className="sentence-explanation-popover"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <span className="sentence-explanation-popover-content">
                          {previewExplanations.map((explanation) => {
                            const isLong = isLongExplanation(explanation);

                            return (
                              <span
                                className="sentence-explanation-card"
                                key={explanation.id}
                              >
                                <span className="sentence-explanation-card-header">
                                  <span className="explanation-prompt-chip">
                                    {explanation.prompt.title}
                                  </span>
                                  <span className="sentence-explanation-card-actions">
                                    {explanation.content && isLong && (
                                      <button
                                        type="button"
                                        className="explanation-toggle-button"
                                        onClick={() =>
                                          setDrawerExplanationId(explanation.id)
                                        }
                                      >
                                        Read more
                                      </button>
                                    )}
                                    {explanation.content && (
                                      <button
                                        type="button"
                                        className="explain-button"
                                        onClick={() =>
                                          updateExplanationVisibility(
                                            explanation.id,
                                            true,
                                          )
                                        }
                                      >
                                        Show in document
                                      </button>
                                    )}
                                  </span>
                                </span>
                                {explanation.content && (
                                  <span className="sentence-explanation-card-content">
                                    {isLong &&
                                    explanation.content.__typename !==
                                      "InlineAnnotationsResult" ? (
                                      <span className="sentence-explanation-summary">
                                        {getExplanationPreviewText(
                                          explanation.content,
                                        )}
                                      </span>
                                    ) : (
                                      <ExplanationPreviewContent
                                        content={explanation.content}
                                      />
                                    )}
                                  </span>
                                )}
                              </span>
                            );
                          })}
                        </span>
                        <span className="sentence-explanation-popover-actions">
                          <button
                            type="button"
                            className="explanation-toggle-button"
                            onClick={() => setActiveSentenceId(null)}
                          >
                            Close
                          </button>
                        </span>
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
                              setActiveSentenceId(sentenceId);
                              void retryExplanation({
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
                          {visibleCompletedExplanations.map((explanation) => (
                            <div
                              key={explanation.id}
                              className="explanation-box"
                            >
                              <div className="explanation-prompt">
                                <p className="explanation-prompt-title">
                                  {explanation.prompt.title}
                                </p>
                                <div className="explanation-actions">
                                  {explanation.content && (
                                    <button
                                      type="button"
                                      className="explanation-toggle-button"
                                      onClick={() =>
                                        updateExplanationVisibility(
                                          explanation.id,
                                          false,
                                        )
                                      }
                                    >
                                      Hide
                                    </button>
                                  )}
                                </div>
                              </div>
                              {explanation.content && (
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
                          ))}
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
      {drawerExplanation?.content && (
        <div
          className="explanation-drawer-overlay"
          onClick={() => setDrawerExplanationId(null)}
        >
          <aside
            className="explanation-drawer"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="explanation-drawer-header">
              <div className="explanation-drawer-title-block">
                <span className="explanation-prompt-chip">
                  {drawerExplanation.prompt.title}
                </span>
                <h2>{drawerExplanation.prompt.title}</h2>
              </div>
              <button
                type="button"
                className="explanation-toggle-button"
                onClick={() => setDrawerExplanationId(null)}
              >
                Close
              </button>
            </header>
            <div className="explanation-drawer-content">
              <ExplanationContent content={drawerExplanation.content} />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export default DocumentDetail;
