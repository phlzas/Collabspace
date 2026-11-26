"use client";

import { useParams } from "next/navigation";
import { PageHeading } from "@/components/common/page-heading";
import {
  AiForm,
  AuditSection,
  ChatForm,
  isSectionKey,
  MeetingsForm,
  NotificationsForm,
  PasswordForm,
  ProfileForm,
  RoleGuard,
  sections,
  SettingsNav,
  UsersSection,
  WorkspaceForm,
  type SectionKey,
} from "@/features/settings";

function assertNever(value: never): never {
  throw new Error(`Unhandled settings section: ${String(value)}`);
}

function SectionContent({ section }: { readonly section: SectionKey }) {
  switch (section) {
    case "profile":
      return <ProfileForm />;
    case "password":
      return <PasswordForm />;
    case "notifications":
      return <NotificationsForm />;
    case "workspace":
      return <WorkspaceForm />;
    case "meetings":
      return <MeetingsForm />;
    case "chat":
      return <ChatForm />;
    case "users":
      return <UsersSection />;
    case "ai":
      return <AiForm />;
    case "audit":
      return <AuditSection />;
    default:
      return assertNever(section);
  }
}

export default function SettingsPage() {
  const params = useParams<{ section: string }>();
  const requested = params.section ?? "profile";
  const section: SectionKey = isSectionKey(requested) ? requested : "profile";
  const config = sections[section];

  return (
    <>
      <PageHeading
        eyebrow="PREFERENCES"
        title={config.title}
        description={config.description}
      />
      <div className="settings-layout">
        <SettingsNav active={section} />
        <section className="panel settings-content" aria-label={config.title}>
          {config.gate === undefined ? (
            <SectionContent section={section} />
          ) : (
            <RoleGuard action={config.gate} label={config.title.toLowerCase()}>
              <SectionContent section={section} />
            </RoleGuard>
          )}
        </section>
      </div>
    </>
  );
}
