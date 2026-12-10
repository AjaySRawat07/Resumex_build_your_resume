"use client";

import { ScoreRing, type ScoreRingProps } from "@/components/shared/ScoreRing";

export type CircularScoreProps = Omit<ScoreRingProps, "score"> & {
  score: number;
};

export function CircularScore(props: CircularScoreProps) {
  return <ScoreRing {...props} />;
}
