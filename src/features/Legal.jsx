import React, { useEffect, useRef } from "react";
import { ArrowLeft, ExternalLink, X } from "lucide-react";
import { LEGAL_LAST_UPDATED } from "../../shared/security.mjs";
import { useModalScrollLock } from "../components/scrollLock";
import "../styles/workspace.css";

export function TermsBody() {
  return (
    <div className="legal-prose">
      <p className="legal-lead">
        Welcome to <strong>A Letter Closer</strong>. By creating an account or
        using this service, you agree to these plain-English Terms of Service.
      </p>

      <section className="legal-section">
        <h2>1. Purpose of the Service</h2>
        <p>
          A Letter Closer is a personal digital stationery desk designed for
          writing, styling, saving, scheduling, and sharing heartfelt letters
          with people you care about—or keeping private letters for your own
          future self.
        </p>
      </section>

      <section className="legal-section">
        <h2>2. Your Account &amp; Responsibility</h2>
        <p>
          You are responsible for providing an email address you control,
          choosing a password you can keep safe, and maintaining the
          confidentiality of your sign-in credentials. You are responsible for
          all letters, links, and actions taken under your account.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Content Ownership &amp; Permission</h2>
        <p>
          You retain full ownership of every letter, note, photo, and audio
          recording you create or upload. By saving content on A Letter Closer,
          you grant us permission solely to store, render, and display that
          content to you—and to recipients with whom you explicitly share a
          private link—for as long as you keep it on the service.
        </p>
      </section>

      <section className="legal-section">
        <h2>4. Acceptable Use</h2>
        <p>
          Please treat this space with care. You agree not to use A Letter
          Closer to create, store, or share content that involves:
        </p>
        <ul>
          <li>Harassment, bullying, threats, hate speech, or abuse.</li>
          <li>Spam, phishing, malware, or automated bulk messaging.</li>
          <li>
            Illegal material or content that violates another person’s privacy
            or intellectual property rights (including music or photos you do
            not have permission to share).
          </li>
          <li>
            Impersonating another person or attempting to access another user’s
            account or private letters without authorization.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>5. Deletion &amp; Availability Disclaimer</h2>
        <p>
          You may revoke shared links and delete individual letters from{" "}
          <strong>My Letters</strong>. You can permanently delete your account
          at any time from <strong>Account</strong>. We
          may also remove content or suspend accounts that violate these terms.
        </p>
        <p>
          A Letter Closer is provided on an “as-is” and “as-available” basis.
          While we work to keep your letters safe and accessible, we cannot
          guarantee uninterrupted uptime or error-free operation, and we
          recommend keeping personal backups of irreplaceable letters.
        </p>
      </section>

      <section className="legal-section">
        <h2>6. Contact &amp; Takedown Requests</h2>
        <p>
          If you have questions about these Terms of Service or need to report
          abusive or infringing content, please contact us at{" "}
          <span className="legal-contact">[Contact Email]</span>.
        </p>
      </section>
    </div>
  );
}

export function PrivacyBody() {
  return (
    <div className="legal-prose">
      <p className="legal-lead">
        Your letters are personal. This Privacy Policy explains what information{" "}
        <strong>A Letter Closer</strong> collects, how it is protected, and how
        you stay in control of everything you write.
      </p>

      <section className="legal-section">
        <h2>1. What Data We Collect</h2>
        <ul>
          <li>
            <strong>Account details:</strong> Your email address, a securely
            hashed password, and a record of when you agreed to our Terms of
            Service and Privacy Policy.
          </li>
          <li>
            <strong>Your letters &amp; media:</strong> Drafts, saved letters,
            stationery styling, gift notes, scheduled opening dates, and any
            photos or audio recordings you choose to attach.
          </li>
          <li>
            <strong>Essential session data:</strong> An opaque session token
            used to keep you signed in securely.
          </li>
          {import.meta.env.VITE_VERCEL_ENV === "production" && (
            <li>
              <strong>Site visits:</strong> We use Vercel Web Analytics to count
              visitors and page views. Vercel may process your browser, device,
              approximate location and referring site. We send screen names
              without letter contents, letter IDs or sharing keys.{" "}
              <a
                href="https://vercel.com/docs/analytics/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
              >
                Vercel Web Analytics privacy information
              </a>
            </li>
          )}
        </ul>
      </section>

      <section className="legal-section">
        <h2>2. How We Use Your Data</h2>
        <p>
          We use your information strictly to operate A Letter Closer—saving
          your drafts, displaying your letters to you, and allowing recipients
          to open letters when you create an active share link.
          {import.meta.env.VITE_VERCEL_ENV === "production" &&
            " We also use visit counts to understand which parts of the site people use."}{" "}
          <strong>
            We do not sell, rent, or share your personal data or letters with
            third parties for advertising or marketing.
          </strong>
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Data Storage &amp; Security</h2>
        <p>
          Your password is never stored in plain text; it is protected using
          one-way salted cryptographic hashing (<code>scrypt</code>). Letters
          and attachments are stored in our application database and private
          storage, scoped to your account and any private share links you
          explicitly enable.
        </p>
      </section>

      <section className="legal-section">
        <h2>4. Your Control &amp; Rights</h2>
        <p>
          You are always in control of your content. From{" "}
          <strong>My Letters</strong>, you can edit drafts, revoke any shared
          link immediately, or delete individual letters or attachments.
          Open <strong>Account</strong> to permanently delete your entire
          account and all saved content.
        </p>
      </section>

      <section className="legal-section">
        <h2>5. Essential Cookies &amp; Browser Storage</h2>
        <p>
          We use only strictly necessary HTTP-only cookies to maintain your
          authenticated session and basic browser state needed for the interface
          to work smoothly. We do not use advertising cookies or cross-site
          behavioral trackers.
        </p>
      </section>

      <section className="legal-section">
        <h2>6. Privacy Inquiries</h2>
        <p>
          If you have any questions about this Privacy Policy or your stored
          data, please reach out to{" "}
          <span className="legal-contact">[Contact Email]</span>.
        </p>
      </section>
    </div>
  );
}

