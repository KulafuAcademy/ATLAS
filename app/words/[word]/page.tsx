import { notFound } from "next/navigation";

import { WordDetail } from "@/components/words/WordDetail";
import { wordDetails } from "@/data/words/details";
import { getWordPage } from "@/lib/words/pages";
import { getSentenceTimings } from "@/lib/words/sentenceTimings";

type WordPageProps = {
  params: Promise<{
    word: string;
  }>;
};

export function generateStaticParams() {
  return wordDetails.map((detail) => ({ word: detail.word }));
}

export default async function WordPage({ params }: WordPageProps) {
  const { word } = await params;
  const page = getWordPage(decodeURIComponent(word).toLowerCase());

  if (!page) {
    notFound();
  }

  const sentenceTimings = await getSentenceTimings(
    page.detail.word,
    page.detail.senses.flatMap((sense) => sense.examples.map((example) => example.en)),
  );

  return <WordDetail {...page} sentenceTimings={sentenceTimings} />;
}
