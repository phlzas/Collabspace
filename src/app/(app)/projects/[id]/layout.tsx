import { ProjectTabs } from "@/features/projects/project-tabs";

export default function ProjectLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="project-layout">
      <ProjectTabs />
      {children}
    </div>
  );
}
