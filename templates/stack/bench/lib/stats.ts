/**
 * @file stats.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample statistics for the bench.
 * @whererun [SERVER]
 */

/**
 * Median of samples; a gate on the median ignores one slow or fast outlier.
 * @param samples At least one value.
 */
export const median = (samples: number[]): number => {
  if (samples.length === 0) throw new Error("median of no samples");
  const sorted = [...samples].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
};
