import { TopNav } from "@/components/layout/top-nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <><TopNav/><main className="app-main">{children}</main></>;
}
