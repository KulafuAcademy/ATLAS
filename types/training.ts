export type MinimalPair = {
  id: string;
  soundFocus: string;
  tongueTwister?: {
    note: {
      en: string;
      ja: string;
    };
    text: string;
    /**
     * Lowercase word -> IPA, for words in `text` that no pair covers, or
     * exceptions to the pairs (see lib/pronunciations.ts).
     */
    pronunciations?: Record<string, string>;
  };
  wordA: string;
  wordB: string;
  ipaA?: string;
  ipaB?: string;
  audioA?: string;
  audioB?: string;
};

export type TrainingCategory = {
  id: string;
  title: {
    en: string;
    ja: string;
  };
  description: {
    en: string;
    ja: string;
  };
  examples: string[];
  status: "available" | "planned";
};

export type TrainingProgress = {
  attempts: number;
  bestScore: number;
  lastScore: number;
  total: number;
  updatedAt: string;
};
