# Explanations

Explanation prompts describe the linguistic task, while their result schemas
describe the output structure.

## Plain explanations

The `Translate` fixture prompt uses the `plain_explanation` result type:

```text
Translate into natural English. Set note to null unless nuance matters.
```

The result contains:

- `translation`: a natural English translation.
- `note`: optional nuance that is only present when it adds useful context.

Keep the prompt short and let the schema carry the output shape. Explicitly
allowing `note` to be `null` prevents the model from filling the optional field
when there is no meaningful nuance to explain.

## Inline annotations

Inline annotations are source text spans plus an annotation string that the UI
can render inline with the original document text.

The app stores `inline_annotations` as model-generated annotations and serializes
them to the frontend as display segments. The backend extracts the selected text
with `content[start_position - 1 : end_position]` and reconstructs unannotated
text between annotations from that source span.

The key modelling distinction is between the display shape and the linguistic
task:

- Display shape: annotate selected source substrings inline.
- Linguistic task: decide what the annotation means, such as furigana or romaji.

This distinction lets `Add furigana` and `Add romaji` share the same inline
display shape without making the schema contradict either prompt. The prompt
should state the requested annotation system clearly, while the schema describes
only the structural contract.

### Furigana

- Return exact source substrings that should receive furigana.
- Readings should be kana.
- Do not include neighboring particles, punctuation, or unrelated kana in the
  annotated text.

### Romaji

- Return exact source substrings that should receive romaji.
- Readings should be romaji.
- Do not include neighboring particles, punctuation, or unrelated kana in the
  annotated text.

## Relevant code

- `backend/src/language_reader/core/fixtures/prompts.json`
- `backend/src/language_reader/core/models.py`: `ExplanationType.INLINE_ANNOTATIONS`
- `backend/src/language_reader/core/explanation_schemas.py`
- `backend/src/language_reader/core/tasks.py`: `populate_explanation`
- `backend/src/language_reader/core/views/graphql.py`: `serialize_explanation`
