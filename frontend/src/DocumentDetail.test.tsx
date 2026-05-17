import { render, screen, waitFor } from "@testing-library/react";
import type { DocumentNode } from "@apollo/client";
import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  type OperationVariables,
} from "@apollo/client/core";
import { BrowserRouter } from "react-router-dom";
import { vi } from "vitest";
import userEvent from "@testing-library/user-event";
import DocumentDetail from "./DocumentDetail";
import { useQuery, useMutation } from "@apollo/client/react";
import {
  ExplanationStatus,
  ExplainSelectionDocument,
  GetDocumentDocument,
  GetPromptsDocument,
  ExplanationType,
  RetryExplanationDocument,
  SetExplanationVisibilityDocument,
  type Explanation,
} from "./generated/graphql";

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useParams: vi.fn(),
  };
});

vi.mock("@apollo/client/react", async () => {
  const actual = await vi.importActual("@apollo/client/react");
  return {
    ...actual,
    useQuery: vi.fn(),
    useMutation: vi.fn(),
  };
});

const { useParams } = await import("react-router-dom");
const mockUseParams = vi.mocked(useParams);

const renderDocumentDetail = () => {
  return render(
    <BrowserRouter>
      <DocumentDetail />
    </BrowserRouter>,
  );
};

const getPromptToggle = (title: string): HTMLButtonElement => {
  const button = screen.getByText(title).closest("button");
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`No prompt toggle button found for ${title}`);
  }
  return button;
};

const createUseMutationResult = (
  mutateFn: useMutation.MutationFunction<unknown, OperationVariables> = () =>
    Promise.resolve({ data: undefined }),
): useMutation.ResultTuple<unknown, OperationVariables> => [
  ((options) =>
    Promise.resolve(mutateFn(options))) as useMutation.MutationFunction<
    unknown,
    OperationVariables
  >,
  {
    loading: false,
    error: undefined,
    data: null,
    called: false,
    client: new ApolloClient({
      cache: new InMemoryCache(),
      link: ApolloLink.empty(),
    }),
    reset: vi.fn(),
  },
];

const createMockPromptsData = (
  promptId = "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
) =>
  createMockPromptsDataWithItems([
    {
      id: promptId,
      title: "Test Prompt",
      text: "Explain this document",
      explanationType: ExplanationType.BreakdownExplanation,
    },
  ]);

const createMockPromptsDataWithItems = (
  items: Array<{
    id: string;
    title: string;
    text: string;
    explanationType: ExplanationType;
  }>,
) =>
  ({
    loading: false,
    error: undefined,
    data: {
      prompts: { items },
    },
  }) as unknown as ReturnType<typeof useQuery>;

const createMockDocumentData = (
  content: string,
  explanations: Explanation[] = [],
) =>
  ({
    loading: false,
    error: undefined,
    data: {
      document: {
        id: "c2a14641-b5f8-4f74-ab30-278b3a206178",
        title: "Test Document",
        content,
        explanations: { items: explanations },
      },
    },
    refetch: vi.fn().mockResolvedValue({}),
  }) as unknown as ReturnType<typeof useQuery>;

const createMockExplanationContent = (): NonNullable<
  Explanation["content"]
> => ({
  __typename: "BreakdownExplanationResult",
  entries: [
    {
      sourceText: "言葉",
      reading: "ことば",
      explanation: "This is the completed explanation",
    },
  ],
});

const createMockPlainExplanationContent = (
  note = "Short note.",
): NonNullable<Explanation["content"]> => ({
  __typename: "PlainExplanationResult",
  translation: "This is a short translation.",
  note,
});

const createMockInlineAnnotationsContent = (): NonNullable<
  Explanation["content"]
> => ({
  __typename: "InlineAnnotationsResult",
  segments: Array.from({ length: 80 }, (_, index) => ({
    text: `文${index}`,
    reading: `ぶん${index}`,
  })),
});

function mockQueryResult(
  partial: Partial<ReturnType<typeof useQuery>>,
): ReturnType<typeof useQuery> {
  return partial as unknown as ReturnType<typeof useQuery>;
}

