import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const { notify } = useToast();

  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => {
      setIsOffline(false);
      notify('Connection restored. You are back online.', 'success');
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [notify]);

  if (!isOffline) return null;
  return (
    <div className="bg-amber-500 text-white px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2">
      <WifiOff className="w-4 h-4" />
      <span>You are offline. Changes cannot be saved until your connection returns.</span>
    </div>
  );
}
