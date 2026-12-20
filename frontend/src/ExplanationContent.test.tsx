import { render } from "@testing-library/react";

import { ExplanationContent } from "./ExplanationContent";
import { formatHtmlForAssertion } from "./testUtils";

test("renders breakdown explanation content", () => {
  const { container } = render(
    <ExplanationContent
      content={{
        __typename: "BreakdownExplanationResult",
        entries: [
          {
            __typename: "BreakdownExplanationEntry",
            sourceText: "猫",
            reading: "ねこ",
            explanation: "cat",
          },
        ],
      }}
    />,
  );

  expect(formatHtmlForAssertion(container)).toBe(
    `
<div>
  <dl class="breakdown-explanation-list">
    <div class="breakdown-explanation-entry">
      <dt>
        <ruby>猫<rt>ねこ</rt></ruby>
      </dt>
      <dd>cat</dd>
    </div>
  </dl>
</div>
`.trim(),
  );
});

test("renders inline annotations as ruby text", () => {
  const { container } = render(
    <ExplanationContent
      content={{
        __typename: "InlineAnnotationsResult",
        segments: [
          {
            __typename: "AnnotatedSegment",
            text: "昨日",
            reading: "きのう",
          },
          {
            __typename: "AnnotatedSegment",
            text: "は",
            reading: null,
          },
          {
            __typename: "AnnotatedSegment",
            text: "雨",
            reading: "あめ",
          },
          {
            __typename: "AnnotatedSegment",
            text: "でした。",
            reading: null,
          },
        ],
      }}
    />,
  );

  expect(formatHtmlForAssertion(container)).toBe(
    `
<div>
  <p>
    <ruby>昨日<rt>きのう</rt></ruby>は<ruby>雨<rt>あめ</rt></ruby>でした。
  </p>
</div>
`.trim(),
  );
});

test("renders a plain explanation with a note", () => {
  const { container } = render(
    <ExplanationContent
      content={{
        __typename: "PlainExplanationResult",
        translation: "Thank you.",
        note: "A polite expression of gratitude.",
      }}
    />,
  );

  expect(formatHtmlForAssertion(container)).toBe(
    `
<div>
  <p class="plain-explanation-translation">Thank you.</p>
  <p class="plain-explanation-note">A polite expression of gratitude.</p>
</div>
`.trim(),
  );
});

test("renders a plain explanation without a note", () => {
  const { container } = render(
    <ExplanationContent
      content={{
        __typename: "PlainExplanationResult",
        translation: "Thank you.",
        note: null,
      }}
    />,
  );

  expect(formatHtmlForAssertion(container)).toBe(
    `
<div>
  <p class="plain-explanation-translation">Thank you.</p>
</div>
`.trim(),
  );
});
