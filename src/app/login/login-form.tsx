"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";
import { SubmitButton } from "./submit-button";

const initialState: LoginState = undefined;

export function LoginForm() {
  const [state, formAction] = useActionState(login, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="email"
          className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-subdued"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="tu@aempresa.pt"
          className="min-h-12 rounded-md border border-border bg-surface-1/70 px-3.5 text-body text-ink placeholder:text-ink-subdued transition-[border-color,box-shadow] duration-base focus:border-action focus:outline-none focus:shadow-[0_0_0_3px_rgba(209,254,73,0.16)]"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="password"
          className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-subdued"
        >
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className="min-h-12 rounded-md border border-border bg-surface-1/70 px-3.5 text-body text-ink placeholder:text-ink-subdued transition-[border-color,box-shadow] duration-base focus:border-action focus:outline-none focus:shadow-[0_0_0_3px_rgba(209,254,73,0.16)]"
        />
      </div>

      <p aria-live="polite" className="min-h-5 text-body text-error">
        {state?.error}
      </p>

      <SubmitButton />
    </form>
  );
}
