import React from "react";
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_LAST_UPDATED,
} from "../../shared/security.mjs";
import { BackButton } from "../components/ui";
import "../styles/workspace.css";

function ContactLink() {
  return (
    <a className="legal-contact" href={`mailto:${LEGAL_CONTACT_EMAIL}`}>
      {LEGAL_CONTACT_EMAIL}
    </a>
  );
}

export function TermsBody() {
  return (
    <div className="legal-prose">
      <p className="legal-lead">
        Welcome to <strong>A Letter Closer</strong>. By using this service, you
        agree to these plain-English Terms of Service.
      </p>

      <section className="legal-section">
        <h2>1. Purpose of the Service</h2>
        <p>
          A Letter Closer is an open personal digital stationery desk—no account
          or sign-up required—designed for writing, styling, saving, sealing for
          a future date, and sharing heartfelt letters (along with virtual
          keepsakes, photobooth strips, sketches, voice notes, and 30-second
          song previews) via private links or QR codes, as well as keeping
          letters you receive.
        </p>
      </section>

      <section className="legal-section">
        <h2>2. Your Anonymous Desk &amp; Desk Code</h2>
        <p>
          When you visit A Letter Closer, your browser is automatically assigned
          a private Anonymous Desk so your drafts, sent letters, and received
          letters stay organized without requiring an email or password.
        </p>
        <ul>
          <li>
            You can view your private Desk Code inside{" "}
            <strong>My Letters</strong> to restore your desk on another device
            or browser.
          </li>
          <li>
            You are responsible for keeping your Desk Code, private letter
            links, and QR codes confidential. Anyone who has your Desk Code can
            access the letters saved on your desk.
          </li>
          <li>
            Because we do not collect your email address, we cannot recover a
            lost Desk Code if you clear your browser cookies or lose access to
            your device.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>3. Content Ownership &amp; Permission</h2>
        <p>
          You retain full ownership of every letter, note, drawing, photo, and
          voice recording you create or upload. By saving content on A Letter
          Closer, you grant us permission solely to store, process, render, and
          display that content to your desk—and to anyone with whom you
          explicitly share a private link or QR code—for as long as you keep it
          on the service.
        </p>
        <p>
          Letters opened from someone else’s link or QR code are saved to your
          Received shelf for your convenience. Removing a received letter only
          clears it from your shelf and does not delete the sender’s original
          letter.
        </p>
      </section>

      <section className="legal-section">
        <h2>4. Time-Capsule Letters &amp; Calendar Reminders</h2>
        <p>
          When you seal a letter to open on a future date, our server locks its
          contents until the scheduled date and time.
        </p>
        <ul>
          <li>
            Optional Google Calendar and Apple / Outlook (.ics) reminders are
            generated directly in your browser with your private letter link
            embedded so you can open it easily when the time arrives.
          </li>
          <li>
            Please note that calendar notifications depend on your own calendar
            app and device settings, and anyone who can view that calendar event
            will be able to open the link once the scheduled time passes.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>5. Third-Party Music Previews (Apple Music)</h2>
        <p>
          Song search, album artwork, and 30-second audio previews are provided
          through the Apple iTunes Search API for personal, non-commercial
          preview purposes only.
        </p>
        <ul>
          <li>
            A Letter Closer does not own, host, or store third-party music
            files. Audio previews and album covers are streamed directly from
            Apple’s servers alongside a link to listen in full on Apple Music.
          </li>
          <li>
            You agree not to download, record, copy, redistribute, or attempt to
            bypass the 30-second preview limit on any third-party track.
          </li>
          <li>
            Song availability, metadata, and preview links are controlled by
            Apple and the respective rights holders and may change or become
            unavailable at any time without notice.
          </li>
          <li>
            Apple Music and iTunes are trademarks of Apple Inc. A Letter Closer
            is an independent service and is not affiliated with, endorsed by,
            or sponsored by Apple Inc.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>6. Acceptable Use</h2>
        <p>
          Please treat this space with care. You agree not to use A Letter
          Closer to create, store, or share content that involves:
        </p>
        <ul>
          <li>Harassment, bullying, threats, hate speech, or abuse.</li>
          <li>Spam, phishing, malware, or automated bulk publishing.</li>
          <li>
            Illegal material or content that violates another person’s privacy
            or intellectual property rights (including photos, recordings, or
            other media you do not have permission to share).
          </li>
          <li>
            Impersonating another person or attempting to guess, scrape, or
            access another person’s Anonymous Desk, Desk Code, private letters,
            or locked time-capsules without authorization.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>7. Deletion, Rate Limits &amp; Availability Disclaimer</h2>
        <p>
          You may edit drafts, revoke shared links and QR codes, or delete
          individual letters you created anytime from{" "}
          <strong>My Letters</strong>. To keep this open service fair and
          reliable for everyone, we apply automated rate limits on publishing
          and uploads and may remove content that violates these terms.
        </p>
        <p>
          A Letter Closer is provided on an “as-is” and “as-available” basis.
          While we work to keep your letters safe and accessible, we cannot
          guarantee uninterrupted uptime, permanent third-party song
          availability, or error-free operation, and we recommend saving your
          Desk Code and keeping personal backups of irreplaceable letters.
        </p>
      </section>

      <section className="legal-section">
        <h2>8. Contact &amp; Takedown Requests</h2>
        <p>
          If you have questions about these Terms of Service or need to report
          abusive or infringing content, please contact us at <ContactLink />.
        </p>
      </section>
    </div>
  );
}

