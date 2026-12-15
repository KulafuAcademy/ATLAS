"use client";

import { useLanguage } from "@/components/language/LanguageProvider";

const MODEL_URL = "https://huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft";
const LICENSE_URL = "https://www.apache.org/licenses/LICENSE-2.0";
const PAPER_URL = "https://arxiv.org/abs/2109.11680";
// Notices for the code and fonts sent to the browser, made by npm run licenses.
const NOTICES_URL = "/third-party-licenses.txt";

const linkClass = "underline decoration-white/30 underline-offset-2 transition hover:text-white";

/**
 * Attribution for the wav2vec2 phoneme model used by the pronunciation
 * server. Apache 2.0 asks for a link to the license, the original
 * attribution kept, and a note of any changes (none: the weights are used
 * as published).
 */
export function SiteFooter() {
  const { text } = useLanguage();

  return (
    <footer className="border-t border-white/10">
      {/* Pixel sizes, so the footer keeps its size when the root font size grows on wide screens. */}
      <div className="mx-auto max-w-[1152px] px-[24px] py-[32px] text-[12px] leading-relaxed text-white/75 md:px-[40px]">
        <p>
          {text({
            en: "Pronunciation scoring uses ",
            ja: "発音採点には ",
          })}
          <a href={MODEL_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
            wav2vec 2.0 (facebook/wav2vec2-lv-60-espeak-cv-ft)
          </a>
          {text({
            en: " by Qiantong Xu, Alexei Baevski and Michael Auli, Meta AI (",
            ja: "（作成者: Qiantong Xu, Alexei Baevski, Michael Auli（Meta AI）、",
          })}
          <a href={PAPER_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {text({ en: "paper", ja: "論文" })}
          </a>
          {text({
            en: "), licensed under the ",
            ja: "）を使用しています。ライセンス: ",
          })}
          <a href={LICENSE_URL} target="_blank" rel="license noopener noreferrer" className={linkClass}>
            Apache License 2.0
          </a>
          {text({
            en: ". The model weights are used without modification; ATLAS is not endorsed by its authors.",
            ja: "。モデルの重みは改変せずに使用しています。ATLAS は作成者による推奨を受けたものではありません。",
          })}
        </p>
        <p className="mt-[8px]">
          <a href={NOTICES_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {text({ en: "Open-source licenses", ja: "オープンソースライセンス" })}
          </a>
        </p>
      </div>
    </footer>
  );
}
