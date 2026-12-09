import { proxyAnalyze } from "@/lib/pronunciation/proxy";

export function POST(request: Request) {
  return proxyAnalyze(request, "/analyze-word");
}
