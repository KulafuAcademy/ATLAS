"use client";

import { useEffect, useState } from "react";

import { TrainingCategoryOverview } from "@/components/training/TrainingCategoryOverview";
import { readStorage, removeStorage } from "@/lib/safeStorage";
import {
  getProgressStorageKey,
  type ProgressByCategory,
} from "@/lib/trainingProgress";
import type { TrainingCategory } from "@/types/training";

type TrainingCurriculumProps = {
  categories: TrainingCategory[];
};

export function TrainingCurriculum({ categories }: TrainingCurriculumProps) {
  const [progressByCategory, setProgressByCategory] =
    useState<ProgressByCategory>({});

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      const storageKey = getProgressStorageKey();
      const storedProgress = readStorage(storageKey);

      if (!storedProgress) {
        return;
      }

      try {
        setProgressByCategory(JSON.parse(storedProgress) as ProgressByCategory);
      } catch {
        removeStorage(storageKey);
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  return (
    <div className="space-y-16">
      <TrainingCategoryOverview
        categories={categories}
        progressByCategory={progressByCategory}
      />
    </div>
  );
}
