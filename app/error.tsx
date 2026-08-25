"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="display text-4xl">Something went wrong</h1>
      <button type="button" className="mt-6 underline" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
