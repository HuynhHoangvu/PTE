import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { attemptsApi } from '../api';
import type { Attempt } from '../types';

type Answer = { textAnswer?: string; selectedAnswers?: any } | { audio: Blob; duration: number };

export const isWaiting = (a?: Pick<Attempt, 'status'> | null) => a?.status === 'SCORING' || a?.status === 'PENDING';

/** Submits one practice answer and follows it until it has a score. Used by every question type. */
export function useScoring(questionId: string) {
  const qc = useQueryClient();

  const submission = useMutation({
    mutationFn: (a: Answer) =>
      'audio' in a ? attemptsApi.submitSpeaking(questionId, a.audio, a.duration) : attemptsApi.submitText({ questionId, ...a }),
  });
  const id = submission.data?.id;

  // The backend ends every run within ten minutes, so polling always stops.
  const poll = useQuery({
    queryKey: ['attempt', id],
    queryFn: () => attemptsApi.pollScore(id!),
    enabled: !!id && submission.data?.status !== 'SCORED',
    refetchInterval: (q) => (q.state.data && !isWaiting(q.state.data) ? false : 2000),
    staleTime: 0,
  });
  const result: Attempt | undefined = poll.data ?? submission.data;

  const rescore = useMutation({
    mutationFn: () => attemptsApi.rescore(id!),
    onSuccess: () => poll.refetch(),
  });

  const status = result?.status;
  useEffect(() => {
    if (!status) return;
    for (const key of [['attempts', questionId], ['credits'], ['stats'], ['profile']]) qc.invalidateQueries({ queryKey: key });
  }, [status, questionId, qc]);

  return {
    result,
    /** The answer is on the server. */
    sent: submission.isSuccess,
    submitting: submission.isPending,
    waiting: submission.isPending || rescore.isPending || isWaiting(result),
    error: submission.error ?? rescore.error,
    submit: submission.mutate,
    resend: () => submission.variables && submission.mutate(submission.variables),
    rescore: () => rescore.mutate(),
    reset: submission.reset,
  };
}

export type Scoring = ReturnType<typeof useScoring>;
