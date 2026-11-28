"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-action px-4 text-body font-semibold text-on-primary shadow-[0_0_0_1px_rgba(209,254,73,0.4),0_14px_40px_-14px_rgba(209,254,73,0.7)] transition-[background-color,box-shadow,transform] duration-base hover:bg-action-hover active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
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
