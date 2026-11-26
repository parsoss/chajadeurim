import type { ReactNode } from "react";

export function StatusView({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="status-shell container-shell">
      <span className="status-symbol mb-7">{icon}</span>
      <h1 className="text-[28px] font-semibold leading-snug tracking-[-0.05em] sm:text-[34px]">
        {title}
      </h1>
      {description ? (
        <p className="mb-8 mt-4 max-w-[370px] text-sm leading-7 text-muted-foreground">
          {description}
        </p>
      ) : null}
      <div
        className={`flex flex-wrap justify-center gap-3${description ? "" : " mt-8"}`}
      >
        {children}
      </div>
    </div>
  );
}
