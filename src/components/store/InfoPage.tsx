import type { ReactNode } from "react";
import { StoreLayout } from "./StoreLayout";

export function InfoPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <StoreLayout>
      <div className="mx-auto max-w-3xl px-4 py-14">
        <h1 className="text-5xl font-bold uppercase">{title}</h1>
        <div className="mt-6 space-y-4 leading-relaxed text-muted-foreground">{children}</div>
      </div>
    </StoreLayout>
  );
}
