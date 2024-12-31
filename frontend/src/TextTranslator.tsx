import { useState } from "react";
import ReactMarkdown from "react-markdown";

const TextTranslator = () => {
  const [inputText, setInputText] = useState<string>("");
  const [translations, setTranslations] = useState<
    { original: string; translation: string }[]
  >([]);
  const handleTranslate = async () => {
    const response = await fetch("http://localhost:8000/translate/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: inputText }),
    });

    const data = await response.json();
    setTranslations([
      { original: data.original, translation: data.translation },
    ]);
  };

  return (
    <div style={{ padding: "20px", maxWidth: "600px", margin: "0 auto" }}>
      <h1>Text Translator</h1>
      <textarea
        placeholder="Paste or type Japanese text here..."
        value={inputText}
        onChange={(e) => setInputText(e.target.value)}
        style={{ width: "100%", height: "100px", marginBottom: "10px" }}
      />
      <button
        onClick={handleTranslate}
        style={{ display: "block", marginBottom: "20px" }}
      >
        Translate
      </button>
      <div>
        <h2>Translations:</h2>
        {translations.length > 0 ? (
          translations.map((word, index) => (
            <div key={index} style={{ marginBottom: "10px" }}>
              <strong>{word.original}</strong>:
              <div>
                <ReactMarkdown>{word.translation}</ReactMarkdown>
              </div>
            </div>
          ))
        ) : (
          <p>No translations yet. Enter text and click "Translate."</p>
        )}
      </div>
    </div>
  );
};

export default TextTranslator;
