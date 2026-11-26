import type { ReactNode } from "react";
import { PageHeading } from "./page-heading";

export interface PageHeaderProps {
  readonly eyebrow?: string;
  readonly title: string;
  readonly description?: string;
  readonly action?: ReactNode;
}

/** Plan-named alias for the established Figma page heading. */
export function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <PageHeading
      {...(eyebrow === undefined ? {} : { eyebrow })}
      title={title}
      {...(description === undefined ? {} : { description })}
      {...(action === undefined ? {} : { action })}
    />
  );
}
