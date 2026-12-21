import { useParams, Link } from "react-router-dom";
import { Fragment, useEffect, useRef, useState, type JSX } from "react";
import { FaArrowLeft, FaArrowUp } from "react-icons/fa";
import { MdAutoAwesome } from "react-icons/md";
import { skipToken, useQuery, useMutation } from "@apollo/client/react";
import {
  AppendQuestionTurnDocument,
  DeleteQuestionThreadDocument,
  GetDocumentDocument,
  GetQuestionThreadDocument,
  RetryQuestionTurnDocument,
  StartQuestionThreadDocument,
  GetPromptsDocument,
  ExplainSelectionDocument,
  DeleteExplanationDocument,
  RetryExplanationDocument,
  SetExplanationVisibilityDocument,
  ExplanationStatus,
  QuestionTurnStatus,
  type GetDocumentQuery,
} from "./generated/graphql";
import { AnnotatedText, ExplanationContent } from "./ExplanationContent";
import "./QuestionDrawerContent.css";
import "./styles/navigation.css";
import "./DocumentDetail.css";

export const TRANSLATE_PROMPT_ID = "09344a25-9bc2-4c14-914b-4bc54cfca2b5";

type ExplanationTarget = {
  startOffset: number;
  endOffset: number;
};

type ExplanationItem =
  GetDocumentQuery["document"]["explanations"]["items"][number];

const getSentences = (content: string) => {
  const codePoints = Array.from(content);
  const sentences = [];
  let startOffset = 0;

  codePoints.forEach((character, index) => {
    if (!"。！？.!?\n".includes(character)) return;

    const endOffset = character === "\n" ? index : index + 1;
    if (endOffset > startOffset) {
      sentences.push({
        text: codePoints.slice(startOffset, endOffset).join(""),
        startOffset,
        endOffset,
      });
    }
    startOffset = index + 1;
  });

  if (startOffset < codePoints.length) {
    sentences.push({
      text: codePoints.slice(startOffset).join(""),
      startOffset,
      endOffset: codePoints.length,
    });
  }

  return sentences;
};

const rangesAreEqual = (
  left: ExplanationTarget,
  right: ExplanationTarget,
): boolean =>
  left.startOffset === right.startOffset && left.endOffset === right.endOffset;

const rangesOverlap = (
  left: ExplanationTarget,
  right: ExplanationTarget,
): boolean =>
  left.startOffset < right.endOffset && right.startOffset < left.endOffset;

const getDocumentOffset = (
  sourceElement: HTMLElement,
  selectionNode: Node,
  selectionOffset: number,
): number => {
  const range = document.createRange();
  range.setStart(sourceElement, 0);
  range.setEnd(selectionNode, selectionOffset);

  return (
    Number(sourceElement.dataset.documentStartOffset) +
    Array.from(range.toString()).length
  );
};

