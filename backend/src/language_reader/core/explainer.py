from abc import ABC, abstractmethod

from openai import OpenAI


class Explainer(ABC):
    @abstractmethod
    def explain(self, text: str) -> str:
        raise NotImplementedError


class OpenAIExplainer(Explainer):
    def explain(self, text: str) -> str:
        client = OpenAI()
        chat_response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": (
                        """Translate this as if I am an english speaker beginning to learn
                    japanese. Break down each word"""
                    ),
                },
                {"role": "user", "content": text},
            ],
        )
        explanation = chat_response.choices[0].message.content
        assert isinstance(explanation, str)
        return explanation
