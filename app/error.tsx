"use client"; // Error boundaries must be Client Components.

import { useEffect } from "react";

import { StatusPage } from "@/components/common/StatusPage";

// Catches an error thrown while rendering a page. The root layout (header,
// footer, theme, language) stays in place; errors in the layout itself go
// to app/global-error.tsx instead.
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      eyebrow={{ en: "Something went wrong", ja: "エラーが発生しました" }}
      title={{
        en: "This page couldn't load.",
        ja: "このページを表示できませんでした。",
      }}
      description={{
        en: "Try again. If it keeps happening, go back to the home page.",
        ja: "もう一度ためしてください。何度も起きる場合は、ホームにもどってください。",
      }}
      onRetry={retry}
    />
  );
}
