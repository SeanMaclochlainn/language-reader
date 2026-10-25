import type { JSX } from "react";
import { Link } from "react-router-dom";
import { GoogleSignInButton } from "./components/auth/GoogleSignInButton";
import { startProviderRedirect } from "./components/auth/startProviderRedirect";
import readerPreview from "./assets/landing-page-reader-preview.png";
import "./LandingPage.css";

export function LandingPage(): JSX.Element {
  return (
    <div className="landing-page">
      <div className="landing-shell">
        <header className="landing-header">
          <Link to="/" className="landing-brand">
            Language Breakdown
          </Link>
          <nav className="landing-nav">
            <Link to="/login" className="landing-nav-link">
              Sign in
            </Link>
          </nav>
        </header>

        <main className="landing-main">
          <section className="landing-hero">
            <div className="landing-hero-copy">
              <h1>
                Japanese text with readings, translations, and explanations
              </h1>
              <p className="landing-subhead">
                Add AI-generated furigana, romaji, translations, and
                explanations to your Japanese text. Save the results with your
                text and show them beneath each sentence.
              </p>
              <div className="landing-cta-group">
                <div className="landing-cta-primary">
                  <GoogleSignInButton
                    onClick={() => startProviderRedirect("google")}
                  />
                </div>
              </div>
            </div>

            <div className="landing-preview">
              <div className="landing-preview-frame">
                <img
                  className="landing-preview-image"
                  src={readerPreview}
                  alt="Japanese reader with inline translation and furigana, plus a word breakdown in the side panel"
                  width={2880}
                  height={1200}
                />
              </div>
            </div>
          </section>

          <section id="how-it-works" className="landing-section">
            <div className="landing-steps">
              <article className="landing-card">
                <span className="landing-step-number">01</span>
                <h3>Paste your Japanese text</h3>
                <p>
                  Add an article, passage, or short story you want to
                  understand.
                </p>
              </article>
              <article className="landing-card">
                <span className="landing-step-number">02</span>
                <h3>Select a sentence and generate</h3>
                <p>
                  Select a sentence and generate furigana, romaji, a
                  translation, or a word breakdown.
                </p>
              </article>
              <article className="landing-card">
                <span className="landing-step-number">03</span>
                <h3>Show it beneath the sentence</h3>
                <p>
                  Choose “Show in document” to display the result inline. It
                  stays saved with your text for when you return.
                </p>
              </article>
            </div>
          </section>
        </main>
        <footer className="landing-footer">
          <span>Early access · Feedback welcome</span>
          <a href="mailto:support@languagebreakdown.com">Email support</a>
        </footer>
      </div>
    </div>
  );
}
