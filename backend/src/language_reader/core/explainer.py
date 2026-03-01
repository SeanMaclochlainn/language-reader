from abc import ABC, abstractmethod

from openai import OpenAI


class Explainer(ABC):
    @abstractmethod
    def explain(self, text: str, prompt: str) -> str:
        raise NotImplementedError


class OpenAIExplainer(Explainer):
    def explain(self, text: str, prompt: str) -> str:
        client = OpenAI()
        response = client.responses.create(
            model="gpt-5.2",
            instructions=prompt,
            input=text,
        )
        explanation = response.output_text
        assert isinstance(explanation, str)
        return explanation
