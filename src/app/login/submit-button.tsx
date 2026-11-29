"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-action px-4 text-body font-semibold text-on-primary shadow-[0_12px_28px_-14px_rgba(163,70,42,0.6)] transition-[background-color,box-shadow,transform] duration-base hover:bg-action-hover active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "A entrar…" : "Entrar no terminal"}
      {!pending && (
        <span
          aria-hidden
          className="transition-transform duration-base group-hover:translate-x-1"
        >
          →
        </span>
      )}
    </button>
  );
}
