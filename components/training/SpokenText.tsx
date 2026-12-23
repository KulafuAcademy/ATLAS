import { spokenWordClassName } from "./useSpokenWord";

/**
 * Plain sentence text with the word being spoken highlighted. `activeWord`
 * counts words only (sentenceWords in lib/twisterTimings.ts).
 */
export function SpokenText({
  text,
  activeWord,
}: {
  text: string;
  activeWord: number | null;
}) {
  // split keeps the captured words at the odd positions, so part 2n + 1 is word n.
  return text.split(/([A-Za-z']+)/).map((part, index) =>
    index % 2 === 1 && (index - 1) / 2 === activeWord ? (
      <span key={index} className={spokenWordClassName}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}
