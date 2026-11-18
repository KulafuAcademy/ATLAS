"use client";

import { useLanguage } from "@/components/language/LanguageProvider";

const MODEL_URL = "https://huggingface.co/anyspeech/zipa-large-crctc-500k";
const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
const PAPER_URL = "https://arxiv.org/abs/2505.23170";

const linkClass = "underline decoration-white/30 underline-offset-2 transition hover:text-white";

/**
 * Attribution for the ZIPA model used by the pronunciation checker.
 * CC BY 4.0 requires: credit to the creator, a link to the material,
 * the license name with a link to it, and a note on whether changes were made.
 */
export function SiteFooter() {
  const { text } = useLanguage();

  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto max-w-6xl px-6 py-8 text-xs leading-relaxed text-white/50 md:px-10">
        <p>
          {text({
            en: "Pronunciation scoring uses ",
            ja: "発音採点には ",
          })}
          <a href={MODEL_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
            ZIPA (anyspeech/zipa-large-crctc-500k)
          </a>
          {text({
            en: " by Jian Zhu, Farhan Samir, Eleanor Chodroff and David R. Mortensen (",
            ja: "（作成者: Jian Zhu, Farhan Samir, Eleanor Chodroff, David R. Mortensen、",
          })}
          <a href={PAPER_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {text({ en: "paper", ja: "論文" })}
          </a>
          {text({
            en: "), licensed under ",
            ja: "）を使用しています。ライセンス: ",
          })}
          <a href={LICENSE_URL} target="_blank" rel="license noopener noreferrer" className={linkClass}>
            CC BY 4.0
          </a>
          {text({
            en: ". The model is used without modification; ATLAS is not endorsed by its authors.",
            ja: "。モデルは改変せずに使用しています。ATLAS は作成者による推奨を受けたものではありません。",
          })}
        </p>
      </div>
    </footer>
  );
}
