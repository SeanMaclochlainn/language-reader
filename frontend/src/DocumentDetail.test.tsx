import { MockedProvider } from "@apollo/client/testing/react";
import type { MockLink } from "@apollo/client/testing";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import DocumentDetail, { TRANSLATE_PROMPT_ID } from "./DocumentDetail";
import {
  AppendQuestionTurnDocument,
  ExplanationStatus,
  ExplanationType,
  DeleteExplanationDocument,
  ExplainSelectionDocument,
  GetDocumentDocument,
  GetPromptsDocument,
  GetQuestionThreadDocument,
  QuestionTurnStatus,
  RetryExplanationDocument,
  SetExplanationVisibilityDocument,
  StartQuestionThreadDocument,
  type GetDocumentQuery,
  type GetPromptsQuery,
} from "./generated/graphql";
import { formatHtmlForAssertion } from "./testUtils";

type Explanation =
  GetDocumentQuery["document"]["explanations"]["items"][number];
type ExplanationContent = NonNullable<Explanation["content"]>;
type Prompt = GetPromptsQuery["prompts"]["items"][number];

const documentId = "c2a14641-b5f8-4f74-ab30-278b3a206178";

const createPrompt = (overrides: Partial<Prompt> = {}): Prompt => ({
  __typename: "Prompt",
  id: TRANSLATE_PROMPT_ID,
  title: "Test Prompt",
  explanationType: ExplanationType.BreakdownExplanation,
  ...overrides,
});

const createGetPromptsData = (items: Prompt[]): GetPromptsQuery => ({
  prompts: {
    __typename: "PromptList",
    items,
  },
});

const createPlainExplanationContent = (
  note = "Short note.",
): ExplanationContent => ({
  __typename: "PlainExplanationResult",
  translation: "This is a short translation.",
  note,
});

const createExplanation = (
  overrides: Partial<Explanation> = {},
): Explanation => ({
  __typename: "Explanation",
  id: "0b7ef975-9024-4fbd-8f08-074cdc8759ad",
  content: {
    __typename: "BreakdownExplanationResult",
    entries: [
      {
        __typename: "BreakdownExplanationEntry",
        sourceText: "言葉",
        reading: "ことば",
        explanation: "This is the completed explanation",
      },
    ],
  },
  startOffset: 0,
  endOffset: 6,
  status: ExplanationStatus.Completed,
  isVisible: false,
  prompt: createPrompt(),
  ...overrides,
});

const createGetDocumentData = (
  content: string,
  explanations: Explanation[] = [],
): GetDocumentQuery => ({
  document: {
    __typename: "Document",
    id: documentId,
    title: "Test Document",
    content,
    questionThreads: [],
    explanations: {
      __typename: "ExplanationList",
      items: explanations,
    },
  },
});

const createGetDocumentMock = (
  data: GetDocumentQuery,
  delay?: number,
): MockLink.MockedResponse => ({
  request: {
    query: GetDocumentDocument,
    variables: { id: data.document.id },
  },
  result: { data },
  ...(delay === undefined ? {} : { delay }),
});

const renderDocumentDetail = ({
  document,
  prompts,
  documentDelay,
  promptsDelay,
  mocks = [],
}: {
  document: GetDocumentQuery;
  prompts: GetPromptsQuery;
  documentDelay?: number;
  promptsDelay?: number;
  mocks?: MockLink.MockedResponse[];
}) =>
  render(
    <MockedProvider
      mockLinkDefaultOptions={{ delay: 0 }}
      mocks={[
        createGetDocumentMock(document, documentDelay),
        {
          request: {
            query: GetPromptsDocument,
            variables: {},
          },
          result: { data: prompts },
          ...(promptsDelay === undefined ? {} : { delay: promptsDelay }),
        },
        ...mocks,
      ]}
    >
      <MemoryRouter initialEntries={[`/d/${document.document.id}`]}>
        <Routes>
          <Route path="/d/:id" element={<DocumentDetail />} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>,
  );

const getPromptToggle = (title: string): HTMLButtonElement => {
  const button = screen.getByText(title).closest("button");
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`No prompt toggle button found for ${title}`);
  }
  return button;
};

afterEach(() => {
  vi.useRealTimers();
  window.getSelection()!.removeAllRanges();
});

