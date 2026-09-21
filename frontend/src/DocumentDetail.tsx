import { useParams, Link } from "react-router-dom";
import { Fragment, useRef, useState, type JSX } from "react";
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
} from "./generated/graphql";
import { AnnotatedText, ExplanationContent } from "./ExplanationContent";
import "./styles/delete-icon-button.css";
import "./styles/navigation.css";
import "./DocumentDetail.css";

type ExplanationTarget = {
  startPosition: number;
  endPosition: number;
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
        startPosition: startOffset + 1,
        endPosition: endOffset,
      });
    }
    startOffset = index + 1;
  });

  if (startOffset < codePoints.length) {
    sentences.push({
      text: codePoints.slice(startOffset).join(""),
      startPosition: startOffset + 1,
      endPosition: codePoints.length,
    });
  }

  return sentences;
};

const rangesAreEqual = (
  left: ExplanationTarget,
  right: ExplanationTarget,
): boolean =>
  left.startPosition === right.startPosition &&
  left.endPosition === right.endPosition;

const rangesOverlap = (
  left: ExplanationTarget,
  right: ExplanationTarget,
): boolean =>
  left.startPosition <= right.endPosition &&
  right.startPosition <= left.endPosition;

const getDocumentOffset = (
  sourceElement: HTMLElement,
  selectionNode: Node,
  selectionOffset: number,
): number => {
  const range = document.createRange();
  range.setStart(sourceElement, 0);
  range.setEnd(selectionNode, selectionOffset);

  return (
    Number(sourceElement.dataset.documentStartPosition) -
    1 +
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

const HighlightedSourceText = ({
  text,
  startPosition,
  selectedTarget,
  previewTarget,
}: {
  text: string;
  startPosition: number;
  selectedTarget: ExplanationTarget | null;
  previewTarget: ExplanationTarget | null;
}): JSX.Element => {
  const runs: { className: string; startPosition: number; text: string }[] = [];

  Array.from(text).forEach((character, offset) => {
    const position = startPosition + offset;
    const isSelected =
      selectedTarget &&
      selectedTarget.startPosition <= position &&
      position <= selectedTarget.endPosition;
    const isPreviewed =
      previewTarget &&
      previewTarget.startPosition <= position &&
      position <= previewTarget.endPosition;
    const className =
      isSelected || isPreviewed
        ? `document-source-text${isSelected ? " is-selected" : ""}${
            isPreviewed ? " is-previewed" : ""
          }${character === "\n" ? " is-line-break" : ""}`
        : "";

    if (runs.at(-1)?.className === className) {
      runs[runs.length - 1].text += character;
    } else {
      runs.push({ className, startPosition: position, text: character });
    }
  });

  return (
    <>
      {runs.map((run) =>
        run.className ? (
          <span className={run.className} key={run.startPosition}>
            {run.text}
          </span>
        ) : (
          <Fragment key={run.startPosition}>{run.text}</Fragment>
        ),
      )}
    </>
  );
};

const DocumentDetail = (): JSX.Element => {
  const id = useParams<{ id: string }>().id!;
  const { error: documentError, data: documentData } = useQuery(
    GetDocumentDocument,
    { pollInterval: 2000, variables: { id } },
  );
  const { error: promptsError, data: promptsData } =
    useQuery(GetPromptsDocument);
  const [explainDocument] = useMutation(ExplainSelectionDocument);
  const [deleteExplanation] = useMutation(DeleteExplanationDocument);
  const [retryExplanation] = useMutation(RetryExplanationDocument);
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
  const [drawerExplanationId, setDrawerExplanationId] = useState<string | null>(
    null,
  );
  const readingSurfaceRef = useRef<HTMLDivElement>(null);

  if (documentError) return <p>Error loading document. Please try again</p>;
  if (promptsError) return <p>Error loading prompts. Please try again</p>;
  if (!documentData || !promptsData) return <p>Loading…</p>;
  const contentCodePoints = Array.from(documentData.document.content);
  const sentences = getSentences(documentData.document.content);
  const promptId = selectedPromptId || promptsData.prompts.items[0].id;
  const selectedPrompt = promptsData.prompts.items.find(
    (prompt) => prompt.id === promptId,
  )!;
  const drawerExplanation = documentData.document.explanations.items.find(
    (explanation) => explanation.id === drawerExplanationId,
  );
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
    ? `${selectedTarget.startPosition}-${selectedTarget.endPosition}-${promptId}`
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
      startPosition: target.startPosition,
      endPosition: target.endPosition,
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
        startPosition: target.startPosition,
        endPosition: target.endPosition,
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
  const trailingTextStartPosition = (sentences.at(-1)?.endPosition ?? 0) + 1;

  return (
    <div
      className="document-detail-shell"
      onClickCapture={(event) => {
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
              "[data-document-start-position]",
            );
            if (!sourceElement) {
              throw new Error(
                "Selection endpoint has no ancestor with data-document-start-position",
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
          startPosition:
            Math.min(anchorDocumentOffset, focusDocumentOffset) + 1,
          endPosition: Math.max(anchorDocumentOffset, focusDocumentOffset),
        };
        if (
          target.startPosition > target.endPosition ||
          !contentCodePoints
            .slice(target.startPosition - 1, target.endPosition)
            .join("")
            .trim()
        ) {
          return;
        }

        event.stopPropagation();
        selectTarget(target);
        selection.removeAllRanges();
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
              const explanationsAfterSentence =
                documentData.document.explanations.items.filter(
                  (explanation) =>
                    explanation.status === ExplanationStatus.Completed &&
                    explanation.isVisible &&
                    rangesAreEqual(sentence, explanation),
                );
              const hasExplanations =
                documentData.document.explanations.items.some((explanation) =>
                  rangesOverlap(sentence, explanation),
                );
              const isSelectedSentence =
                selectedTarget && rangesAreEqual(sentence, selectedTarget);
              const gapStartPosition =
                index === 0 ? 1 : sentences[index - 1].endPosition + 1;

              return (
                <Fragment
                  key={`${sentence.startPosition}-${sentence.endPosition}`}
                >
                  {gapStartPosition < sentence.startPosition && (
                    <span
                      className="document-source-gap"
                      data-document-start-position={gapStartPosition}
                    >
                      <HighlightedSourceText
                        text={contentCodePoints
                          .slice(
                            gapStartPosition - 1,
                            sentence.startPosition - 1,
                          )
                          .join("")}
                        startPosition={gapStartPosition}
                        selectedTarget={selectedTarget}
                        previewTarget={previewTarget}
                      />
                    </span>
                  )}
                  <span
                    className={`document-sentence${
                      hasExplanations ? " has-explanations" : ""
                    }${
                      selectedTarget && rangesOverlap(sentence, selectedTarget)
                        ? " has-selected-text"
                        : ""
                    }${isSelectedSentence ? " is-selected" : ""}${
                      previewTarget &&
                      previewTarget.startPosition <= sentence.startPosition &&
                      previewTarget.endPosition >= sentence.endPosition
                        ? " is-previewed"
                        : ""
                    }${
                      explanationsAfterSentence.length > 0
                        ? " has-expanded-explanations"
                        : ""
                    }`}
                    data-document-start-position={sentence.startPosition}
                    onClick={(event) => {
                      event.stopPropagation();
                      selectTarget(sentence);
                    }}
                  >
                    <HighlightedSourceText
                      text={sentence.text}
                      startPosition={sentence.startPosition}
                      selectedTarget={selectedTarget}
                      previewTarget={previewTarget}
                    />
                  </span>
                  {explanationsAfterSentence.length > 0 && (
                    <div className="inline-explanations">
                      {explanationsAfterSentence.map((explanation) => (
                        <article
                          className="explanation-box"
                          data-inline-explanation-id={explanation.id}
                          key={explanation.id}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (window.getSelection()?.isCollapsed === false)
                              return;
                            selectTarget(explanation);
                          }}
                          onMouseEnter={() =>
                            previewExplanationTarget(explanation)
                          }
                          onMouseLeave={() => setPreviewTarget(null)}
                        >
                          <div className="explanation-box-header">
                            <p className="explanation-prompt-title">
                              {explanation.prompt.title}
                            </p>
                            <button
                              type="button"
                              className="explanation-toggle-button"
                              onClick={(event) => {
                                event.stopPropagation();
                                updateExplanationVisibility(
                                  explanation.id,
                                  false,
                                );
                              }}
                            >
                              Hide
                            </button>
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
                            type="button"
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
                            className="delete-icon-button delete-explanation-button"
                            title="Delete explanation"
                          >
                            <FaTrashAlt size={14} />
                          </button>
                        </article>
                      ))}
                    </div>
                  )}
                </Fragment>
              );
            })}
            {trailingTextStartPosition <= contentCodePoints.length && (
              <span
                className="document-source-gap"
                data-document-start-position={trailingTextStartPosition}
              >
                <HighlightedSourceText
                  text={contentCodePoints
                    .slice(trailingTextStartPosition - 1)
                    .join("")}
                  startPosition={trailingTextStartPosition}
                  selectedTarget={selectedTarget}
                  previewTarget={previewTarget}
                />
              </span>
            )}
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
          {matchingExplanations.length > 0 && (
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
                      <span className="sentence-explanation-card-header">
                        <span className="explanation-prompt-chip">
                          {explanation.prompt.title}
                        </span>
                        <span className="sentence-explanation-card-actions">
                          {isLong && (
                            <button
                              type="button"
                              className="explanation-toggle-button"
                              onClick={(event) => {
                                event.stopPropagation();
                                setDrawerExplanationId(explanation.id);
                              }}
                            >
                              Read more
                            </button>
                          )}
                          {explanation.content &&
                            sentences.some((sentence) =>
                              rangesAreEqual(sentence, explanation),
                            ) && (
                              <button
                                type="button"
                                className={
                                  explanation.isVisible
                                    ? "explanation-toggle-button"
                                    : "explain-button"
                                }
                                onClick={(event) => {
                                  event.stopPropagation();
                                  updateExplanationVisibility(
                                    explanation.id,
                                    !explanation.isVisible,
                                  );
                                }}
                              >
                                {explanation.isVisible
                                  ? "Hide"
                                  : "Show in document"}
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
                        </span>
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
                    </article>
                  );
                })}
              </div>
              <button
                type="button"
                className="explanation-toggle-button sentence-explanation-panel-close"
                onClick={clearSelection}
              >
                Close
              </button>
            </>
          )}
        </div>
      )}
      {drawerExplanation?.content && (
        <div
          className="explanation-drawer-overlay"
          onClick={(event) => {
            event.stopPropagation();
            setDrawerExplanationId(null);
          }}
        >
          <aside
            className="explanation-drawer"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="explanation-drawer-header">
              <div className="explanation-drawer-title-block">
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
