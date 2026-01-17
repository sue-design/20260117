
import { db } from '../db';
import { SRS_INTERVALS, SRSState } from '../types';

export const updateSRS = async (sentenceId: number, success: boolean) => {
  let state = await db.srsStates.where('sentenceId').equals(sentenceId).first();

  if (!state) {
    state = {
      sentenceId,
      intervalIndex: 0,
      nextReviewAt: Date.now() + SRS_INTERVALS[0],
      consecutiveCorrect: success ? 1 : 0,
      state: success ? 'reviewing' : 'learning'
    };
    await db.srsStates.add(state);
    return;
  }

  if (success) {
    const nextIdx = Math.min(state.intervalIndex + 1, SRS_INTERVALS.length - 1);
    const isMastered = nextIdx === SRS_INTERVALS.length - 1 && state.consecutiveCorrect >= 2;
    
    await db.srsStates.update(state.id!, {
      intervalIndex: nextIdx,
      nextReviewAt: Date.now() + SRS_INTERVALS[nextIdx],
      consecutiveCorrect: state.consecutiveCorrect + 1,
      state: isMastered ? 'mastered' : 'reviewing'
    });
  } else {
    // Reset on failure
    await db.srsStates.update(state.id!, {
      intervalIndex: 0,
      nextReviewAt: Date.now() + SRS_INTERVALS[0],
      consecutiveCorrect: 0,
      state: 'learning'
    });
  }
};

/**
 * Directly mark a sentence as mastered. 
 * Used when user skips a known sentence.
 */
export const markAsMastered = async (sentenceId: number) => {
  let state = await db.srsStates.where('sentenceId').equals(sentenceId).first();
  const masteredData = {
    sentenceId,
    intervalIndex: SRS_INTERVALS.length - 1,
    nextReviewAt: Date.now() + 100 * 365 * 24 * 60 * 60 * 1000, // 100 years later
    consecutiveCorrect: 5,
    state: 'mastered' as const
  };

  if (state) {
    await db.srsStates.update(state.id!, masteredData);
  } else {
    await db.srsStates.add(masteredData);
  }
};

export const getDueCount = async () => {
    return await db.srsStates
        .where('nextReviewAt')
        .below(Date.now())
        .and(s => s.state !== 'mastered')
        .count();
};

export const getDueItems = async () => {
    return await db.srsStates
        .where('nextReviewAt')
        .below(Date.now())
        .and(s => s.state !== 'mastered')
        .toArray();
};