describe("DocumentDetail", () => {
  test('shows "Loading…" when prompts are being loaded', () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1"),
      prompts: createGetPromptsData([createPrompt()]),
      promptsDelay: Infinity,
    });

    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  test('shows "Loading…" when the document is being loaded', () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1"),
      prompts: createGetPromptsData([createPrompt()]),
      documentDelay: Infinity,
    });

    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  test("shows a generate button only for the active sentence", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1\nLine 2"),
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");

    expect(
      screen.queryByRole("button", { name: "Generate" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByText("Line 1"));

    expect(screen.getAllByRole("button", { name: "Generate" })).toHaveLength(1);

    await user.click(screen.getByText("Line 2"));

    expect(screen.getAllByRole("button", { name: "Generate" })).toHaveLength(1);
  });

  test("moves the active selection when another sentence is clicked", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1\nLine 2"),
    });
    const user = userEvent.setup();
    const firstSentence = await screen.findByText("Line 1");
    const secondSentence = screen.getByText("Line 2");

    await user.click(firstSentence);

    expect(firstSentence).toHaveClass("has-selected-text");
    expect(firstSentence).toHaveClass("is-selected");
    expect(secondSentence).not.toHaveClass("has-selected-text");
    expect(secondSentence).not.toHaveClass("is-selected");

    await user.click(secondSentence);

    expect(firstSentence).not.toHaveClass("has-selected-text");
    expect(firstSentence).not.toHaveClass("is-selected");
    expect(secondSentence).toHaveClass("has-selected-text");
    expect(secondSentence).toHaveClass("is-selected");
  });

  test('defaults to the "Translate" prompt', async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1"),
      prompts: createGetPromptsData([
        createPrompt({ id: "romaji-prompt", title: "Add romaji" }),
        createPrompt({
          id: TRANSLATE_PROMPT_ID,
          title: "Translate",
          explanationType: ExplanationType.PlainExplanation,
        }),
      ]),
    });
    const user = userEvent.setup();

    await user.click(await screen.findByText("Line 1"));

    expect(getPromptToggle("Translate")).toBeInTheDocument();
  });

  test("shows the explanation generated with the selected prompt", async () => {
    const initialDocument = createGetDocumentData("Line 1");
    const refetchedDocument = createGetDocumentData("Line 1", [
      createExplanation({
        content: {
          __typename: "PlainExplanationResult",
          translation: "Prompt Two generated this explanation.",
          note: null,
        },
        prompt: createPrompt({
          id: "prompt-2",
          title: "Prompt Two",
          explanationType: ExplanationType.PlainExplanation,
        }),
      }),
    ]);

    renderDocumentDetail({
      document: initialDocument,
      prompts: createGetPromptsData([
        createPrompt({ id: TRANSLATE_PROMPT_ID, title: "Prompt One" }),
        createPrompt({
          id: "prompt-2",
          title: "Prompt Two",
          explanationType: ExplanationType.PlainExplanation,
        }),
      ]),
      mocks: [
        {
          request: {
            query: ExplainSelectionDocument,
            variables: {
              documentId,
              startOffset: 0,
              endOffset: 6,
              promptId: "prompt-2",
            },
          },
          result: { data: { explainSelection: true } },
        },
        createGetDocumentMock(refetchedDocument),
      ],
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");
    await user.click(screen.getByText("Line 1"));
    await user.click(getPromptToggle("Prompt One"));
    await user.click(getPromptToggle("Prompt Two"));
    await user.click(screen.getByRole("button", { name: "Generate" }));

    await waitFor(() =>
      expect(
        document.querySelector(".sentence-explanation-panel")?.textContent,
      ).toContain("Prompt Two generated this explanation."),
    );
  });

  test("closes the prompt menu when clicking away", async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1"),
      prompts: createGetPromptsData([
        createPrompt({ id: TRANSLATE_PROMPT_ID, title: "Prompt One" }),
        createPrompt({ id: "prompt-2", title: "Prompt Two" }),
      ]),
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");
    await user.click(screen.getByText("Line 1"));
    await user.click(getPromptToggle("Prompt One"));

    expect(screen.getByText("Prompt Two")).toBeInTheDocument();

    await user.click(screen.getByRole("heading", { name: "Test Document" }));

    expect(screen.queryByText("Prompt Two")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Generate" }),
    ).not.toBeInTheDocument();
  });

  test("generates an explanation for selected text", async () => {
    const documentData = createGetDocumentData("I like cats.");
    let explainSelectionWasRequested = false;

    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: documentData,
      mocks: [
        {
          request: {
            query: ExplainSelectionDocument,
            variables: {
              documentId,
              startOffset: 2,
              endOffset: 6,
              promptId: TRANSLATE_PROMPT_ID,
            },
          },
          result: () => {
            explainSelectionWasRequested = true;
            return { data: { explainSelection: true } };
          },
        },
        createGetDocumentMock(documentData),
      ],
    });
    const sentence = await screen.findByText("I like cats.");
    window
      .getSelection()!
      .setBaseAndExtent(sentence.firstChild!, 2, sentence.firstChild!, 6);
    fireEvent.click(sentence);
    expect(window.getSelection()!.toString()).toBe("like");
    const generateButton = screen.getByRole("button", { name: "Generate" });
    fireEvent.pointerDown(generateButton);
    expect(window.getSelection()!.toString()).toBe("like");
    fireEvent.click(generateButton);

    await waitFor(() => expect(explainSelectionWasRequested).toBe(true));
  });

  test("starts a thread from selected text", async () => {
    const document = createGetDocumentData("I like cats.");
    const threadId = "thread-1";
    const question = "What does this verb mean?";

    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document,
      mocks: [
        {
          request: {
            query: StartQuestionThreadDocument,
            variables: { documentId, startOffset: 2, endOffset: 6, question },
          },
          result: { data: { startQuestionThread: threadId } },
        },
        createGetDocumentMock(document),
        {
          request: {
            query: GetQuestionThreadDocument,
            variables: { id: threadId },
          },
          result: {
            data: {
              questionThread: {
                id: threadId,
                selectedText: "like",
                turns: [
                  {
                    id: "turn-1",
                    question,
                    answerHtml: "<p>It means to enjoy something.</p>",
                    status: QuestionTurnStatus.Completed,
                  },
                ],
              },
            },
          },
        },
      ],
    });

    const user = userEvent.setup();
    const sentence = await screen.findByText("I like cats.");
    window
      .getSelection()!
      .setBaseAndExtent(sentence.firstChild!, 2, sentence.firstChild!, 6);
    fireEvent.click(sentence);

    await user.click(screen.getByRole("button", { name: "Ask" }));
    const drawer = within(screen.getByRole("complementary"));
    expect(
      drawer.getByText("like", { selector: "blockquote" }),
    ).toBeInTheDocument();
    await user.type(
      drawer.getByRole("textbox", { name: "Your question" }),
      question,
    );
    await user.click(drawer.getByRole("button", { name: "Ask" }));

    expect(
      await screen.findByText("It means to enjoy something."),
    ).toBeInTheDocument();
  });

  test("refreshes a first answer preview without opening the thread drawer", async () => {
    vi.useFakeTimers();
    const document = createGetDocumentData("I like cats.").document;
    const thread: GetDocumentQuery["document"]["questionThreads"][number] = {
      __typename: "QuestionThreadSummary",
      id: "thread-1",
      startOffset: 0,
      endOffset: 12,
      firstQuestion: "What does this mean?",
      firstTurnStatus: QuestionTurnStatus.Generating,
      firstAnswerPreview: null,
    };
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: { document: { ...document, questionThreads: [thread] } },
      mocks: [
        createGetDocumentMock({
          document: {
            ...document,
            questionThreads: [
              {
                ...thread,
                firstTurnStatus: QuestionTurnStatus.Completed,
                firstAnswerPreview: "It means to enjoy something.",
              },
            ],
          },
        }),
      ],
    });

    await act(() => vi.runOnlyPendingTimersAsync());
    fireEvent.click(screen.getByText("I like cats."));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
      await vi.advanceTimersToNextTimerAsync();
    });
    expect(
      screen.getByText("It means to enjoy something."),
    ).toBeInTheDocument();
  });

  test("polls the open thread after adding a follow-up", async () => {
    vi.useFakeTimers();
    const followUp = "Can you give an example?";
    const document = createGetDocumentData("I like cats.");
    const threadId = "thread-1";
    const firstTurn = {
      id: "turn-1",
      question: "What does this mean?",
      answerHtml: "<p>It means to enjoy something.</p>",
      status: QuestionTurnStatus.Completed,
    };
    const thread = {
      id: threadId,
      selectedText: "I like cats.",
      turns: [firstTurn],
    };
    const query = {
      query: GetQuestionThreadDocument,
      variables: { id: threadId },
    };

    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: {
        document: {
          ...document.document,
          questionThreads: [
            {
              __typename: "QuestionThreadSummary",
              id: threadId,
              startOffset: 0,
              endOffset: 12,
              firstQuestion: firstTurn.question,
              firstTurnStatus: firstTurn.status,
              firstAnswerPreview: "It means to enjoy something.",
            },
          ],
        },
      },
      mocks: [
        {
          request: query,
          result: { data: { questionThread: thread } },
        },
        {
          request: {
            query: AppendQuestionTurnDocument,
            variables: { id: threadId, question: followUp },
          },
          result: { data: { appendQuestionTurn: true } },
        },
        ...[QuestionTurnStatus.Generating, QuestionTurnStatus.Completed].map(
          (status) => ({
            request: query,
            result: {
              data: {
                questionThread: {
                  ...thread,
                  turns: [
                    firstTurn,
                    {
                      id: "turn-2",
                      question: followUp,
                      answerHtml:
                        status === QuestionTurnStatus.Completed
                          ? "<p>I like reading.</p>"
                          : null,
                      status,
                    },
                  ],
                },
              },
            },
          }),
        ),
      ],
    });

    await act(() => vi.advanceTimersByTimeAsync(10));
    fireEvent.click(screen.getByText("I like cats."));
    fireEvent.click(
      screen.getByRole("button", {
        name: /^What does this mean\?/,
      }),
    );
    const drawer = within(screen.getByRole("complementary"));
    await act(() => vi.advanceTimersByTimeAsync(10));
    fireEvent.change(drawer.getByRole("textbox", { name: "Your question" }), {
      target: { value: followUp },
    });
    fireEvent.click(drawer.getByRole("button", { name: "Ask" }));

    await act(() => vi.advanceTimersByTimeAsync(10));
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(drawer.getByText("I like reading.")).toBeInTheDocument();
  });

  test("ignores a selection extending outside the reading area", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("I like cats."),
    });

    const sentence = await screen.findByText("I like cats.");
    window
      .getSelection()!
      .setBaseAndExtent(
        screen.getByRole("heading").firstChild!,
        0,
        sentence.firstChild!,
        6,
      );

    fireEvent.click(document.querySelector(".document-detail-shell")!);

    expect(
      document.querySelector(".sentence-explanation-panel"),
    ).not.toBeInTheDocument();
    expect(window.getSelection()!.isCollapsed).toBe(false);
  });

  test("clears browser selection and closes the panel when clicking blank reading space", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("A sentence."),
    });

    const sentence = await screen.findByText("A sentence.", {
      selector: ".document-sentence",
    });
    const selection = window.getSelection()!;
    selection.setBaseAndExtent(
      sentence.firstChild!,
      0,
      sentence.firstChild!,
      11,
    );
    fireEvent.click(sentence);

    expect(
      document.querySelector(".sentence-explanation-panel"),
    ).toBeInTheDocument();

    const readingSurface = document.querySelector(".document-reading-surface")!;
    fireEvent.pointerDown(readingSurface);
    fireEvent.click(readingSurface);

    expect(selection.isCollapsed).toBe(true);
    expect(
      document.querySelector(".sentence-explanation-panel"),
    ).not.toBeInTheDocument();
  });

  test("selects Unicode text dragged from right to left", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("A😀B。"),
    });

    const sentence = await screen.findByText("A😀B。");
    const text = sentence.firstChild!;
    const selection = window.getSelection()!;
    selection.collapse(text, 4);
    selection.extend(text, 1);

    fireEvent.click(sentence);

    expect(
      document.querySelector(".sentence-explanation-panel"),
    ).toBeInTheDocument();
    expect(sentence.firstChild).toBe(text);
    expect(selection.toString()).toBe("😀B");
  });

  test("shows exact explanations before overlapping explanations for a clicked sentence", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("First. Second.", [
        createExplanation({
          id: "overlapping",
          startOffset: 0,
          endOffset: 14,
        }),
        createExplanation({
          id: "exact",
          startOffset: 0,
          endOffset: 6,
        }),
      ]),
    });
    await userEvent.setup().click(
      await screen.findByText("First.", {
        selector: ".document-sentence",
      }),
    );

    expect(
      Array.from(
        document.querySelectorAll("[data-panel-explanation-id]"),
        (card) => card.getAttribute("data-panel-explanation-id"),
      ),
    ).toEqual(["exact", "overlapping"]);
  });

  test("selects text across a line break without highlighting the empty line", async () => {
    let explainSelectionWasRequested = false;
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("One.\nTwo."),
      mocks: [
        {
          request: {
            query: ExplainSelectionDocument,
            variables: {
              documentId,
              startOffset: 2,
              endOffset: 8,
              promptId: TRANSLATE_PROMPT_ID,
            },
          },
          result: () => {
            explainSelectionWasRequested = true;
            return { data: { explainSelection: true } };
          },
        },
        createGetDocumentMock(createGetDocumentData("One.\nTwo.")),
      ],
    });

    const sentences = await screen.findAllByText(/One\.|Two\./, {
      selector: ".document-sentence",
    });
    window
      .getSelection()!
      .setBaseAndExtent(
        sentences[0].firstChild!,
        2,
        sentences[1].firstChild!,
        3,
      );

    fireEvent.click(document.querySelector(".document-reading-surface")!);

    expect(window.getSelection()!.toString()).toBe("e.\nTwo");
    expect(
      document.querySelector(".document-reading-surface")?.textContent,
    ).toBe("One.\nTwo.");

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Generate" }));
    await waitFor(() => expect(explainSelectionWasRequested).toBe(true));
  });

  test("renders a visible sentence explanation inline", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("One. Two.", [
        createExplanation({
          id: "explanation",
          content: createPlainExplanationContent(),
          startOffset: 4,
          endOffset: 9,
          isVisible: true,
          prompt: createPrompt({
            explanationType: ExplanationType.PlainExplanation,
          }),
        }),
      ]),
    });

    const sentence = await screen.findByText("Two.", {
      selector: ".document-sentence",
    });

    expect(formatHtmlForAssertion(sentence.nextElementSibling!)).toBe(
      `
<div class="inline-explanations">
  <article class="explanation-box" data-inline-explanation-id="explanation">
    <div class="explanation-content" data-explanation-uuid="explanation">
      <p class="plain-explanation-translation">This is a short translation.</p>
      <p class="plain-explanation-note">Short note.</p>
    </div>
  </article>
</div>
`.trim(),
    );
  });

  test("keeps the contextual panel open when clicking a visible explanation", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1", [
        createExplanation({ isVisible: true }),
      ]),
    });

    const explanationText = await screen.findByText(
      "This is the completed explanation",
    );
    fireEvent.click(screen.getByText("Line 1"));

    expect(
      document.querySelector(".sentence-explanation-panel"),
    ).toBeInTheDocument();

    fireEvent.click(explanationText);
    expect(
      document.querySelector(".sentence-explanation-panel"),
    ).toBeInTheDocument();
  });

  test("does not open the contextual panel when selecting explanation text", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1", [
        createExplanation({ isVisible: true }),
      ]),
    });

    const explanationText = await screen.findByText(
      "This is the completed explanation",
    );
    window
      .getSelection()!
      .setBaseAndExtent(
        explanationText.firstChild!,
        0,
        explanationText.firstChild!,
        4,
      );
    fireEvent.click(explanationText);

    expect(
      document.querySelector(".sentence-explanation-panel"),
    ).not.toBeInTheDocument();
  });

  test("does not offer inline display for a multi-sentence explanation", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("One.\nTwo.", [
        createExplanation({
          id: "multi-sentence-explanation",
          startOffset: 0,
          endOffset: 9,
        }),
      ]),
    });

    const firstSentence = await screen.findByText("One.", {
      selector: ".document-sentence",
    });

    await userEvent.setup().click(firstSentence);
    expect(
      document.querySelector(
        '[data-panel-explanation-id="multi-sentence-explanation"]',
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: "Show inline" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  test("previews the complete range of a multi-sentence explanation", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("One.\nTwo.", [
        createExplanation({
          id: "multi-sentence-explanation",
          startOffset: 0,
          endOffset: 9,
        }),
      ]),
    });
    const user = userEvent.setup();

    await user.click(
      await screen.findByText("One.", { selector: ".document-sentence" }),
    );
    await user.hover(
      document.querySelector<HTMLElement>(
        '[data-panel-explanation-id="multi-sentence-explanation"]',
      )!,
    );

    expect(
      Array.from(
        document.querySelectorAll(".document-sentence.is-previewed"),
        (sentence) => sentence.textContent,
      ).join(""),
    ).toBe("One.Two.");
    expect(
      document.querySelector(".document-reading-surface")?.textContent,
    ).toBe("One.\nTwo.");
  });

  test("previews the sentence for an exact shown explanation", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("One. Two.", [
        createExplanation({
          id: "exact",
          startOffset: 0,
          endOffset: 4,
          isVisible: true,
        }),
      ]),
    });
    const user = userEvent.setup();
    const sentence = await screen.findByText("One.", {
      selector: ".document-sentence",
    });
    await user.hover(
      document.querySelector<HTMLElement>(
        '[data-inline-explanation-id="exact"]',
      )!,
    );

    expect(sentence).toHaveClass("is-previewed");
  });

  test("shows only exact explanations for selected text", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("One. Two.", [
        createExplanation({
          id: "overlapping",
          startOffset: 0,
          endOffset: 4,
        }),
        createExplanation({
          id: "exact-selection",
          startOffset: 2,
          endOffset: 9,
        }),
      ]),
    });
    await screen.findByText("One.", { selector: ".document-sentence" });
    const sentences =
      document.querySelectorAll<HTMLElement>(".document-sentence");
    window
      .getSelection()!
      .setBaseAndExtent(
        sentences[0].firstChild!,
        2,
        sentences[1].firstChild!,
        5,
      );

    fireEvent.click(document.querySelector(".document-reading-surface")!);

    expect(
      Array.from(
        document.querySelectorAll("[data-panel-explanation-id]"),
        (card) => card.getAttribute("data-panel-explanation-id"),
      ),
    ).toEqual(["exact-selection"]);
  });

  test("does not preview an explanation that matches the active selection", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("One.", [
        createExplanation({ id: "exact", startOffset: 0, endOffset: 4 }),
      ]),
    });
    const user = userEvent.setup();

    await user.click(
      await screen.findByText("One.", { selector: ".document-sentence" }),
    );
    await user.hover(
      document.querySelector<HTMLElement>(
        '[data-panel-explanation-id="exact"]',
      )!,
    );

    expect(
      document.querySelector(".document-sentence.is-previewed"),
    ).not.toBeInTheDocument();
  });

  test("renders sentence-like spans bounded by punctuation and line breaks", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("あ。B!\nC?"),
    });
    const user = userEvent.setup();

    expect(await screen.findByText("あ。")).toBeInTheDocument();
    expect(screen.getByText("B!")).toBeInTheDocument();
    expect(screen.getByText("C?")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Generate" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByText("B!"));

    expect(
      screen.getByRole("button", { name: "Generate" }),
    ).toBeInTheDocument();
  });

  test("renders sentence-like spans for text containing consecutive delimiters", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Hello!!\n\nWhat?"),
    });
    const user = userEvent.setup();

    expect(await screen.findByText("Hello!")).toBeInTheDocument();
    expect(screen.getByText("!")).toBeInTheDocument();
    expect(screen.getByText("What?")).toBeInTheDocument();

    await user.click(screen.getByText("!"));

    expect(
      screen.getByRole("button", { name: "Generate" }),
    ).toBeInTheDocument();
  });

  test("When an explanation is generating, the active sentence button should display 'Generating...' and be disabled", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1", [
        createExplanation({
          content: null,
          status: ExplanationStatus.Generating,
          isVisible: false,
        }),
      ]),
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");
    await user.click(screen.getByText("Line 1"));

    expect(
      screen.getByRole("button", { name: "Generating..." }),
    ).toBeDisabled();
  });

  test("shows a spinner on the clicked Generate button before the mutation returns", async () => {
    let explainSelectionRequested = false;

    renderDocumentDetail({
      document: createGetDocumentData("Line 1"),
      prompts: createGetPromptsData([createPrompt()]),
      mocks: [
        {
          request: {
            query: ExplainSelectionDocument,
            variables: (variables) => {
              expect(variables).toEqual({
                documentId,
                startOffset: 0,
                endOffset: 6,
                promptId: TRANSLATE_PROMPT_ID,
              });
              explainSelectionRequested = true;
              return true;
            },
          },
          delay: Infinity,
        },
      ],
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");
    await user.click(screen.getByText("Line 1"));
    await user.click(screen.getByRole("button", { name: "Generate" }));

    await waitFor(() => expect(explainSelectionRequested).toBe(true));
    const generateButton = screen.getByRole("button", {
      name: "Generating...",
    });
    expect(generateButton).toBeDisabled();
    expect(
      generateButton.querySelector(".sentence-generate-spinner"),
    ).toBeInTheDocument();
  });

  test("allows Generate for other sentences while an explanation start request is in flight", async () => {
    let firstExplanationRequested = false;
    let secondExplanationRequested = false;

    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1\nLine 2"),
      mocks: [
        {
          request: {
            query: ExplainSelectionDocument,
            variables: (variables) => {
              expect(variables).toEqual({
                documentId,
                startOffset: 0,
                endOffset: 6,
                promptId: TRANSLATE_PROMPT_ID,
              });
              firstExplanationRequested = true;
              return true;
            },
          },
          delay: Infinity,
        },
        {
          request: {
            query: ExplainSelectionDocument,
            variables: (variables) => {
              expect(variables).toEqual({
                documentId,
                startOffset: 7,
                endOffset: 13,
                promptId: TRANSLATE_PROMPT_ID,
              });
              secondExplanationRequested = true;
              return true;
            },
          },
          delay: Infinity,
        },
      ],
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");
    await user.click(screen.getByText("Line 1"));
    await user.click(screen.getByRole("button", { name: "Generate" }));
    await waitFor(() => expect(firstExplanationRequested).toBe(true));
    await user.click(screen.getByText("Line 2"));
    await user.click(screen.getByRole("button", { name: "Generate" }));

    await waitFor(() => expect(secondExplanationRequested).toBe(true));
  });

  const failedExplanation = createExplanation({
    content: null,
    status: ExplanationStatus.Failed,
  });
  const retryExplanationMock = {
    request: {
      query: RetryExplanationDocument,
      variables: { id: failedExplanation.id },
    },
    result: { data: { retryExplanation: true } },
  };

  test("shows the failed explanation error and retries without clearing its selection", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1", [failedExplanation]),
      mocks: [
        retryExplanationMock,
        createGetDocumentMock(
          createGetDocumentData("Line 1", [createExplanation()]),
        ),
      ],
    });
    const user = userEvent.setup();
    await user.click(await screen.findByText("Line 1"));
    expect(
      screen.getByText("Failed to generate explanation."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(
      await screen.findByText("This is the completed explanation"),
    ).toBeInTheDocument();
  });

  test("does not poll an idle document", async () => {
    vi.useFakeTimers();
    const document = createGetDocumentData("Line 1", [createExplanation()]);
    const unexpectedPoll = vi.fn(() => ({ data: document }));
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document,
      mocks: [
        {
          request: {
            query: GetDocumentDocument,
            variables: { id: documentId },
          },
          result: unexpectedPoll,
        },
      ],
    });

    await act(() => vi.runOnlyPendingTimersAsync());
    expect(screen.getByText("Line 1")).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(4000));
    expect(unexpectedPoll).not.toHaveBeenCalled();
  });

  test("disables generation until an unused prompt is selected", async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1", [createExplanation()]),
      prompts: createGetPromptsData([
        createPrompt(),
        createPrompt({ id: "prompt-2", title: "Prompt Two" }),
      ]),
    });
    const user = userEvent.setup();

    await user.click(await screen.findByText("Line 1"));

    expect(screen.getByRole("button", { name: "Generate" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Test Prompt▾" }));
    await user.click(screen.getByRole("button", { name: "Prompt Two" }));
    expect(screen.getByRole("button", { name: "Generate" })).toBeEnabled();
  });

  test("renders a short explanation in the contextual panel", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1", [
        createExplanation({
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b2",
          content: createPlainExplanationContent(),
          prompt: createPrompt({
            id: "translate-prompt",
            title: "Translate",
            explanationType: ExplanationType.PlainExplanation,
          }),
        }),
      ]),
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1", { selector: ".document-sentence" });
    await user.click(screen.getByText("Line 1"));

    expect(
      formatHtmlForAssertion(
        document.querySelector(
          '[data-panel-explanation-id="0b7ef975-9024-4fbd-8f08-074cdc8759b2"]',
        )!,
      ),
    ).toBe(
      `
<article class="sentence-explanation-card" data-panel-explanation-id="0b7ef975-9024-4fbd-8f08-074cdc8759b2">
  <span class="explanation-prompt-chip">Translate</span>
  <span class="sentence-explanation-card-content">
    <span class="sentence-explanation-preview-line">This is a short translation.</span>
    <span class="sentence-explanation-preview-note">Short note.</span>
  </span>
  <span class="sentence-explanation-card-actions">
    <label class="explanation-inline-toggle">
      <input type="checkbox">Show inline
    </label>
    <button type="button" class="reader-action-button explanation-delete-button">Delete</button>
  </span>
</article>
`.trim(),
    );
  });

  test("deletes a hidden explanation from the contextual panel", async () => {
    const explanationId = "0b7ef975-9024-4fbd-8f08-074cdc8759b2";
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1", [
        createExplanation({ id: explanationId }),
      ]),
      mocks: [
        {
          request: {
            query: DeleteExplanationDocument,
            variables: { id: explanationId },
          },
          result: { data: { deleteExplanation: true } },
        },
        createGetDocumentMock(createGetDocumentData("Line 1")),
      ],
    });
    const user = userEvent.setup();

    await user.click(
      await screen.findByText("Line 1", { selector: ".document-sentence" }),
    );
    expect(
      document.querySelector(`[data-inline-explanation-id="${explanationId}"]`),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() =>
      expect(
        document.querySelector(
          `[data-panel-explanation-id="${explanationId}"]`,
        ),
      ).not.toBeInTheDocument(),
    );
  });

  test("does not open inline annotations in the drawer", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1", [
        createExplanation({
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b5",
          content: {
            __typename: "InlineAnnotationsResult",
            segments: Array.from({ length: 80 }, (_, index) => ({
              __typename: "AnnotatedSegment",
              text: `文${index}`,
              reading: `ぶん${index}`,
            })),
          },
          prompt: createPrompt({
            title: "Add furigana",
            explanationType: ExplanationType.FuriganaAnnotations,
          }),
        }),
      ]),
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");
    await user.click(screen.getByText("Line 1"));

    expect(screen.getByText("文0")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Read more" }),
    ).not.toBeInTheDocument();
  });

  test("closes the contextual panel when clicking the document shell outside the centered page", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1", [
        createExplanation({
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b4",
          content: createPlainExplanationContent(),
          prompt: createPrompt({
            title: "Translate",
            explanationType: ExplanationType.PlainExplanation,
          }),
        }),
      ]),
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");
    await user.click(screen.getByText("Line 1"));

    expect(
      document.querySelector(".sentence-explanation-panel"),
    ).toBeInTheDocument();

    await user.click(document.querySelector(".document-detail-shell")!);

    expect(
      document.querySelector(".sentence-explanation-panel"),
    ).not.toBeInTheDocument();
  });

  test("opens long explanations in the drawer from the contextual panel", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1", [
        createExplanation({
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b3",
          content: createPlainExplanationContent(
            "This is a deliberately long explanation note with enough detail to require the drawer. It explains nuance, context, grammar, and alternative translations so the panel should stay compact.",
          ),
          prompt: createPrompt({
            id: "translate-prompt",
            title: "Translate",
            explanationType: ExplanationType.PlainExplanation,
          }),
        }),
      ]),
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");
    await user.click(screen.getByText("Line 1"));

    expect(
      document
        .querySelector(".sentence-explanation-summary")
        ?.textContent.includes("alternative translations"),
    ).toBe(true);
    expect(
      document.querySelector(".sentence-explanation-preview-note"),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Read more" }));

    expect(
      screen.getByRole("heading", { name: "Translate" }),
    ).toBeInTheDocument();
    expect(
      document
        .querySelector(".explanation-drawer-content")
        ?.textContent.includes("alternative translations"),
    ).toBe(true);
  });

  test("keeps visible explanations shown when activating a different sentence", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1\nLine 2", [
        createExplanation({
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759af",
          isVisible: true,
          prompt: createPrompt({ title: "Explanation Prompt" }),
        }),
      ]),
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1", { selector: ".document-sentence" });

    await user.click(screen.getByText("Line 2"));

    expect(
      screen.getByText(/This is the completed explanation/),
    ).toBeInTheDocument();
  });

  test("updates explanation visibility optimistically", async () => {
    const explanationId = "0b7ef975-9024-4fbd-8f08-074cdc8759ad";

    renderDocumentDetail({
      prompts: createGetPromptsData([createPrompt()]),
      document: createGetDocumentData("Line 1", [
        createExplanation({
          id: explanationId,
          prompt: createPrompt({ title: "Explanation Prompt" }),
        }),
      ]),
      mocks: [
        {
          request: {
            query: SetExplanationVisibilityDocument,
            variables: { id: explanationId, isVisible: true },
          },
          delay: Infinity,
        },
        {
          request: {
            query: SetExplanationVisibilityDocument,
            variables: { id: explanationId, isVisible: false },
          },
          delay: Infinity,
        },
      ],
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");

    expect(
      document.querySelector(`[data-explanation-uuid="${explanationId}"]`),
    ).not.toBeInTheDocument();

    await user.click(screen.getByText("Line 1"));
    await user.click(screen.getByRole("checkbox", { name: "Show inline" }));

    await waitFor(() =>
      expect(
        document.querySelector(`[data-explanation-uuid="${explanationId}"]`),
      ).toBeInTheDocument(),
    );
    expect(screen.getByRole("checkbox", { name: "Show inline" })).toBeChecked();

    await user.click(screen.getByRole("checkbox", { name: "Show inline" }));

    await waitFor(() =>
      expect(
        document.querySelector(`[data-explanation-uuid="${explanationId}"]`),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole("checkbox", { name: "Show inline" }),
    ).not.toBeChecked();
  });
});
