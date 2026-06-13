import { InMemoryCache } from "@apollo/client";
import { MockedProvider } from "@apollo/client/testing/react";
import type { MockLink } from "@apollo/client/testing";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import DocumentDetail from "./DocumentDetail";
import {
  ExplanationStatus,
  ExplanationType,
  ExplainSelectionDocument,
  GetDocumentDocument,
  GetPromptsDocument,
  RetryExplanationDocument,
  SetExplanationVisibilityDocument,
  type GetDocumentQuery,
  type GetPromptsQuery,
} from "./generated/graphql";

type Explanation =
  GetDocumentQuery["document"]["explanations"]["items"][number];
type ExplanationContent = NonNullable<Explanation["content"]>;
type Prompt = GetPromptsQuery["prompts"]["items"][number];

const documentId = "c2a14641-b5f8-4f74-ab30-278b3a206178";
const promptId = "c4cdf8e9-bead-4cbc-97c9-acef6e29c771";

const createPrompt = (overrides: Partial<Prompt> = {}): Prompt => ({
  __typename: "Prompt",
  id: promptId,
  title: "Test Prompt",
  explanationType: ExplanationType.BreakdownExplanation,
  ...overrides,
});

const createGetPromptsData = (
  items: Prompt[] = [createPrompt()],
): GetPromptsQuery => ({
  __typename: "Query",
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
  startPosition: 1,
  endPosition: 6,
  status: ExplanationStatus.Completed,
  isVisible: false,
  prompt: createPrompt(),
  ...overrides,
});

const createGetDocumentData = (
  content = "Line 1",
  explanations: Explanation[] = [],
): GetDocumentQuery => ({
  __typename: "Query",
  document: {
    __typename: "Document",
    id: documentId,
    title: "Test Document",
    content,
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
    variables: { id: documentId },
  },
  result: { data },
  ...(delay === undefined ? {} : { delay }),
});

