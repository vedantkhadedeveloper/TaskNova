import { useEffect } from 'react';
import { fetchAiStatus } from '@/lib/ai-client';
import { useUiStore } from '@/stores/ui-store';

/** Loads whether the server has AI configured, once per session. */
export function useLoadAiStatus() {
  const setAiStatus = useUiStore((s) => s.setAiStatus);
  useEffect(() => {
    const controller = new AbortController();
    void fetchAiStatus(controller.signal).then((status) => {
      if (!controller.signal.aborted) setAiStatus(status);
    });
    return () => controller.abort();
  }, [setAiStatus]);
}

/** `null` while loading. */
export function useAiEnabled(): boolean | null {
  return useUiStore((s) => (s.aiStatus ? s.aiStatus.enabled : null));
}
