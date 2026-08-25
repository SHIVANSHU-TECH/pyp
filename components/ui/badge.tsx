import { cn } from "@/lib/utils";

export function Badge({
  className,
  tone = "default",
  ...props
}: React.ComponentProps<"span"> & {
  tone?: "default" | "live" | "available" | "warn" | "muted";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        tone === "default" && "bg-zinc-900 text-white",
        tone === "live" && "bg-lime-300 text-zinc-950",
        tone === "available" && "bg-emerald-50 text-emerald-800",
        tone === "warn" && "bg-amber-100 text-amber-900",
        tone === "muted" && "bg-zinc-100 text-zinc-600",
        className,
      )}
      {...props}
    />
  );
}
