import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="display text-4xl">Page not found</h1>
      <p className="mt-3 text-zinc-600">That route does not exist.</p>
      <Link href="/" className="mt-6 inline-block underline">
        Home
      </Link>
    </div>
  );
}
