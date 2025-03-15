from abc import ABC, abstractmethod

from openai import OpenAI


class Explainer(ABC):
    @abstractmethod
    def explain(self, text: str, prompt: str) -> str:
        raise NotImplementedError


class OpenAIExplainer(Explainer):
    def explain(self, text: str, prompt: str) -> str:
        client = OpenAI()
        chat_response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": prompt,
                },
                {"role": "user", "content": text},
            ],
        )
        explanation = chat_response.choices[0].message.content
        assert isinstance(explanation, str)
        return explanation
