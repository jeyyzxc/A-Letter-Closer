import React, { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, CircleAlert, Eye, EyeOff } from "lucide-react";
import { api } from "../api/client";
import { AUTH_POLICY, passwordErrors } from "../../shared/security.mjs";
import { SignOutIcon, StationeryDialog, useAction } from "./ui";
import { useToast } from "./Toast";
import "../styles/workspace.css";
import "../styles/account.css";

const emptyPasswords = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

function PasswordField({
  name,
  label,
  placeholder,
  value,
  change,
  error,
  onBlur,
  hint,
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Toggle = visible ? EyeOff : Eye;
  const errorId = id + "-error";
  const hintId = hint ? id + "-hint" : undefined;
  return (
    <div className="security-field">
      <label htmlFor={id}>{label}</label>
      <div className="security-input">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          autoComplete={
            name === "currentPassword" ? "current-password" : "new-password"
          }
          required
          maxLength={AUTH_POLICY.passwordMax}
          value={value}
          onChange={(event) => change(event.target.value)}
          onBlur={onBlur}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hintId}
        />
        <button
          type="button"
          className="stationery-button is-quiet password-visibility"
          aria-label={`${visible ? "Hide" : "Show"} ${name === "confirmPassword" ? "password confirmation" : label.toLowerCase()}`}
          aria-controls={id}
          onClick={() => setVisible(!visible)}
        >
          <Toggle aria-hidden="true" />
        </button>
      </div>
      {error ? (
        <p className="field-error" id={errorId} role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p className="field-hint" id={hintId}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function PasswordForm({ owner, hasPassword, onSaved, action }) {
  const [values, setValues] = useState(emptyPasswords);
  const [touched, setTouched] = useState({});
  const form = useRef(null);
  const { run, busy, error, clearError } = action;
  const errors = passwordErrors(values, hasPassword);
  const errorField = error?.field;

  useEffect(() => {
    if (errorField) form.current?.elements.namedItem(errorField)?.focus();
  }, [errorField]);

  function field(name, label, placeholder, hint) {
    const errorMessage =
      errorField === name ? error.message : touched[name] && errors[name];
    return (
      <PasswordField
        name={name}
        label={label}
        placeholder={placeholder}
        value={values[name]}
        hint={hint}
        error={errorMessage}
        change={(value) => {
          clearError();
          setValues((previous) => ({ ...previous, [name]: value }));
        }}
        onBlur={(event) => {
          if (values[name] && event.relatedTarget?.type !== "submit") {
            setTouched((previous) => ({ ...previous, [name]: true }));
          }
        }}
      />
    );
  }

  function submit(event) {
    event.preventDefault();
    clearError();
    const firstError = Object.keys(errors)[0];
    if (firstError) {
      setTouched({
        currentPassword: true,
        newPassword: true,
        confirmPassword: true,
      });
      form.current.elements.namedItem(firstError)?.focus();
      return;
    }
    run(async () => {
      await api("password", {
        account: owner,
        currentPassword: hasPassword ? values.currentPassword : undefined,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      onSaved();
    });
  }

  return (
    <section
      className="account-card password-card"
      aria-labelledby="manage-password"
    >
      <h2 id="manage-password">
        {hasPassword ? "Password" : "Create a password"}
      </h2>
      {!hasPassword && (
        <p className="password-lead">
          Set a password to sign in with your email.
        </p>
      )}
      <form noValidate ref={form} onSubmit={submit}>
        <input
          type="hidden"
          name="username"
          value={owner}
          autoComplete="username"
        />
        <fieldset disabled={busy}>
          {hasPassword &&
            field(
              "currentPassword",
              "Current password",
              "Enter current password",
            )}
          {field(
            "newPassword",
            "New password",
            "Enter a new password",
            `At least ${AUTH_POLICY.passwordMin} characters.`,
          )}
          {field(
            "confirmPassword",
            "Confirm new password",
            "Re-enter new password",
          )}
          {error && !errorField && (
            <p role="alert" className="account-inline-alert">
              <CircleAlert aria-hidden="true" />
              <span>{error.message}</span>
            </p>
          )}
          <div className="password-actions">
            <button
              className="stationery-button primary"
              type="submit"
              aria-busy={busy}
            >
              {busy
                ? "Saving…"
                : hasPassword
                  ? "Update password"
                  : "Create password"}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}

function DeleteAccountDialog({ owner, hasPassword, close, onDeleted }) {
  const [verification, setVerification] = useState("");
  const { run, error, clearError, busy } = useAction();
  const form = useRef(null);
  const canSubmit = hasPassword
    ? Boolean(verification)
    : verification === "DELETE";

  useEffect(() => {
    if (error) form.current?.querySelector("input[required]")?.focus();
  }, [error]);

  function change(value) {
    clearError();
    setVerification(value);
  }

  function submit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    run(async () => {
      await api("delete-account", {
        account: owner,
        confirmDelete: true,
        ...(hasPassword
          ? { password: verification }
          : { confirmation: verification }),
      });
      onDeleted();
    });
  }

  return (
    <StationeryDialog
      title="Delete your account?"
      descriptionId="delete-consequences"
      className="account-deletion"
      cancel={() => {
        if (!busy) close();
      }}
    >
      <p id="delete-consequences">
        This permanently deletes your account, letters, and attachments. All
        shared links and QR codes will stop working. This can’t be undone.
      </p>
      <form ref={form} noValidate onSubmit={submit}>
        <fieldset disabled={busy}>
          {hasPassword ? (
            <>
              <input
                type="hidden"
                name="username"
                value={owner}
                autoComplete="username"
              />
              <PasswordField
                name="currentPassword"
                label="Current password"
                placeholder="Enter your current password"
                value={verification}
                change={change}
                error={error?.message}
              />
            </>
          ) : (
            <div className="security-field">
              <label htmlFor="delete-confirmation">
                Type DELETE to confirm
              </label>
              <input
                id="delete-confirmation"
                placeholder="DELETE"
                value={verification}
                autoComplete="off"
                spellCheck={false}
                autoCapitalize="characters"
                onChange={(event) => change(event.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "delete-error" : undefined}
                required
              />
              {error && (
                <p id="delete-error" className="field-error" role="alert">
                  {error.message}
                </p>
              )}
            </div>
          )}
          <div className="dialog-actions">
            <button type="button" className="stationery-button" onClick={close}>
              Cancel
            </button>
            <button
              type="submit"
              className="stationery-button danger"
              aria-busy={busy}
              disabled={!canSubmit || busy}
            >
              {busy ? "Deleting…" : "Permanently delete account"}
            </button>
          </div>
        </fieldset>
      </form>
    </StationeryDialog>
  );
}

export function AccountPrivacy({
  owner,
  initial,
  onBack,
  signOut,
  signingOut = false,
  onDeleted,
}) {
  const [hasPassword, setHasPassword] = useState(initial.hasPassword);
  const [passwordVersion, setPasswordVersion] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const action = useAction();
  const toast = useToast();

  return (
    <div className="account-studio">
      {onBack && (
        <div className="account-nav-bar">
          <button
            type="button"
            className="stationery-button account-back"
            disabled={signingOut || action.busy}
            onClick={onBack}
          >
            <ArrowLeft aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>
      )}
      <header className="account-header">
        <div className="account-header-copy">
          <h1>Account</h1>
          <p className="account-owner">{owner}</p>
        </div>
        {signOut && (
          <button
            type="button"
            className="stationery-button account-signout"
            disabled={signingOut || action.busy}
            aria-busy={signingOut || undefined}
            onClick={signOut}
          >
            <SignOutIcon />
            <span>{signingOut ? "Signing out…" : "Sign out"}</span>
          </button>
        )}
      </header>

      <PasswordForm
        key={passwordVersion}
        action={action}
        owner={owner}
        hasPassword={hasPassword}
        onSaved={() => {
          setHasPassword(true);
          setPasswordVersion((version) => version + 1);
          toast.success(hasPassword ? "Password updated" : "Password created");
        }}
      />

      <section
        className="account-deletion-row"
        aria-labelledby="delete-account-heading"
      >
        <div className="account-deletion-copy">
          <h2 id="delete-account-heading">Delete account</h2>
          <p>Permanently remove your account, letters, and attachments.</p>
        </div>
        <button
          type="button"
          className="stationery-button is-remove account-delete-trigger"
          aria-haspopup="dialog"
          disabled={action.busy}
          onClick={() => setConfirming(true)}
        >
          Delete account
        </button>
      </section>

      <p className="account-footnote">
        Shared links and QR codes stop working the moment a letter or account is
        deleted; encrypted backups clear within 30 days.
      </p>

      {confirming && (
        <DeleteAccountDialog
          owner={owner}
          hasPassword={hasPassword}
          close={() => setConfirming(false)}
          onDeleted={() => {
            toast.success("Account deleted.");
            onDeleted();
          }}
        />
      )}
    </div>
  );
}
