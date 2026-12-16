"use client";

import Image from "next/image";

import { useLanguage } from "@/components/language/LanguageProvider";

// Each image shows both sounds side by side: left half, then right half.
const articulationGuides = {
  "r-vs-l": {
    image: "/images/r-l-tongue-position-mouth-only.webp",
    left: {
      title: { en: "R: Keep the tongue tip free", ja: "R：舌先を浮かせる" },
      detail: {
        en: "Lift it toward the roof without touching.",
        ja: "上あごに近づけますが、どこにも触れさせません。",
      },
    },
    right: {
      title: { en: "L: Touch the tongue tip", ja: "L：舌先をつける" },
      detail: {
        en: "Touch just behind the upper front teeth.",
        ja: "上の前歯のすぐ後ろに舌先をつけます。",
      },
    },
  },
  "b-v": {
    image: "/images/b-v-articulation.webp",
    left: {
      title: { en: "B: Close both lips", ja: "B：唇を閉じる" },
      detail: {
        en: "Close both lips, then release the air.",
        ja: "上下の唇を閉じてから、一気に開きます。",
      },
    },
    right: {
      title: { en: "V: Teeth on the lower lip", ja: "V：下唇に歯を当てる" },
      detail: {
        en: "Rest the upper teeth lightly on the lower lip.",
        ja: "上の前歯を下唇に軽く当てて震わせます。",
      },
    },
  },
  "s-sh": {
    image: "/images/s-sh-articulation.webp",
    left: {
      title: { en: "S: Keep the tongue forward", ja: "S：舌を前に置く" },
      detail: {
        en: "Keep the tip behind the lower teeth and send a narrow stream of air.",
        ja: "舌先を下の前歯の後ろに置き、細く息を出します。",
      },
    },
    right: {
      title: { en: "SH: Move the tongue back", ja: "SH：舌を少し奥へ" },
      detail: {
        en: "Raise the tongue farther back and round the lips slightly.",
        ja: "舌を少し奥へ上げ、唇を軽く丸めます。",
      },
    },
  },
  "short-i-long-e": {
    image: "/images/i-e-articulation.webp",
    left: {
      title: {
        en: "Short I: Lower and relaxed",
        ja: "短いI：少し低く、力を抜く",
      },
      detail: {
        en: "Raise the front of the tongue with a slightly open jaw.",
        ja: "舌の前を上げつつ、口を少し開けます。",
      },
    },
    right: {
      title: { en: "Long E: Raise the tongue", ja: "長いE：舌を高く上げる" },
      detail: {
        en: "Raise the tongue higher and spread the lips gently.",
        ja: "舌の前をさらに高くし、唇を横に広げます。",
      },
    },
  },
  th: {
    image: "/images/th-s-articulation.webp",
    left: {
      title: { en: "TH: Tongue between the teeth", ja: "TH：舌先を歯の間へ" },
      detail: {
        en: "Place the tongue tip gently between the front teeth.",
        ja: "舌先を上下の前歯の間に軽く出します。",
      },
    },
    right: {
      title: {
        en: "Unlike S: Tongue behind the teeth",
        ja: "Sとの違い：舌は歯の後ろ",
      },
      detail: {
        en: "For S, the tongue stays inside behind the teeth.",
        ja: "Sでは舌を外へ出しません。位置の違いを確認しましょう。",
      },
    },
  },
  "final-consonants": {
    image: "/images/final-consonant-articulation.webp",
    left: {
      title: { en: "Stop on the consonant", ja: "子音で止める" },
      detail: {
        en: "Finish the final consonant and stop the sound.",
        ja: "最後の子音を作った位置で、音を短く止めます。",
      },
    },
    right: {
      title: { en: "Do not add a vowel", ja: "母音を足さない" },
      detail: {
        en: "Do not reopen the mouth for an extra vowel sound.",
        ja: "子音のあとに口を開き直して、余分な母音を続けないようにします。",
      },
    },
  },
} as const;

const articulationCopy = {
  en: { eyebrow: "Compare how your mouth moves" },
  ja: { eyebrow: "口の使い方を比べよう" },
};


export function ArticulationGuide({ categoryId }: { categoryId: string }) {
  const { language, text } = useLanguage();
  const guide =
    articulationGuides[categoryId as keyof typeof articulationGuides];

  if (!guide) return null;

  return (
    <section className="space-y-4 border border-white/10 bg-white/[0.02] p-5 sm:p-7">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
        {articulationCopy[language].eyebrow}
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {(["left", "right"] as const).map((side) => (
          <ArticulationPanel
            key={side}
            image={guide.image}
            side={side}
            title={text(guide[side].title)}
            detail={text(guide[side].detail)}
          />
        ))}
      </div>
    </section>
  );
}

function ArticulationPanel({
  image,
  side,
  title,
  detail,
}: {
  image: string;
  side: "left" | "right";
  title: string;
  detail: string;
}) {
  return (
    <article className="overflow-hidden border border-white/10 bg-black">
      <div className="relative aspect-square overflow-hidden">
        {/* The image holds both sounds side by side; show only this panel's half. */}
        <Image
          src={image}
          alt={`${title}. ${detail}`}
          width={1774}
          height={887}
          className={`absolute top-0 h-full w-[200%] max-w-none ${
            side === "left" ? "left-0" : "right-0"
          }`}
          sizes="(min-width: 768px) 624px, 100vw"
        />
      </div>
      <div className="space-y-1 border-t border-white/10 p-4">
        <h3 className="font-semibold text-white">{title}</h3>
        <p className="text-sm leading-6 text-white/75">{detail}</p>
      </div>
    </article>
  );
}
