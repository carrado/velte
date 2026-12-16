import { cn } from "@/lib/utils";

// A centred, chrome-free message for the public invitation pages (loading,
// invalid link, expired link, already done). No header, no sidebar: the
// visitor arrived from an SMS or email and has no Velte account.
export function StandaloneNotice({
  title,
  children,
  tone = "neutral",
}: {
  title: string;
  children?: React.ReactNode;
  tone?: "neutral" | "success" | "warning";
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-5 py-16">
      <div className="max-w-sm text-center">
        <img
          src="/velte_v.png"
          alt="Velte"
          className="mx-auto mb-5 h-10 w-auto select-none"
        />
        <h1
          className={cn(
            "text-xl font-extrabold tracking-tight text-balance",
            tone === "success" && "text-emerald-700 dark:text-emerald-400",
            tone === "warning" && "text-ink",
            tone === "neutral" && "text-ink",
          )}
        >
          {title}
        </h1>
        {children && (
          <div className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-ink/70">
            {children}
          </div>
        )}
      </div>
    </main>
  );
}