export function LegalModal({ doc, onSwitch, onClose }) {
  const dialogRef = useRef(null);
  const bodyRef = useRef(null);
  useModalScrollLock(Boolean(doc));

  useEffect(() => {
    const node = dialogRef.current;
    if (!node) return;
    if (doc && !node.open) {
      node.showModal();
    } else if (!doc && node.open) {
      node.close();
    }
  }, [doc]);

  useEffect(() => {
    if (doc && bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [doc]);

  if (!doc) return null;
  const isTerms = doc === "terms";
  const heading = isTerms ? "Terms of Service" : "Privacy Policy";

  return (
    <dialog
      ref={dialogRef}
      className="legal-dialog"
      aria-labelledby="legal-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="legal-modal-head">
        <div>
          <h2 id="legal-modal-title">{heading}</h2>
          <p className="legal-updated">Last updated: {LEGAL_LAST_UPDATED}</p>
        </div>
        <button
          type="button"
          className="legal-modal-close"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>
      </div>

      <div className="legal-modal-tabs" role="tablist" aria-label="Legal documents">
        <button
          type="button"
          role="tab"
          aria-selected={isTerms}
          className={isTerms ? "is-active" : ""}
          onClick={() => onSwitch("terms")}
        >
          Terms of Service
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!isTerms}
          className={!isTerms ? "is-active" : ""}
          onClick={() => onSwitch("privacy")}
        >
          Privacy Policy
        </button>
      </div>

      <div ref={bodyRef} className="legal-modal-body" tabIndex={0}>
        {isTerms ? <TermsBody /> : <PrivacyBody />}
      </div>

      <div className="legal-modal-foot">
        <a
          href={"#" + doc}
          target="_blank"
          rel="noopener noreferrer"
          className="text-link legal-new-tab"
        >
          <span>Open in new tab</span>
          <ExternalLink aria-hidden="true" />
        </a>
        <button type="button" className="primary" onClick={onClose}>
          Done
        </button>
      </div>
    </dialog>
  );
}

export function LegalPage({ doc }) {
  const isTerms = doc === "terms";
  const heading = isTerms ? "Terms of Service" : "Privacy Policy";
  const otherDoc = isTerms ? "privacy" : "terms";
  const otherLabel = isTerms ? "Read Privacy Policy" : "Read Terms of Service";

  return (
    <section className="legal-page">
      <div className="legal-topbar">
        <button
          type="button"
          className="text-link legal-back"
          onClick={() => {
            if (window.history.length > 1) window.history.back();
            else location.hash = "";
          }}
        >
          <ArrowLeft aria-hidden="true" />
          <span>Back</span>
        </button>
        <a href={"#" + otherDoc} className="text-link">
          {otherLabel}
        </a>
      </div>

      <article className="sheet legal-sheet">
        <div className="legal-sheet-head">
          <p className="legal-eyebrow">A Letter Closer</p>
          <h1>{heading}</h1>
          <p className="legal-updated">Last updated: {LEGAL_LAST_UPDATED}</p>
        </div>
        {isTerms ? <TermsBody /> : <PrivacyBody />}
      </article>
    </section>
  );
}
