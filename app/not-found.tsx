import { StatusPage } from "@/components/common/StatusPage";

// Shown for any URL that matches no page, and wherever notFound() is called.
// Renders inside the root layout, so the header, theme and language apply.
export default function NotFound() {
  return (
    <StatusPage
      eyebrow={{ en: "404 · Page not found", ja: "404・ページが見つかりません" }}
      title={{
        en: "We couldn't find that page.",
        ja: "このページは見つかりませんでした。",
      }}
      description={{
        en: "The link may be old or mistyped. Go back to the home page to keep practicing.",
        ja: "リンクが古いか、まちがっているかもしれません。ホームにもどって練習を続けましょう。",
      }}
    />
  );
}
