"use client";

import Link from "next/link";

import { PageHeader } from "@/components/common/PageHeader";
import { useLanguage } from "@/components/language/LanguageProvider";
import {
  primaryButtonClassName,
  secondaryButtonClassName,
} from "@/components/pronunciation/PronunciationPanel";
import type { LocalizedText } from "@/lib/i18n";

type StatusPageProps = {
  eyebrow: LocalizedText;
  title: LocalizedText;
  description: LocalizedText;
  /** Shows "Try again" first when given (error pages). */
  onRetry?: () => void;
};

const copy = {
  retry: { en: "Try again", ja: "もう一度ためす" },
  home: { en: "Back to home", ja: "ホームにもどる" },
};

/**
 * Full-page message for the 404 and error pages (app/not-found.tsx,
 * app/error.tsx), inside the normal header, footer and theme.
 */
export function StatusPage({
  eyebrow,
  title,
  description,
  onRetry,
}: StatusPageProps) {
  const { text } = useLanguage();

  return (
    <div className="space-y-8">
      <PageHeader compact eyebrow={eyebrow} title={title} description={description} />
      <div className="flex flex-col gap-3 sm:flex-row">
        {onRetry ? (
          <button type="button" onClick={onRetry} className={primaryButtonClassName}>
            {text(copy.retry)}
          </button>
        ) : null}
        <Link
          href="/"
          className={onRetry ? secondaryButtonClassName : primaryButtonClassName}
        >
          {text(copy.home)}
        </Link>
      </div>
    </div>
  );
}