const isLongExplanation = (explanation: ExplanationItem): boolean => {
  if (!explanation.content) return false;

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

const DocumentDetail = (): JSX.Element => {
  const id = useParams<{ id: string }>().id!;
  const {
    error: documentError,
    data: documentData,
    startPolling,
    stopPolling,
  } = useQuery(GetDocumentDocument, { variables: { id } });
  const shouldPollDocument =
    documentData?.document.explanations.items.some(
      (explanation) => explanation.status === ExplanationStatus.Generating,
    ) ||
    documentData?.document.questionThreads.some(
      (thread) => thread.firstTurnStatus === QuestionTurnStatus.Generating,
    );
  useEffect(() => {
    if (!shouldPollDocument) return;
    startPolling(2000);
    return stopPolling;
  }, [shouldPollDocument, startPolling, stopPolling]);
  const { error: promptsError, data: promptsData } =
    useQuery(GetPromptsDocument);
  const [explainDocument] = useMutation(ExplainSelectionDocument);
  const [deleteExplanation] = useMutation(DeleteExplanationDocument);
  const [retryExplanation] = useMutation(RetryExplanationDocument, {
    refetchQueries: [{ query: GetDocumentDocument, variables: { id } }],
  });
  const [setExplanationVisibility] = useMutation(
    SetExplanationVisibilityDocument,
  );
  const [selectedPromptId, setSelectedPromptId] = useState<string>("");
  const [selectedTarget, setSelectedTarget] =
    useState<ExplanationTarget | null>(null);
  const [previewTarget, setPreviewTarget] = useState<ExplanationTarget | null>(
    null,
  );
  const [isPromptMenuOpen, setIsPromptMenuOpen] = useState(false);
  const [pendingGenerationKeys, setPendingGenerationKeys] = useState<
    Set<string>
  >(() => new Set());
  const [drawer, setDrawer] = useState<
    | { view: "new" }
    | { view: "thread"; id: string }
    | { view: "explanation"; id: string }
    | null
  >(null);
  const readingSurfaceRef = useRef<HTMLDivElement>(null);

  if (documentError) return <p>Error loading document. Please try again</p>;
  if (promptsError) return <p>Error loading prompts. Please try again</p>;
  if (!documentData || !promptsData) return <p>Loading…</p>;
  const contentCodePoints = Array.from(documentData.document.content);
  const sentences = getSentences(documentData.document.content);
  const promptId = selectedPromptId || TRANSLATE_PROMPT_ID;
  const selectedPrompt = promptsData.prompts.items.find(
    (prompt) => prompt.id === promptId,
  )!;
  const closeDrawer = (): void => setDrawer(null);
  const matchingThreads = selectedTarget
    ? documentData.document.questionThreads.filter((thread) =>
        rangesOverlap(thread, selectedTarget),
      )
    : [];
  const exactMatchingExplanations = selectedTarget
    ? documentData.document.explanations.items.filter((explanation) =>
        rangesAreEqual(explanation, selectedTarget),
      )
    : [];
  const matchingExplanations =
    selectedTarget &&
    sentences.some((sentence) => rangesAreEqual(sentence, selectedTarget))
      ? exactMatchingExplanations.concat(
          documentData.document.explanations.items.filter(
            (explanation) =>
              !rangesAreEqual(explanation, selectedTarget) &&
              rangesOverlap(explanation, selectedTarget),
          ),
        )
      : exactMatchingExplanations;
  const generationKey = selectedTarget
    ? `${selectedTarget.startOffset}-${selectedTarget.endOffset}-${promptId}`
    : "";
  const exactPromptExplanations = exactMatchingExplanations.filter(
    (explanation) => explanation.prompt.id === promptId,
  );
  const isGenerationPending =
    pendingGenerationKeys.has(generationKey) ||
    exactPromptExplanations.some(
      (explanation) => explanation.status === ExplanationStatus.Generating,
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
  const clearSelection = (): void => {
    setIsPromptMenuOpen(false);
    setPreviewTarget(null);
    setSelectedTarget(null);
  };
  const selectTarget = (target: ExplanationTarget): void => {
    setIsPromptMenuOpen(false);
    setPreviewTarget(null);
    setSelectedTarget({
      startOffset: target.startOffset,
      endOffset: target.endOffset,
    });
  };
  const previewExplanationTarget = (target: ExplanationTarget): void => {
    setPreviewTarget(
      selectedTarget && rangesAreEqual(selectedTarget, target) ? null : target,
    );
  };
  const generateExplanation = (target: ExplanationTarget): void => {
    setIsPromptMenuOpen(false);
    setPendingGenerationKeys((current) => new Set(current).add(generationKey));
    void explainDocument({
      variables: {
        documentId: documentData.document.id,
        startOffset: target.startOffset,
        endOffset: target.endOffset,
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
  };
  let drawerView: { title: string; content: JSX.Element } | undefined;
  if (drawer?.view === "explanation") {
    const explanation = documentData.document.explanations.items.find(
      (explanation) => explanation.id === drawer.id,
    );
    if (!explanation?.content) {
      throw new Error(
        "Explanation drawer requires an explanation with content",
      );
    }
    drawerView = {
      title: explanation.prompt.title,
      content: <ExplanationContent content={explanation.content} />,
    };
  } else if (drawer) {
    let drawerDetails;
    if (drawer.view === "thread") {
      drawerDetails = drawer;
    } else {
      if (!selectedTarget) {
        throw new Error("New question drawer requires a selected target");
      }
      drawerDetails = { ...drawer, ...selectedTarget };
    }
    drawerView = {
      title:
        drawerDetails.view === "new"
          ? "Ask a question"
          : "Questions about this text",
      content: (
        <QuestionDrawerContent
          key={drawerDetails.view === "thread" ? drawerDetails.id : "new"}
          documentId={id}
          drawer={drawerDetails}
          selectedText={
            drawerDetails.view === "new"
              ? contentCodePoints
                  .slice(drawerDetails.startOffset, drawerDetails.endOffset)
                  .join("")
              : undefined
          }
          onThreadCreated={(threadId) =>
            setDrawer((current) =>
              current === drawer ? { view: "thread", id: threadId } : current,
            )
          }
          close={() =>
            setDrawer((current) => (current === drawer ? null : current))
          }
        />
      ),
    };
  }

  return (
    <div
      className="document-detail-shell"
      onPointerDownCapture={(event) => {
        if (
          event.target instanceof Element &&
          !event.target.closest(
            ".document-sentence, .explanation-box, .sentence-explanation-panel, .explanation-drawer-overlay, button, a",
          )
        ) {
          window.getSelection()!.removeAllRanges();
        }
      }}
      onClickCapture={(event) => {
        if (
          !(event.target instanceof Element) ||
          !event.target.closest(".document-content") ||
          event.target.closest(".explanation-box")
        )
          return;

        const selection = window.getSelection();
        if (!selection || selection.isCollapsed || !selection.anchorNode)
          return;

        if (!selection.focusNode) {
          throw new Error("Selection has an anchor node but no focus node");
        }

        if (!readingSurfaceRef.current) {
          throw new Error("Document reading surface is not mounted");
        }

        if (
          !readingSurfaceRef.current.contains(selection.anchorNode) ||
          !readingSurfaceRef.current.contains(selection.focusNode)
        ) {
          return;
        }

        const selectionNodes = [selection.anchorNode, selection.focusNode];
        const containingElements = selectionNodes.map((node) => {
          const containingElement =
            node instanceof Element ? node : node.parentElement;
          if (!containingElement) {
            throw new Error("Selection node has no containing element");
          }

          return containingElement;
        });

        if (
          containingElements.some((element) =>
            element.closest(".explanation-box"),
          )
        ) {
          return;
        }

        if (
          selectionNodes.some(
            (node) =>
              node === readingSurfaceRef.current ||
              (node instanceof Element && node.matches(".inline-explanations")),
          )
        ) {
          return;
        }

        const [anchorSourceElement, focusSourceElement] =
          containingElements.map((element) => {
            const sourceElement = element.closest<HTMLElement>(
              "[data-document-start-offset]",
            );
            if (!sourceElement) {
              throw new Error(
                "Selection endpoint has no ancestor with data-document-start-offset",
              );
            }
            return sourceElement;
          });

        const anchorDocumentOffset = getDocumentOffset(
          anchorSourceElement,
          selection.anchorNode,
          selection.anchorOffset,
        );
        const focusDocumentOffset = getDocumentOffset(
          focusSourceElement,
          selection.focusNode,
          selection.focusOffset,
        );
        const target = {
          startOffset: Math.min(anchorDocumentOffset, focusDocumentOffset),
          endOffset: Math.max(anchorDocumentOffset, focusDocumentOffset),
        };
        if (
          target.startOffset >= target.endOffset ||
          !contentCodePoints
            .slice(target.startOffset, target.endOffset)
            .join("")
            .trim()
        ) {
          return;
        }

        event.stopPropagation();
        selectTarget(target);
      }}
      onClick={clearSelection}
    >
      <div className="document-detail-page">
        <div className="document-toolbar">
          <Link to="/documents" className="back-link">
            <FaArrowLeft /> Documents
          </Link>
          <h1>{documentData.document.title}</h1>
        </div>

        <div className="document-content">
          <div className="document-reading-surface" ref={readingSurfaceRef}>
            {sentences.map((sentence, index) => {
              const visibleSentenceExplanations =
                documentData.document.explanations.items.filter(
                  (explanation) =>
                    explanation.status === ExplanationStatus.Completed &&
                    explanation.isVisible &&
                    rangesAreEqual(sentence, explanation),
                );
              const isSelectedSentence =
                selectedTarget && rangesAreEqual(sentence, selectedTarget);
              const previousSentenceEndOffset =
                index === 0 ? 0 : sentences[index - 1].endOffset;
              const sentenceAndExplanations = (
                <>
                  <span
                    className={`document-sentence${
                      selectedTarget && rangesOverlap(sentence, selectedTarget)
                        ? " has-selected-text"
                        : ""
                    }${isSelectedSentence ? " is-selected" : ""}${
                      previewTarget &&
                      previewTarget.startOffset <= sentence.startOffset &&
                      previewTarget.endOffset >= sentence.endOffset
                        ? " is-previewed"
                        : ""
                    }`}
                    data-document-start-offset={sentence.startOffset}
                    onClick={(event) => {
                      event.stopPropagation();
                      selectTarget(sentence);
                    }}
                  >
                    {sentence.text}
                  </span>
                  {visibleSentenceExplanations.length > 0 && (
                    <div className="inline-explanations">
                      {visibleSentenceExplanations.map((explanation) => (
                        <article
                          className="explanation-box"
                          data-inline-explanation-id={explanation.id}
                          key={explanation.id}
                          onClick={(event) => event.stopPropagation()}
                          onMouseEnter={() =>
                            previewExplanationTarget(explanation)
                          }
                          onMouseLeave={() => setPreviewTarget(null)}
                        >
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
                        </article>
                      ))}
                    </div>
                  )}
                </>
              );

              return (
                <Fragment key={sentence.startOffset}>
                  {previousSentenceEndOffset < sentence.startOffset && (
                    <span
                      data-document-start-offset={previousSentenceEndOffset}
                    >
                      {contentCodePoints
                        .slice(previousSentenceEndOffset, sentence.startOffset)
                        .join("")}
                    </span>
                  )}
                  {visibleSentenceExplanations.length > 0 ? (
                    <div className="sentence-with-visible-explanations">
                      {sentenceAndExplanations}
                    </div>
                  ) : (
                    sentenceAndExplanations
                  )}
                </Fragment>
              );
            })}
          </div>
        </div>
      </div>
      {selectedTarget && (
        <div
          className="sentence-explanation-panel"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="active-selection-generation">
            <span className="active-selection-actions">
              <button
                type="button"
                className="explain-button sentence-generate-button-primary"
                onClick={() => generateExplanation(selectedTarget)}
                disabled={
                  isGenerationPending || exactPromptExplanations.length > 0
                }
                title={isGenerationPending ? "Generating..." : "Generate"}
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
                onClick={() => setIsPromptMenuOpen((current) => !current)}
              >
                <span className="sentence-generate-button-toggle-label">
                  {selectedPrompt.title}
                </span>
                <span>▾</span>
              </button>
            </span>
            <button
              type="button"
              className="reader-action-button"
              onClick={() => {
                setIsPromptMenuOpen(false);
                setDrawer({ view: "new" });
              }}
            >
              Ask
            </button>
            {isPromptMenuOpen && (
              <span className="sentence-prompt-menu">
                {promptsData.prompts.items.map((prompt) => (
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
          </div>
          {(matchingExplanations.length > 0 || matchingThreads.length > 0) && (
            <>
              <div className="sentence-explanation-panel-content">
                {matchingExplanations.map((explanation) => {
                  const isLong = isLongExplanation(explanation);

                  return (
                    <article
                      key={explanation.id}
                      className="sentence-explanation-card"
                      data-panel-explanation-id={explanation.id}
                      onClick={() => selectTarget(explanation)}
                      onMouseEnter={() => previewExplanationTarget(explanation)}
                      onMouseLeave={() => setPreviewTarget(null)}
                    >
                      <span className="explanation-prompt-chip">
                        {explanation.prompt.title}
                      </span>
                      {explanation.status === ExplanationStatus.Generating && (
                        <span className="sentence-explanation-card-content">
                          Generating explanation…
                        </span>
                      )}
                      {explanation.status === ExplanationStatus.Failed && (
                        <span className="sentence-explanation-card-content">
                          Failed to generate explanation.
                        </span>
                      )}
                      {explanation.content && (
                        <span className="sentence-explanation-card-content">
                          {isLong &&
                          explanation.content.__typename !==
                            "InlineAnnotationsResult" ? (
                            <span className="sentence-explanation-summary">
                              {getExplanationPreviewText(explanation.content)}
                            </span>
                          ) : explanation.content.__typename ===
                            "InlineAnnotationsResult" ? (
                            <span className="sentence-explanation-preview-line">
                              {explanation.content.segments.map(
                                (segment, index) => (
                                  <AnnotatedText
                                    key={index}
                                    text={segment.text}
                                    reading={segment.reading}
                                  />
                                ),
                              )}
                            </span>
                          ) : explanation.content.__typename ===
                            "PlainExplanationResult" ? (
                            <>
                              <span className="sentence-explanation-preview-line">
                                {explanation.content.translation}
                              </span>
                              {explanation.content.note && (
                                <span className="sentence-explanation-preview-note">
                                  {explanation.content.note}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="sentence-explanation-preview-breakdown">
                              {explanation.content.entries.map(
                                (entry, index) => (
                                  <span
                                    className="sentence-explanation-preview-breakdown-entry"
                                    key={index}
                                  >
                                    <span className="sentence-explanation-preview-breakdown-source">
                                      <AnnotatedText
                                        text={entry.sourceText}
                                        reading={entry.reading}
                                      />
                                    </span>
                                    <span className="sentence-explanation-preview-breakdown-explanation">
                                      {entry.explanation}
                                    </span>
                                  </span>
                                ),
                              )}
                            </span>
                          )}
                        </span>
                      )}
                      <span className="sentence-explanation-card-actions">
                        {explanation.content &&
                          sentences.some((sentence) =>
                            rangesAreEqual(sentence, explanation),
                          ) && (
                            <label
                              className="explanation-inline-toggle"
                              onClick={(event) => event.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={explanation.isVisible}
                                onChange={(event) =>
                                  updateExplanationVisibility(
                                    explanation.id,
                                    event.target.checked,
                                  )
                                }
                              />
                              Show inline
                            </label>
                          )}
                        {isLong && (
                          <button
                            type="button"
                            className="reader-action-button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setDrawer({
                                view: "explanation",
                                id: explanation.id,
                              });
                            }}
                          >
                            Read more
                          </button>
                        )}
                        {explanation.status === ExplanationStatus.Failed && (
                          <button
                            type="button"
                            className="retry-button"
                            onClick={(event) => {
                              event.stopPropagation();
                              void retryExplanation({
                                variables: { id: explanation.id },
                              });
                            }}
                          >
                            Retry
                          </button>
                        )}
                        <button
                          type="button"
                          className="reader-action-button explanation-delete-button"
                          onClick={(event) => {
                            event.stopPropagation();
                            void deleteExplanation({
                              variables: { id: explanation.id },
                              refetchQueries: [
                                {
                                  query: GetDocumentDocument,
                                  variables: { id },
                                },
                              ],
                            });
                          }}
                        >
                          Delete
                        </button>
                      </span>
                    </article>
                  );
                })}
                {matchingThreads.map((thread) => (
                  <button
                    key={thread.id}
                    type="button"
                    className="sentence-explanation-card question-thread-entry"
                    onClick={() => setDrawer({ view: "thread", id: thread.id })}
                  >
                    <span>{thread.firstQuestion}</span>
                    {thread.firstAnswerPreview && (
                      <span className="question-thread-preview">
                        {thread.firstAnswerPreview}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="reader-action-button sentence-explanation-panel-close"
                onClick={clearSelection}
              >
                Close
              </button>
            </>
          )}
        </div>
      )}
      {drawerView && (
        <div
          className="explanation-drawer-overlay"
          onClick={(event) => {
            event.stopPropagation();
            closeDrawer();
          }}
        >
          <aside
            className="explanation-drawer"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="explanation-drawer-header">
              <div className="explanation-drawer-title-block">
                <h2>{drawerView.title}</h2>
              </div>
              <button
                type="button"
                className="reader-action-button"
                onClick={closeDrawer}
              >
                Close
              </button>
            </header>
            <div className="explanation-drawer-content">
              {drawerView.content}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

function QuestionDrawerContent({
  documentId,
  drawer,
  selectedText,
  onThreadCreated,
  close,
}: {
  documentId: string;
  drawer:
    | { view: "new"; startOffset: number; endOffset: number }
    | { view: "thread"; id: string };
  selectedText: string | undefined;
  onThreadCreated: (id: string) => void;
  close: () => void;
}): JSX.Element {
  const { data, error, startPolling, stopPolling } = useQuery(
    GetQuestionThreadDocument,
    drawer.view === "thread"
      ? { variables: { id: drawer.id }, fetchPolicy: "cache-and-network" }
      : skipToken,
  );
  const documentQuery = {
    query: GetDocumentDocument,
    variables: { id: documentId },
  };
  const [start, startResult] = useMutation(StartQuestionThreadDocument, {
    refetchQueries: [documentQuery],
  });
  const [append, appendResult] = useMutation(AppendQuestionTurnDocument, {
    refetchQueries: [GetQuestionThreadDocument],
    awaitRefetchQueries: true,
  });
  const [retry, retryResult] = useMutation(RetryQuestionTurnDocument, {
    refetchQueries: [GetQuestionThreadDocument, documentQuery],
    awaitRefetchQueries: true,
  });
  const [remove, removeResult] = useMutation(DeleteQuestionThreadDocument, {
    refetchQueries: [documentQuery],
    awaitRefetchQueries: true,
  });
  const [question, setQuestion] = useState("");
  const [actionError, setActionError] = useState<string>();
  const thread = drawer.view === "thread" ? data?.questionThread : undefined;
  const isBusy = [startResult, appendResult, retryResult, removeResult].some(
    (result) => result.loading,
  );
  const isGenerating = thread?.turns.some(
    (turn) => turn.status === QuestionTurnStatus.Generating,
  );
  useEffect(() => {
    if (!isGenerating) return;
    startPolling(2000);
    return stopPolling;
  }, [isGenerating, startPolling, stopPolling]);
  const canSubmit = !isBusy && !isGenerating && question.trim().length > 0;

  if (drawer.view === "thread" && !thread) {
    return <p>{error || data ? "Could not load this thread." : "Loading…"}</p>;
  }

  return (
    <div className="question-thread">
      <blockquote>{thread?.selectedText ?? selectedText}</blockquote>
      {thread?.turns.map((turn) => (
        <section key={turn.id}>
          <h3>{turn.question}</h3>
          {turn.answerHtml && (
            <div
              className="question-answer"
              dangerouslySetInnerHTML={{ __html: turn.answerHtml }}
            />
          )}
          {turn.status === QuestionTurnStatus.Generating && (
            <p className="question-answer-pending">
              <span className="sentence-generate-spinner" />
              Generating answer…
            </p>
          )}
          {turn.status === QuestionTurnStatus.Failed && (
            <>
              <p>Could not generate an answer.</p>
              <button
                className="reader-action-button"
                type="button"
                disabled={isBusy || isGenerating}
                onClick={() => {
                  setActionError(undefined);
                  void retry({
                    variables: { id: thread.id, turnId: turn.id },
                  }).catch(() =>
                    setActionError("Could not retry the question."),
                  );
                }}
              >
                Retry
              </button>
            </>
          )}
        </section>
      ))}
      <form
        className="question-composer"
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSubmit) return;

          setActionError(undefined);
          const onError = () =>
            setActionError("Could not submit the question.");
          if (drawer.view === "new") {
            void start({
              variables: {
                documentId,
                startOffset: drawer.startOffset,
                endOffset: drawer.endOffset,
                question,
              },
            }).then(({ data }) => {
              if (data) onThreadCreated(data.startQuestionThread);
            }, onError);
          } else {
            void append({ variables: { id: drawer.id, question } }).then(() => {
              setQuestion("");
            }, onError);
          }
        }}
      >
        <textarea
          placeholder="Your question"
          aria-label="Your question"
          autoFocus={drawer.view === "new"}
          maxLength={1000}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;

            event.preventDefault();
            const field = event.currentTarget;
            if (event.altKey) {
              const { selectionStart, selectionEnd, value, maxLength } = field;
              if (value.length - (selectionEnd - selectionStart) < maxLength) {
                field.setRangeText("\n", selectionStart, selectionEnd, "end");
                setQuestion(field.value);
              }
            } else {
              field.form?.requestSubmit();
            }
          }}
          disabled={isBusy}
          rows={3}
        />
        <button type="submit" aria-label="Ask" disabled={!canSubmit}>
          <FaArrowUp />
        </button>
      </form>
      {actionError && <p>{actionError}</p>}
      {thread && (
        <div className="question-thread-footer">
          <button
            className="reader-action-button explanation-delete-button"
            type="button"
            disabled={isBusy}
            onClick={() => {
              setActionError(undefined);
              void remove({ variables: { id: thread.id } }).then(
                () => {
                  close();
                },
                () => setActionError("Could not delete the thread."),
              );
            }}
          >
            Delete thread
          </button>
        </div>
      )}
    </div>
  );
}

export default DocumentDetail;