function setUseQueryMock(
  options: {
    document?: ReturnType<typeof useQuery>;
    prompts?: ReturnType<typeof useQuery>;
  } = {},
) {
  const defaultRes = mockQueryResult({
    loading: false,
    error: undefined,
    data: undefined,
  });
  vi.mocked(useQuery).mockImplementation((query: unknown) => {
    if (query === GetDocumentDocument) return options.document ?? defaultRes;
    if (query === GetPromptsDocument) return options.prompts ?? defaultRes;
    return defaultRes;
  });
}

describe("DocumentDetail", () => {
  beforeEach(() => {
    mockUseParams.mockReturnValue({
      id: "c2a14641-b5f8-4f74-ab30-278b3a206178",
    });

    vi.mocked(useQuery).mockReset();
    vi.mocked(useMutation).mockReset();
    setUseQueryMock();

    vi.mocked(useMutation).mockReturnValue(createUseMutationResult());
  });

  test('shows "Loading…" when prompts are being loaded', () => {
    setUseQueryMock({
      prompts: mockQueryResult({
        loading: true,
        error: undefined,
        data: undefined,
      }),
    });

    renderDocumentDetail();

    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  test('shows "Loading…" when the document is being loaded', () => {
    setUseQueryMock({
      document: mockQueryResult({
        loading: true,
        error: undefined,
        data: undefined,
      }),
    });

    renderDocumentDetail();

    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  test("shows content during polling when data already exists", () => {
    setUseQueryMock({
      document: mockQueryResult({
        loading: true,
        error: undefined,
        data: {
          document: {
            id: "c2a14641-b5f8-4f74-ab30-278b3a206178",
            title: "Test Document",
            content: "Line 1",
            explanations: { items: [] },
          },
        },
      }),
      prompts: createMockPromptsData(),
    });

    renderDocumentDetail();

    expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
    expect(screen.getByText("Line 1")).toBeInTheDocument();
  });

  test("shows a generate button only for the active sentence", async () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1\nLine 2"),
      prompts: createMockPromptsData("0d59f895-c267-46b3-8d79-7fb86e0253f1"),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

    expect(
      screen.queryByRole("button", { name: "Generate" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByText("Line 1"));

    expect(screen.getAllByRole("button", { name: "Generate" })).toHaveLength(1);

    await user.click(screen.getByText("Line 2"));

    expect(screen.getAllByRole("button", { name: "Generate" })).toHaveLength(1);
  });

  test("uses the newly selected prompt for the next Generate click", async () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1"),
      prompts: createMockPromptsDataWithItems([
        {
          id: "prompt-1",
          title: "Prompt One",
          text: "Explain this document",
          explanationType: ExplanationType.BreakdownExplanation,
        },
        {
          id: "prompt-2",
          title: "Prompt Two",
          text: "Break down words",
          explanationType: ExplanationType.BreakdownExplanation,
        },
      ]),
    });

    const mockedExplainSelection = vi.fn();
    vi.mocked(useMutation).mockReturnValue(
      createUseMutationResult(mockedExplainSelection),
    );

    const user = userEvent.setup();

    renderDocumentDetail();

    await user.click(screen.getByText("Line 1"));
    await user.click(getPromptToggle("Prompt One"));
    await user.click(getPromptToggle("Prompt Two"));
    await user.click(screen.getByRole("button", { name: "Generate" }));

    expect(mockedExplainSelection).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          documentId: "c2a14641-b5f8-4f74-ab30-278b3a206178",
          startPosition: 1,
          endPosition: 6,
          promptId: "prompt-2",
        },
      }),
    );
  });

  test("closes the prompt menu when clicking away", async () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1"),
      prompts: createMockPromptsDataWithItems([
        {
          id: "prompt-1",
          title: "Prompt One",
          text: "Explain this document",
          explanationType: ExplanationType.BreakdownExplanation,
        },
        {
          id: "prompt-2",
          title: "Prompt Two",
          text: "Break down words",
          explanationType: ExplanationType.BreakdownExplanation,
        },
      ]),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

    await user.click(screen.getByText("Line 1"));
    await user.click(getPromptToggle("Prompt One"));

    expect(screen.getByText("Prompt Two")).toBeInTheDocument();

    await user.click(screen.getByRole("heading", { name: "Test Document" }));

    expect(screen.queryByText("Prompt Two")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Generate" }),
    ).not.toBeInTheDocument();
  });

  test("calls explain mutation with start and end of the active sentence as arguments", async () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1\nLine 2\nLine 3"),
      prompts: createMockPromptsData(),
    });

    const mockedExplainSelection = vi.fn();
    vi.mocked(useMutation).mockReturnValue(
      createUseMutationResult(mockedExplainSelection),
    );

    const user = userEvent.setup();

    renderDocumentDetail();

    await user.click(screen.getByText("Line 2"));
    await user.click(screen.getByRole("button", { name: "Generate" }));

    expect(mockedExplainSelection).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          documentId: "c2a14641-b5f8-4f74-ab30-278b3a206178",
          startPosition: 8,
          endPosition: 13,
          promptId: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
        },
      }),
    );
  });

  test("renders sentence-like spans bounded by punctuation and line breaks", async () => {
    setUseQueryMock({
      document: createMockDocumentData("あ。B!\nC?"),
      prompts: createMockPromptsData(),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

    expect(screen.getByText("あ。")).toBeInTheDocument();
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
    setUseQueryMock({
      document: createMockDocumentData("Hello!!\n\nWhat?"),
      prompts: createMockPromptsData(),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

    expect(screen.getByText("Hello!")).toBeInTheDocument();
    expect(screen.getByText("!")).toBeInTheDocument();
    expect(screen.getByText("What?")).toBeInTheDocument();

    await user.click(screen.getByText("!"));

    expect(
      screen.getByRole("button", { name: "Generate" }),
    ).toBeInTheDocument();
  });

  test("When an explanation is generating, the active sentence button should display 'Generating...' and be disabled", async () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1", [
        {
          id: "c2a14641-b5f8-4f74-ab30-278b3a206178",
          content: null,
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Generating,
          isVisible: false,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Test Prompt",
            text: "Explain this document",
            explanationType: ExplanationType.BreakdownExplanation,
          },
        },
      ]),
      prompts: createMockPromptsData(),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

    await user.click(screen.getByText("Line 1"));

    expect(
      screen.getByRole("button", { name: "Generating..." }),
    ).toBeDisabled();
  });

  test("disables Generate for other sentences while an explanation is generating", async () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1\nLine 2", [
        {
          id: "c2a14641-b5f8-4f74-ab30-278b3a206178",
          content: null,
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Generating,
          isVisible: false,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Test Prompt",
            text: "Explain this document",
            explanationType: ExplanationType.BreakdownExplanation,
          },
        },
      ]),
      prompts: createMockPromptsData(),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

    await user.click(screen.getByText("Line 2"));

    expect(
      screen.getByRole("button", { name: "Generating..." }),
    ).toBeDisabled();
  });

  test("shows a spinner on the clicked Generate button before the mutation returns", async () => {
    vi.mocked(useMutation).mockImplementation((document: DocumentNode) => {
      if (document === ExplainSelectionDocument) {
        return createUseMutationResult(() => new Promise(() => undefined));
      }
      return createUseMutationResult();
    });

    setUseQueryMock({
      document: createMockDocumentData("Line 1"),
      prompts: createMockPromptsData(),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

    await user.click(screen.getByText("Line 1"));
    await user.click(screen.getByRole("button", { name: "Generate" }));

    const generateButton = screen.getByRole("button", {
      name: "Generating...",
    });
    expect(generateButton).toBeDisabled();
    expect(
      generateButton.querySelector(".sentence-generate-spinner"),
    ).toBeInTheDocument();
  });

  test("disables Generate for other sentences while the explanation start request is in flight", async () => {
    vi.mocked(useMutation).mockImplementation((document: DocumentNode) => {
      if (document === ExplainSelectionDocument) {
        return createUseMutationResult(() => new Promise(() => undefined));
      }
      return createUseMutationResult();
    });

    setUseQueryMock({
      document: createMockDocumentData("Line 1\nLine 2"),
      prompts: createMockPromptsData(),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

    await user.click(screen.getByText("Line 1"));
    await user.click(screen.getByRole("button", { name: "Generate" }));
    await user.click(screen.getByText("Line 2"));

    expect(
      screen.getByRole("button", { name: "Generating..." }),
    ).toBeDisabled();
  });

  test("displays error message and retry button for failed explanation", () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1", [
        {
          id: "b3d8a7c1-5e2f-4d6a-9c0b-1f3e5d7a9b2c",
          content: null,
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Failed,
          isVisible: false,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Test Prompt",
            text: "Explain this document",
            explanationType: ExplanationType.BreakdownExplanation,
          },
        },
      ]),
      prompts: createMockPromptsData(),
    });

    renderDocumentDetail();

    expect(
      screen.getByText("Failed to generate explanation."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  test("auto-expands a successfully retried explanation", async () => {
    const prompts = createMockPromptsData();
    const failedExplanation = {
      id: "b3d8a7c1-5e2f-4d6a-9c0b-1f3e5d7a9b2c",
      content: null,
      startPosition: 1,
      endPosition: 6,
      status: ExplanationStatus.Failed,
      isVisible: false,
      prompt: {
        id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
        title: "Test Prompt",
        text: "Explain this document",
        explanationType: ExplanationType.BreakdownExplanation,
      },
    } as const;
    const completedExplanation = {
      ...failedExplanation,
      content: createMockExplanationContent(),
      status: ExplanationStatus.Completed,
      isVisible: true,
    } as const;
    let documentResult = createMockDocumentData("Line 1", [failedExplanation]);

    setUseQueryMock({
      document: documentResult,
      prompts,
    });

    const mockedRetryExplanation = vi.fn().mockImplementation(() => {
      documentResult = createMockDocumentData("Line 1", [completedExplanation]);
      setUseQueryMock({
        document: documentResult,
        prompts,
      });
      return Promise.resolve({ data: { retryExplanation: true } });
    });

    vi.mocked(useMutation).mockImplementation((document: DocumentNode) => {
      if (document === RetryExplanationDocument) {
        return createUseMutationResult(mockedRetryExplanation);
      }
      return createUseMutationResult();
    });

    const user = userEvent.setup();
    const view = renderDocumentDetail();

    expect(
      screen.getByText("Failed to generate explanation."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Retry" }));

    view.rerender(
      <BrowserRouter>
        <DocumentDetail />
      </BrowserRouter>,
    );

    await waitFor(() =>
      expect(
        screen.getByText(/This is the completed explanation/),
      ).toBeInTheDocument(),
    );

    expect(screen.getByRole("button", { name: "Hide" })).toBeInTheDocument();
    expect(
      screen.queryByText("Failed to generate explanation."),
    ).not.toBeInTheDocument();
  });

  test("hides completed explanations on initial load and shows cards in the floating preview for the active sentence", async () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1", [
        {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759ad",
          content: createMockExplanationContent(),
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Completed,
          isVisible: false,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Test Prompt",
            text: "Explain this document",
            explanationType: ExplanationType.BreakdownExplanation,
          },
        },
      ]),
      prompts: createMockPromptsData(),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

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
    setUseQueryMock({
      document: createMockDocumentData("Line 1", [
        {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b2",
          content: createMockPlainExplanationContent(),
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Completed,
          isVisible: false,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Translate",
            text: "Translate this sentence",
            explanationType: ExplanationType.PlainExplanation,
          },
        },
      ]),
      prompts: createMockPromptsData(),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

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
    setUseQueryMock({
      document: createMockDocumentData("Line 1", [
        {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b5",
          content: createMockInlineAnnotationsContent(),
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Completed,
          isVisible: false,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Add furigana",
            text: "Add furigana",
            explanationType: ExplanationType.InlineAnnotations,
          },
        },
      ]),
      prompts: createMockPromptsData(),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

    await user.click(screen.getByText("Line 1"));

    expect(screen.getByText("文0")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Read more" }),
    ).not.toBeInTheDocument();
  });

  test("closes the floating preview when clicking the document shell outside the centered page", async () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1", [
        {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b4",
          content: createMockPlainExplanationContent(),
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Completed,
          isVisible: false,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Translate",
            text: "Translate this sentence",
            explanationType: ExplanationType.PlainExplanation,
          },
        },
      ]),
      prompts: createMockPromptsData(),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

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
    setUseQueryMock({
      document: createMockDocumentData("Line 1", [
        {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b3",
          content: createMockPlainExplanationContent(
            "This is a deliberately long explanation note with enough detail to require the drawer. It explains nuance, context, grammar, and alternative translations so the popover should stay compact.",
          ),
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Completed,
          isVisible: false,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Translate",
            text: "Translate this sentence",
            explanationType: ExplanationType.PlainExplanation,
          },
        },
      ]),
      prompts: createMockPromptsData(),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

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

  test("marks sentences with completed explanations even when they are hidden", () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1\nLine 2", [
        {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b0",
          content: createMockExplanationContent(),
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Completed,
          isVisible: false,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Test Prompt",
            text: "Explain this document",
            explanationType: ExplanationType.BreakdownExplanation,
          },
        },
      ]),
      prompts: createMockPromptsData(),
    });

    renderDocumentDetail();

    expect(screen.getByText("Line 1")).toHaveClass(
      "document-sentence",
      "has-explanations",
    );
    expect(screen.getByText("Line 2")).not.toHaveClass("has-explanations");
  });

  test("clears the active sentence when clicking outside the reading surface", async () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1\nLine 2"),
      prompts: createMockPromptsData(),
    });

    const user = userEvent.setup();

    renderDocumentDetail();

    await user.click(screen.getByText("Line 1"));

    expect(
      screen.getByRole("button", { name: "Generate" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("heading", { name: "Test Document" }));

    expect(
      screen.queryByRole("button", { name: "Generate" }),
    ).not.toBeInTheDocument();
  });

  test("keeps expanded explanations visible when activating a different sentence", async () => {
    const prompts = createMockPromptsData();
    let isVisible = false;
    const getDocumentResult = () =>
      createMockDocumentData("Line 1\nLine 2", [
        {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759af",
          content: createMockExplanationContent(),
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Completed,
          isVisible,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Explanation Prompt",
            text: "Explain this document",
            explanationType: ExplanationType.BreakdownExplanation,
          },
        },
      ]);

    setUseQueryMock({
      document: getDocumentResult(),
      prompts,
    });

    vi.mocked(useMutation).mockImplementation((document: DocumentNode) => {
      if (document === SetExplanationVisibilityDocument) {
        return createUseMutationResult((options) => {
          isVisible = Boolean(options?.variables?.isVisible);
          setUseQueryMock({ document: getDocumentResult(), prompts });
          return Promise.resolve({ data: undefined });
        });
      }
      return createUseMutationResult();
    });

    const user = userEvent.setup();

    const view = renderDocumentDetail();

    await user.click(screen.getByText("Line 1"));
    await user.click(screen.getByRole("button", { name: "Show in document" }));

    view.rerender(
      <BrowserRouter>
        <DocumentDetail />
      </BrowserRouter>,
    );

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

  test("shows and hides a completed explanation per card", async () => {
    const prompts = createMockPromptsData();
    let isVisible = false;
    const getDocumentResult = () =>
      createMockDocumentData("Line 1", [
        {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759af",
          content: createMockExplanationContent(),
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Completed,
          isVisible,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Explanation Prompt",
            text: "Explain this document",
            explanationType: ExplanationType.BreakdownExplanation,
          },
        },
      ]);

    setUseQueryMock({
      document: getDocumentResult(),
      prompts,
    });

    vi.mocked(useMutation).mockImplementation((document: DocumentNode) => {
      if (document === SetExplanationVisibilityDocument) {
        return createUseMutationResult((options) => {
          isVisible = Boolean(options?.variables?.isVisible);
          setUseQueryMock({ document: getDocumentResult(), prompts });
          return Promise.resolve({ data: undefined });
        });
      }
      return createUseMutationResult();
    });

    const user = userEvent.setup();

    const view = renderDocumentDetail();

    expect(
      screen.queryByText(/This is the completed explanation/),
    ).not.toBeInTheDocument();

    await user.click(screen.getByText("Line 1"));

    expect(
      document
        .querySelector(".sentence-explanation-popover")
        ?.textContent.includes("This is the completed explanation"),
    ).toBe(true);
    expect(
      screen.getByRole("button", { name: "Show in document" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show in document" }));

    view.rerender(
      <BrowserRouter>
        <DocumentDetail />
      </BrowserRouter>,
    );

    expect(
      screen.getByText(/This is the completed explanation/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hide" }));

    view.rerender(
      <BrowserRouter>
        <DocumentDetail />
      </BrowserRouter>,
    );

    expect(
      document.querySelector(
        '[data-explanation-uuid="0b7ef975-9024-4fbd-8f08-074cdc8759af"]',
      ),
    ).not.toBeInTheDocument();
  });

  test("keeps a persisted visible explanation shown after the page remounts", () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1", [
        {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759ae",
          content: createMockExplanationContent(),
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Completed,
          isVisible: true,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Explanation Prompt",
            text: "Explain this document",
            explanationType: ExplanationType.BreakdownExplanation,
          },
        },
      ]),
      prompts: createMockPromptsData(),
    });

    renderDocumentDetail();

    expect(
      screen.getByText(/This is the completed explanation/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide" })).toBeInTheDocument();
  });

  test("persists the show and hide decisions", async () => {
    const prompts = createMockPromptsData();
    let isVisible = false;
    const getDocumentResult = () =>
      createMockDocumentData("Line 1", [
        {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759ad",
          content: createMockExplanationContent(),
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Completed,
          isVisible,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Explanation Prompt",
            text: "Explain this document",
            explanationType: ExplanationType.BreakdownExplanation,
          },
        },
      ]);
    const mockedSetExplanationVisibility = vi.fn();
    vi.mocked(useMutation).mockImplementation((document: DocumentNode) => {
      if (document === SetExplanationVisibilityDocument) {
        return createUseMutationResult((options) => {
          isVisible = Boolean(options?.variables?.isVisible);
          setUseQueryMock({ document: getDocumentResult(), prompts });
          return mockedSetExplanationVisibility(options);
        });
      }
      return createUseMutationResult();
    });
    setUseQueryMock({
      document: getDocumentResult(),
      prompts,
    });

    const user = userEvent.setup();

    const view = renderDocumentDetail();

    await user.click(screen.getByText("Line 1"));
    await user.click(screen.getByRole("button", { name: "Show in document" }));

    expect(mockedSetExplanationVisibility).toHaveBeenCalledWith(
      expect.objectContaining({
        optimisticResponse: {
          setExplanationVisibility: {
            __typename: "Explanation",
            id: "0b7ef975-9024-4fbd-8f08-074cdc8759ad",
            isVisible: true,
          },
        },
        variables: {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759ad",
          isVisible: true,
        },
      }),
    );

    view.rerender(
      <BrowserRouter>
        <DocumentDetail />
      </BrowserRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Hide" }));

    expect(mockedSetExplanationVisibility).toHaveBeenCalledWith(
      expect.objectContaining({
        optimisticResponse: {
          setExplanationVisibility: {
            __typename: "Explanation",
            id: "0b7ef975-9024-4fbd-8f08-074cdc8759ad",
            isVisible: false,
          },
        },
        variables: {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759ad",
          isVisible: false,
        },
      }),
    );
  });

  test("renders the explanation wrapper with the explanation uuid", async () => {
    setUseQueryMock({
      document: createMockDocumentData("Line 1", [
        {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759b1",
          content: createMockExplanationContent(),
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Completed,
          isVisible: true,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Explanation Prompt",
            text: "Explain this document",
            explanationType: ExplanationType.BreakdownExplanation,
          },
        },
      ]),
      prompts: createMockPromptsData(),
    });

    renderDocumentDetail();

    expect(
      document.querySelector(
        '[data-explanation-uuid="0b7ef975-9024-4fbd-8f08-074cdc8759b1"]',
      ),
    ).toBeInTheDocument();
  });
});
