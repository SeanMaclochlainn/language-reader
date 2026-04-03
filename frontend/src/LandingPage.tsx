import type { JSX } from "react";
import { Link } from "react-router-dom";
import { GoogleSignInButton } from "./components/auth/GoogleSignInButton";
import { startProviderRedirect } from "./components/auth/startProviderRedirect";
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
            <a href="#how-it-works" className="landing-nav-link">
              How it works
            </a>
            <Link to="/login" className="landing-nav-link">
              Sign in
            </Link>
          </nav>
        </header>

        <main className="landing-main">
          <section className="landing-hero">
            <div className="landing-hero-copy">
              <p className="landing-eyebrow">Japanese reading assistant</p>
              <h1>Understand Japanese text line by line.</h1>
              <p className="landing-subhead">
                Upload an article, story, or passage and get clear explanations
                for each line without copy/pasting into ChatGPT.
              </p>
              <div className="landing-cta-group">
                <div className="landing-cta-primary">
                  <GoogleSignInButton
                    onClick={() => startProviderRedirect("google")}
                  />
                </div>
                <a href="#how-it-works" className="landing-secondary-link">
                  See how it works
                </a>
              </div>
              <p className="landing-caption">
                Private early-access product. Google sign-in, line-by-line
                explanations, and direct email support when something breaks.
              </p>
            </div>

            <div className="landing-preview" aria-hidden="true">
              <div className="landing-preview-frame">
                <div className="landing-preview-toolbar">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="landing-preview-body">
                  <div className="landing-preview-document">
                    <p className="landing-preview-label">Uploaded text</p>
                    <h2>Evening train story</h2>
                    <div className="landing-preview-lines">
                      <p>駅に着いたころには、空はもう暗くなっていた。</p>
                      <p className="landing-preview-line-active">
                        次の電車まで十分しかなかったので、私は急いで切符を買った。
                      </p>
                      <p>ホームには仕事帰りらしい人たちが静かに並んでいた。</p>
                    </div>
                  </div>
                  <div className="landing-preview-explanation">
                    <p className="landing-preview-label">Explanation</p>
                    <h3>Break down one line at a time</h3>
                    <ul>
                      <li>
                        <strong>次の電車まで十分しかなかった</strong>: there
                        were only ten minutes until the next train.
                      </li>
                      <li>
                        <strong>ので</strong>: gives the reason for hurrying.
                      </li>
                      <li>
                        <strong>急いで切符を買った</strong>: “I quickly bought a
                        ticket.”
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="how-it-works" className="landing-section">
            <div className="landing-section-heading">
              <p className="landing-eyebrow">How it works</p>
              <h2>From upload to understanding in three quick steps.</h2>
            </div>
            <div className="landing-steps">
              <article className="landing-card">
                <span className="landing-step-number">01</span>
                <h3>Upload a real text</h3>
                <p>
                  Paste an article, passage, or short story instead of juggling
                  separate snippets in chat windows.
                </p>
              </article>
              <article className="landing-card">
                <span className="landing-step-number">02</span>
                <h3>Choose the line you need</h3>
                <p>
                  Click the exact sentence that blocked you instead of losing
                  context across multiple prompts.
                </p>
              </article>
              <article className="landing-card">
                <span className="landing-step-number">03</span>
                <h3>Keep the explanation attached</h3>
                <p>
                  Revisit the same document later with the explanation still
                  anchored to the line that needed help.
                </p>
              </article>
            </div>
          </section>

          <section className="landing-section landing-benefits">
            <div className="landing-benefits-copy">
              <p className="landing-eyebrow">Why it feels better</p>
              <h2>Better than copying each line into ChatGPT by hand.</h2>
            </div>
            <div className="landing-benefits-list">
              <article className="landing-card landing-card-muted">
                <h3>Your reading stays organized</h3>
                <p>
                  Keep one document, one set of explanations, and one place to
                  come back to.
                </p>
              </article>
              <article className="landing-card landing-card-muted">
                <h3>Each explanation stays in context</h3>
                <p>
                  The sentence and the explanation live together, so you do not
                  have to reconstruct what you asked before.
                </p>
              </article>
              <article className="landing-card landing-card-muted">
                <h3>Simple enough for early feedback</h3>
                <p>
                  The product is intentionally narrow: upload text, click a
                  line, and understand what it is doing.
                </p>
              </article>
            </div>
          </section>

          <section className="landing-section">
            <div className="landing-support-card">
              <div>
                <p className="landing-eyebrow">Early access</p>
                <h2>Start simple. Email support when the edges show.</h2>
                <p>
                  This is an early version of the product. If something feels
                  unclear or breaks, you can reach the product directly.
                </p>
              </div>
              <a
                href="mailto:support@languagebreakdown.com"
                className="landing-support-link"
              >
                Email support
              </a>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
