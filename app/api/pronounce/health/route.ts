import { proxyHealth } from "@/lib/pronunciation/proxy";

export const dynamic = "force-dynamic";

export function GET() {
  return proxyHealth();
}
