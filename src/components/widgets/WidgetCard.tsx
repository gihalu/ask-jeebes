import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { SourceButton } from "@/components/source/SourceButton";
import type { SourceId } from "@/lib/source-files";

interface WidgetCardProps {
  id: string;
  icon: LucideIcon;
  title: string;
  /** One line under the title that says what the panel shows. */
  description?: string;
  /** The file behind this panel, shown in View code mode. */
  source: SourceId;
  children: ReactNode;
}

/** The shared frame every details panel sits in. */
export function WidgetCard({
  id,
  icon: Icon,
  title,
  description,
  source,
  children,
}: WidgetCardProps) {
  const headingId = `${id}-heading`;
  return (
    <section
      aria-labelledby={headingId}
      data-source={source}
      className="w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl sm:p-8"
    >
      <header className="mb-6 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-2.5">
          <Icon aria-hidden className="h-6 w-6 shrink-0 text-amber-400" />
          <h2
            id={headingId}
            className="font-serif text-2xl font-semibold tracking-wide text-slate-100"
          >
            {title}
          </h2>
          <SourceButton id={source} className="ml-auto" />
        </div>
        {description && (
          <p className="mt-2 text-base text-slate-400">{description}</p>
        )}
      </header>
      {children}
    </section>
  );
}
