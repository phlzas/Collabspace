import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { TopNav } from "@/components/layout/top-nav";
import { decideRouteAccess } from "@/lib/auth/route-access";
import { getServerSessionVerification } from "@/lib/auth/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const requestHeaders = await headers();
  const rawPath = requestHeaders.get("x-collabspace-path") ?? "/";
  const separator = rawPath.indexOf("?");
  const pathname = separator === -1 ? rawPath : rawPath.slice(0, separator);
  const search = separator === -1 ? "" : rawPath.slice(separator);

  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost";
  const baseUrl = `${protocol}://${host}`;

  const session = await getServerSessionVerification();
  const decision = decideRouteAccess({ pathname, search, baseUrl, session });
  if (decision.kind === "redirect") {
    redirect(decision.url);
  }

  return <><TopNav/><main className="app-main">{children}</main></>;
}
