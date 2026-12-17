import { useEffect } from 'react';
import { useAuthPromptStore } from '@/stores/authPrompt.store';
export function GuestAuthDialog() {
  const open = useAuthPromptStore((state) => state.isOpen);
  useEffect(() => {
    if (!open) return;
    useAuthPromptStore.getState().close();
    window.quizball.send({ type: 'login' });
  }, [open]);
  return null;
}
