import { splitWords } from "@/lib/wordTimings";

import { spokenWordClassName } from "./useSpokenWord";

/**
 * Plain sentence text with the word being spoken highlighted. `activeWord`
 * counts words only (sentenceWords in lib/wordTimings.ts).
 */
export function SpokenText({
  text,
  activeWord,
}: {
  text: string;
  activeWord: number | null;
}) {
  return splitWords(text).map((part, index) =>
    index % 2 === 1 && (index - 1) / 2 === activeWord ? (
      <span key={index} className={spokenWordClassName}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}