const renderDocumentDetail = ({
  document = createGetDocumentData(),
  prompts = createGetPromptsData(),
  documentDelay,
  promptsDelay,
  mocks = [],
}: {
  document?: GetDocumentQuery;
  prompts?: GetPromptsQuery;
  documentDelay?: number;
  promptsDelay?: number;
  mocks?: MockLink.MockedResponse[];
} = {}) =>
  render(
    <MockedProvider
      cache={new InMemoryCache()}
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
      <MemoryRouter initialEntries={[`/d/${documentId}`]}>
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

describe("DocumentDetail", () => {
  test('shows "Loading…" when prompts are being loaded', () => {
    renderDocumentDetail({ promptsDelay: Infinity });

    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  test('shows "Loading…" when the document is being loaded', () => {
    renderDocumentDetail({ documentDelay: Infinity });

    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  test("shows a generate button only for the active sentence", async () => {
    renderDocumentDetail({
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
        createPrompt({ id: "prompt-1", title: "Prompt One" }),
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
              startPosition: 1,
              endPosition: 6,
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
        document.querySelector(".sentence-explanation-popover")?.textContent,
      ).toContain("Prompt Two generated this explanation."),
    );
    expect(
      document.querySelector(".sentence-explanation-popover")?.textContent,
    ).toContain("Prompt Two");
  });

  test("closes the prompt menu when clicking away", async () => {
    renderDocumentDetail({
      prompts: createGetPromptsData([
        createPrompt({ id: "prompt-1", title: "Prompt One" }),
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

  test("generates an explanation for the selected sentence range", async () => {
    const document = createGetDocumentData("Line 1\nLine 2\nLine 3");
    let explainSelectionWasRequested = false;

    renderDocumentDetail({
      document,
      mocks: [
        {
          request: {
            query: ExplainSelectionDocument,
            variables: {
              documentId,
              startPosition: 8,
              endPosition: 13,
              promptId,
            },
          },
          result: () => {
            explainSelectionWasRequested = true;
            return { data: { explainSelection: true } };
          },
        },
        createGetDocumentMock(document),
      ],
    });
    const user = userEvent.setup();

    await screen.findByText("Line 2");
    await user.click(screen.getByText("Line 2"));
    await user.click(screen.getByRole("button", { name: "Generate" }));

    await waitFor(() => expect(explainSelectionWasRequested).toBe(true));
  });

  test("renders sentence-like spans bounded by punctuation and line breaks", async () => {
    renderDocumentDetail({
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

  test("disables Generate for other sentences while an explanation is generating", async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1\nLine 2", [
        createExplanation({
          content: null,
          status: ExplanationStatus.Generating,
          isVisible: false,
        }),
      ]),
    });
    const user = userEvent.setup();

    await screen.findByText("Line 2");
    await user.click(screen.getByText("Line 2"));

    expect(
      screen.getByRole("button", { name: "Generating..." }),
    ).toBeDisabled();
  });

  test("shows a spinner on the clicked Generate button before the mutation returns", async () => {
    let explainSelectionRequested = false;

    renderDocumentDetail({
      mocks: [
        {
          request: {
            query: ExplainSelectionDocument,
            variables: (variables) => {
              expect(variables).toEqual({
                documentId,
                startPosition: 1,
                endPosition: 6,
                promptId,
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

  test("disables Generate for other sentences while the explanation start request is in flight", async () => {
    let explainSelectionRequested = false;

    renderDocumentDetail({
      document: createGetDocumentData("Line 1\nLine 2"),
      mocks: [
        {
          request: {
            query: ExplainSelectionDocument,
            variables: (variables) => {
              expect(variables).toEqual({
                documentId,
                startPosition: 1,
                endPosition: 6,
                promptId,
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
    await user.click(screen.getByText("Line 2"));

    expect(
      screen.getByRole("button", { name: "Generating..." }),
    ).toBeDisabled();
  });

  test("displays error message and retry button for failed explanation", async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1", [
        createExplanation({
          id: "b3d8a7c1-5e2f-4d6a-9c0b-1f3e5d7a9b2c",
          content: null,
          status: ExplanationStatus.Failed,
          isVisible: false,
        }),
      ]),
    });

    expect(
      await screen.findByText("Failed to generate explanation."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  test("sends the retry mutation for a failed explanation", async () => {
    const failedExplanationId = "b3d8a7c1-5e2f-4d6a-9c0b-1f3e5d7a9b2c";
    let retryRequested = false;

    renderDocumentDetail({
      document: createGetDocumentData("Line 1", [
        createExplanation({
          id: failedExplanationId,
          content: null,
          status: ExplanationStatus.Failed,
          isVisible: false,
        }),
      ]),
      mocks: [
        {
          request: {
            query: RetryExplanationDocument,
            variables: (variables) => {
              expect(variables).toEqual({
                id: failedExplanationId,
              });
              retryRequested = true;
              return true;
            },
          },
          result: { data: { retryExplanation: true } },
        },
      ],
    });
    const user = userEvent.setup();

    await screen.findByText("Failed to generate explanation.");
    await user.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => expect(retryRequested).toBe(true));
  });

  test("activates the failed explanation sentence when retrying", async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1", [
        createExplanation({
          id: "b3d8a7c1-5e2f-4d6a-9c0b-1f3e5d7a9b2c",
          content: null,
          status: ExplanationStatus.Failed,
          isVisible: false,
        }),
      ]),
      mocks: [
        {
          request: {
            query: RetryExplanationDocument,
            variables: { id: "b3d8a7c1-5e2f-4d6a-9c0b-1f3e5d7a9b2c" },
          },
          result: { data: { retryExplanation: true } },
        },
      ],
    });
    const user = userEvent.setup();

    await screen.findByText("Failed to generate explanation.");

    expect(
      screen.queryByRole("button", { name: "Generate" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(
      screen.getByRole("button", { name: "Generate" }),
    ).toBeInTheDocument();
  });

  test("hides completed explanations on initial load and shows cards in the floating preview for the active sentence", async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1", [
        createExplanation({
          prompt: createPrompt({ title: "Test Prompt" }),
        }),
      ]),
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");

    expect(
      screen.queryByText(/This is the completed explanation/),
    ).not.toBeInTheDocument();

    await user.click(screen.getByText("Line 1"));

    expect(screen.getAllByText("Test Prompt")).toHaveLength(2);
    expect(
      document
        .querySelector(".sentence-explanation-popover")
        ?.textContent.includes("This is the completed explanation"),
    ).toBe(true);
    expect(
      screen.getByRole("button", { name: "Show in document" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate" })).not.toBeDisabled();
  });

  test("shows short explanations fully in the floating preview without a drawer action", async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1", [
        createExplanation({
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b2",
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
      screen.getByText("This is a short translation."),
    ).toBeInTheDocument();
    expect(screen.getByText("Short note.")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Read more" }),
    ).not.toBeInTheDocument();
  });

  test("does not open inline annotations in the drawer", async () => {
    renderDocumentDetail({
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

  test("closes the floating preview when clicking the document shell outside the centered page", async () => {
    renderDocumentDetail({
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
      document.querySelector(".sentence-explanation-popover"),
    ).toBeInTheDocument();

    await user.click(document.querySelector(".document-detail-shell")!);

    expect(
      document.querySelector(".sentence-explanation-popover"),
    ).not.toBeInTheDocument();
  });

  test("opens long explanations in the drawer from the floating preview", async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1", [
        createExplanation({
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b3",
          content: createPlainExplanationContent(
            "This is a deliberately long explanation note with enough detail to require the drawer. It explains nuance, context, grammar, and alternative translations so the popover should stay compact.",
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

  test("marks sentences with completed explanations even when they are hidden", async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1\nLine 2", [
        createExplanation({
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b0",
        }),
      ]),
    });

    expect(await screen.findByText("Line 1")).toHaveClass(
      "document-sentence",
      "has-explanations",
    );
    expect(screen.getByText("Line 2")).not.toHaveClass("has-explanations");
  });

  test("clears the active sentence when clicking outside the reading surface", async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1\nLine 2"),
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");
    await user.click(screen.getByText("Line 1"));

    expect(
      screen.getByRole("button", { name: "Generate" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("heading", { name: "Test Document" }));

    expect(
      screen.queryByRole("button", { name: "Generate" }),
    ).not.toBeInTheDocument();
  });

  test("keeps visible explanations shown when activating a different sentence", async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1\nLine 2", [
        createExplanation({
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759af",
          isVisible: true,
          prompt: createPrompt({ title: "Explanation Prompt" }),
        }),
      ]),
    });
    const user = userEvent.setup();

    await screen.findByText("Line 1");

    expect(screen.queryByText("Answer:")).not.toBeInTheDocument();
    expect(
      screen.getByText(/This is the completed explanation/),
    ).toBeInTheDocument();

    await user.click(screen.getByText("Line 2"));

    expect(
      screen.getByText(/This is the completed explanation/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Generate" }),
    ).toBeInTheDocument();
  });

  test("keeps a persisted visible explanation shown after the page remounts", async () => {
    const document = createGetDocumentData("Line 1", [
      createExplanation({
        id: "0b7ef975-9024-4fbd-8f08-074cdc8759ae",
        isVisible: true,
        prompt: createPrompt({ title: "Explanation Prompt" }),
      }),
    ]);

    const view = renderDocumentDetail({ document });

    expect(
      await screen.findByText(/This is the completed explanation/),
    ).toBeInTheDocument();

    view.unmount();
    renderDocumentDetail({ document });

    expect(
      await screen.findByText(/This is the completed explanation/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide" })).toBeInTheDocument();
  });

  test("updates explanation visibility optimistically", async () => {
    const explanationId = "0b7ef975-9024-4fbd-8f08-074cdc8759ad";

    renderDocumentDetail({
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
    await user.click(screen.getByRole("button", { name: "Show in document" }));

    await waitFor(() =>
      expect(
        document.querySelector(`[data-explanation-uuid="${explanationId}"]`),
      ).toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "Hide" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hide" }));

    await waitFor(() =>
      expect(
        document.querySelector(`[data-explanation-uuid="${explanationId}"]`),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: "Show in document" }),
    ).toBeInTheDocument();
  });

  test("renders the explanation wrapper with the explanation uuid", async () => {
    renderDocumentDetail({
      document: createGetDocumentData("Line 1", [
        createExplanation({
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b1",
          isVisible: true,
          prompt: createPrompt({ title: "Explanation Prompt" }),
        }),
      ]),
    });

    await screen.findByText("Line 1");

    expect(
      document.querySelector(
        '[data-explanation-uuid="0b7ef975-9024-4fbd-8f08-074cdc8759b1"]',
      ),
    ).toBeInTheDocument();
  });
});