export function PrivacyBody() {
  return (
    <div className="legal-prose">
      <p className="legal-lead">
        Your letters are personal. <strong>A Letter Closer</strong> is designed
        to work without accounts—we do not ask for your name, email address, or
        password. This Privacy Policy explains what limited information is
        stored, how it is protected, and how you stay in control.
      </p>

      <section className="legal-section">
        <h2>1. What Data We Collect</h2>
        <ul>
          <li>
            <strong>No account or personal credentials:</strong> We do not
            require sign-up and do not collect email addresses, passwords, or
            social login profiles.
          </li>
          <li>
            <strong>Anonymous Desk identifier:</strong> A randomly generated
            desk token (stored securely as an HTTP-only cookie in your browser
            and saved in hashed form on our server) and a Desk Code so you can
            restore your letters across devices.
          </li>
          <li>
            <strong>Your letters &amp; media:</strong> Drafts, saved and sealed
            letters, stationery and QR card styling, virtual gift notes,
            drawings, photobooth photos, voice recordings, and scheduled opening
            dates that you choose to create or attach.
          </li>
          <li>
            <strong>Received letters list:</strong> References to shared letters
            you have opened so they remain accessible in your Received tab.
          </li>
          <li>
            <strong>Selected soundtrack metadata:</strong> If you attach a song
            to a letter, we store only the selected song’s public catalog
            details (such as track ID, title, artist name, album artwork URL,
            and official Apple Music link). We do not log or save your song
            search history.
          </li>
          <li>
            <strong>Basic anti-abuse signals:</strong> Temporary,
            privacy-minimal request rate-limit counters used strictly to protect
            the open service from spam and automated abuse.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>2. How We Use Your Data</h2>
        <p>
          We use this information strictly to operate A Letter Closer—saving
          your drafts, displaying your sent and received letters, keeping
          time-capsule letters locked until their opening date, and letting
          recipients view letters when you share an active link or QR code. We
          do not sell, rent, or share your data or letters with third parties
          for advertising or marketing.
        </p>
      </section>

      <section className="legal-section">
        <h2>3. Third-Party Song Search &amp; Previews (Apple Music / iTunes)</h2>
        <ul>
          <li>
            <strong>Private song search:</strong> When you search for a song,
            our server forwards only your search query to Apple’s iTunes Search
            API. We never send your desk token, cookies, or personal details to
            Apple.
          </li>
          <li>
            <strong>Direct preview playback:</strong> Audio previews never
            auto-play without interaction. When you or a recipient displays
            album artwork or presses play on a 30-second preview, the browser
            loads that image or audio stream directly from Apple’s servers (and
            clicking the Apple Music link opens Apple’s external site). Those
            direct requests are subject to Apple’s Privacy Policy.
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>4. Calendar Reminders (Google Calendar &amp; .ics)</h2>
        <p>
          When you seal a letter for a future date and choose Google Calendar or
          Apple / Outlook (.ics), the calendar link or .ics file is generated
          directly in your browser. We never connect to or access your calendar
          account. Once you save the reminder to your calendar, that event is
          governed by your calendar provider’s privacy policy.
        </p>
      </section>

      <section className="legal-section">
        <h2>5. Data Storage, Security &amp; Retention</h2>
        <p>
          Our server stores hashes of your desk token and Desk Code. It also
          stores an encrypted copy of your Desk Code so you can view it from
          your connected desk. Letters and attachments are
          stored in our application database and private storage, scoped to your
          Anonymous Desk and any private share links or QR codes you explicitly
          create. When you delete a letter or revoke a link, it is removed
          immediately from active service and encrypted system backups clear
          within 30 days.
        </p>
      </section>

      <section className="legal-section">
        <h2>6. Your Control &amp; Rights</h2>
        <p>
          You are always in control of your content. From{" "}
          <strong>My Letters</strong>, you can edit drafts, revoke any shared
          link or QR code immediately, delete letters you created, remove
          received letters from your shelf, or back up and restore your desk
          using your Desk Code. Clearing your browser cookies disconnects your
          browser from your Anonymous Desk (though any unrevoked letters remain
          accessible via your Desk Code or active share links until deleted).
        </p>
      </section>

      <section className="legal-section">
        <h2>7. Essential Cookies &amp; Browser Storage</h2>
        <p>
          We use only strictly necessary HTTP-only cookies to link your browser
          to your Anonymous Desk and minimal browser storage (such as
          Light/Night theme preference and interface state) needed for the desk
          to work smoothly. We do not use advertising cookies or cross-site
          behavioral trackers.
        </p>
      </section>

      <section className="legal-section">
        <h2>8. Privacy Inquiries</h2>
        <p>
          If you have any questions about this Privacy Policy or your stored
          data, please reach out to <ContactLink />.
        </p>
      </section>
    </div>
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
        <BackButton
          onClick={() => {
            if (window.history.length > 1) window.history.back();
            else location.hash = "";
          }}
        />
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
