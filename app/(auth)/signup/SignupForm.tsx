"use client";
import FieldError from "@components/forms/FieldError";
import PasswordField from "@components/forms/PasswordField";
import useValidatedForm from "@components/forms/useValidatedForm";
import Icon from "@components/Icon";
import LoadingCircle from "@components/LoadingCircle";
import StatusNotice from "@components/StatusNotice";
import { requestJson } from "@lib/clientApi";
import {
  emailError,
  passwordError,
  usernameError,
} from "@lib/formValidation";
import { getApiMessage, getCaughtErrorMessage } from "@lib/ui";
import Link from "next/link";
import { useState } from "react";
const initialState = {
  username: "",
  email: "",
  password: "",
  role: "jobseeker",
};
const accountTypeOptions = [
  {
    value: "jobseeker",
    label: "A Job",
    description: "Find & apply to roles",
    icon: "briefcase",
  },
  {
    value: "employer",
    label: "Candidates",
    description: "Post jobs & hire talent",
    icon: "user",
  },
];
function validateSignupForm(form) {
  return {
    username: usernameError(form.username),
    email: emailError(form.email),
    password: passwordError(form.password),
    role: ["jobseeker", "employer"].includes(form.role)
      ? ""
      : "Choose a valid account type.",
  };
}
export default function SignupForm({ initialEmail = "" }) {
  const { form, markTouched, prepareSubmit, resetForm, updateField: setFieldValue, visibleErrors } = useValidatedForm({
    ...initialState,
    email: initialEmail,
  }, validateSignupForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [createdEmail, setCreatedEmail] = useState("");
  const [resendNotice, setResendNotice] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  function updateField(field, value) {
    setFieldValue(field, value);
    setError("");
    setSuccess("");
    setResendNotice("");
  }
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!prepareSubmit()) {
      return;
    }
    setIsSubmitting(true);
    try {
      const body = await requestJson(
        "/auth/signup",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        },
        "Unable to create account",
      );
      setCreatedEmail(form.email.trim().toLowerCase());
      setSuccess(
        getApiMessage(body, "Account created. Please confirm your email."),
      );
      resetForm(initialState);
    } catch (caughtError) {
      setError(getCaughtErrorMessage(caughtError, "Unable to reach the server. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }
  async function resendConfirmation() {
    if (!createdEmail) {
      return;
    }
    setIsResending(true);
    setError("");
    setResendNotice("");
    try {
      const body = await requestJson(
        "/auth/resend-confirmation",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: createdEmail }),
        },
        "Unable to resend confirmation email.",
      );
      setResendNotice(getApiMessage(body, "Confirmation email sent."));
    } catch (caughtError) {
      setError(getCaughtErrorMessage(caughtError, "Unable to resend confirmation email."));
    } finally {
      setIsResending(false);
    }
  }
  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="site-border site-card site-elevated rounded-lg border p-4"
    >
      <label className="site-soft block text-xs font-medium">
        Username
        <input
          type="text"
          value={form.username}
          onChange={(event) => updateField("username", event.target.value)}
          onBlur={() => markTouched("username")}
          aria-invalid={Boolean(visibleErrors.username)}
          aria-describedby={
            visibleErrors.username ? "signup-username-error" : undefined
          }
          className="site-field mt-1.5 w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
          placeholder="yourname"
          minLength={3}
          maxLength={50}
          autoComplete="username"
          required
        />
        <FieldError
          id="signup-username-error"
          message={visibleErrors.username}
        />
      </label>

      <label className="site-soft mt-4 block text-xs font-medium">
        Email
        <input
          type="email"
          value={form.email}
          onChange={(event) => updateField("email", event.target.value)}
          onBlur={() => markTouched("email")}
          aria-invalid={Boolean(visibleErrors.email)}
          aria-describedby={
            visibleErrors.email ? "signup-email-error" : undefined
          }
          className="site-field mt-1.5 w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
        <FieldError id="signup-email-error" message={visibleErrors.email} />
      </label>

      <label className="site-soft mt-4 block text-xs font-medium">
        Password
        <PasswordField
          value={form.password}
          onChange={(event) => updateField("password", event.target.value)}
          onBlur={() => markTouched("password")}
          aria-invalid={Boolean(visibleErrors.password)}
          aria-describedby={
            visibleErrors.password ? "signup-password-error" : undefined
          }
          containerClassName="mt-1.5"
          className="site-field w-full rounded-md border px-3 py-2 text-sm focus:outline-none"
          placeholder="At least 8 characters"
          minLength={8}
          maxLength={50}
          autoComplete="new-password"
          required
        />
        <FieldError
          id="signup-password-error"
          message={visibleErrors.password}
        />
      </label>

      <fieldset
        className="site-soft mt-5 block text-xs font-medium"
        onBlur={() => markTouched("role")}
      >
        <legend className="text-xs font-semibold">I am looking for...</legend>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
          {accountTypeOptions.map((option) => {
            const isSelected = form.role === option.value;
            return (
              <label
                key={option.value}
                className={`group relative flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 transition duration-150 ${
                  isSelected
                    ? "border-(--site-accent) bg-(--site-subtle-bg)/55 ring-1 ring-(--site-accent)"
                    : "site-border site-panel/60 hover:-translate-y-0.5 hover:border-(--site-accent)/70"
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={option.value}
                  checked={isSelected}
                  onChange={() => updateField("role", option.value)}
                  className="sr-only"
                />

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${
                      isSelected
                        ? "bg-(--site-accent) text-(--site-button-fg)"
                        : "site-border site-card border text-(--site-muted) group-hover:text-(--site-accent)"
                    }`}
                  >
                    <Icon name={option.icon} />
                  </span>

                  <span
                    aria-hidden="true"
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-full border transition ${
                      isSelected
                        ? "border-(--site-accent) bg-(--site-accent) text-(--site-button-fg)"
                        : "site-border bg-(--site-card)"
                    }`}
                  >
                    {isSelected ? (
                      <svg
                        viewBox="0 0 16 16"
                        className="h-3 w-3"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                      </svg>
                    ) : null}
                  </span>
                </div>

                <div className="mt-3">
                  <span className="block text-sm font-bold text-(--site-fg)">
                    {option.label}
                  </span>
                  <span className="site-muted mt-0.5 block text-[11px] leading-4">
                    {option.description}
                  </span>
                </div>
              </label>
            );
          })}
        </div>
        <FieldError id="signup-role-error" message={visibleErrors.role} />
      </fieldset>

      <StatusNotice className="mt-4 text-xs">{error}</StatusNotice>
      <StatusNotice className="mt-4 text-xs" tone="success">
        {success}
      </StatusNotice>
      {createdEmail ? (
        <div className="mt-3">
          <button
            type="button"
            onClick={resendConfirmation}
            disabled={isResending}
            className="site-border site-field inline-flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold disabled:opacity-70"
          >
            {isResending ? (
              <LoadingCircle
                className="h-3.5 w-3.5"
                label="Sending verification email"
              />
            ) : null}
            {isResending ? "Sending" : "Resend verification email"}
          </button>
          <StatusNotice className="mt-2 text-xs" tone="success">
            {resendNotice}
          </StatusNotice>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="site-button mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed"
      >
        {isSubmitting ? (
          <LoadingCircle className="h-3.5 w-3.5" label="Creating account" />
        ) : null}
        {isSubmitting ? "Creating account" : "Create Account"}
      </button>

      <p className="site-muted mt-4 text-center text-xs">
        Have an account?{" "}
        <Link
          href="/login"
          className="site-accent font-semibold underline-offset-4 hover:underline"
        >
          Login
        </Link>
      </p>
    </form>
  );
}
