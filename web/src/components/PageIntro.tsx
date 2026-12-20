import type { ReactNode } from "react";

export function PageIntro({
  eyebrow, title, description, children,
}: {
  eyebrow: string;
  title: ReactNode;
  description: string;
  children?: ReactNode;
}) {
  return (
    <section className="shell page-intro">
      <div className="eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      <p className="lead">{description}</p>
      {children}
    </section>
  );
}
