from language_reader.core.explainer import Explainer


class MockExplainer(Explainer):
    def explain(self, text: str, prompt: str) -> str:
        return f"Mock explanation for: {text}"
