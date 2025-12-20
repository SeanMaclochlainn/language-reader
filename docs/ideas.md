## Idea: Export to Anki (CSV)
Add “Export to Anki (CSV)” for:
- current document OR last N explanations
- Include fields aligned with `metrics.md` (sentence, reading, meaning, notes, source).

May help with retention

## Idea: Structured JSON output from the LLM

Revisit if we find a need for it

Example JSON response (v1)
```json
{
  "schema_version": 1,
  "sentence": "明日は雨が降りそうだ。",
  "translation": "It looks like it will rain tomorrow.",
  "explanation": "「〜そうだ」 expresses appearance/likelihood based on what you observe.",
  "vocab": [
    {"term": "明日", "reading": "あした", "meaning": "tomorrow"},
    {"term": "雨", "reading": "あめ", "meaning": "rain"},
    {"term": "降る", "reading": "ふる", "meaning": "to fall (rain/snow)"}
  ],
  "grammar": [
    {"pattern": "〜そうだ", "meaning": "looks like; seems", "note": "used for observable signs"}
  ]
}


## Idea: Context knob (disambiguation only)

Consider implementing if users report wrong interpretations caused by missing context (implied subject/object, pronoun/reference, omitted topic).

What we’d do:
- Include prev/next sentence strictly for disambiguation ("use context only to resolve references; do not translate extra sentences").
- UI: perhaps a simple toggle ("Use nearby context")


## Idea: Highlight snippet → explain snippet (with sentence context)

Consider implementing if:
- Users try to explain part of a sentence and complain they can’t select just the confusing bit, or
- Feedback shows “too much explanation” / “I only needed this word/phrase”.

What we’d do:
- Allow selecting a substring within a sentence.
- Send the snippet + full sentence to the LLM with instructions: explain the snippet, use the sentence only for context.
- UI: “Explain selection” action on highlight.


## Idea: Persisted follow-up Q&A threads per sentence

Consider implementing if:
- Feedback/support requests show users want to ask clarifying questions (e.g. “can I ask about this sentence?”, “who/what does this refer to?”).
- Users copy/paste sentences into external chat tools (or explicitly say they do) to ask follow-up questions.

What we’d do (minimal):
- Store a message thread attached to a sentence’s explanation
- UI: under each sentence explanation, show a “Questions” section with the thread + an input box.
- Prompting: send sentence + initial explanation + last N follow-up messages (cap context).

## Idea: Search across documents and saved notes

Consider implementing if:
- Users accumulate enough content that navigation becomes painful (frequent scrolling / “where was that sentence?” feedback), or
- Users explicitly ask for search (e.g. “can I find all examples of X?”).

What we’d do (minimal):
- Add a single search box that searches:
  - document titles / filenames
  - sentence text
  - saved notes (if notes exist)
- Return a simple results list linking back to the document + sentence anchor.

Notes:
- Start with basic DB full-text search; upgrade later only if performance/quality becomes a bottleneck.
