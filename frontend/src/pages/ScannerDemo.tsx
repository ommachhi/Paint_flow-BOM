import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, ExternalLink, RefreshCw, ScanLine } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Badge, Card } from '@/components/ui';
import { createSession, getSession } from '@/api/scanner';

type SessionState = {
  sessionId: string;
  mobileUrl: string;
  qrData: string;
};

export default function ScannerDemo() {
  const [session, setSession] = useState<SessionState | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [pollingLabel, setPollingLabel] = useState('Waiting for mobile scan');

  useEffect(() => {
    void startSession();
  }, []);

  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await getSession(session.sessionId);
        const data = res.data ?? res;
        if (data?.status) {
          setPollingLabel(`Session status: ${data.status}`);
        }
      } catch {
        setPollingLabel('Unable to refresh session state');
      }
    }, 3500);
    return () => window.clearInterval(timer);
  }, [session]);

  const startSession = async () => {
    try {
      setStatus('loading');
      const res = await createSession();
      const data = res.data ?? res;
      setSession({ sessionId: data.sessionId, mobileUrl: data.mobileUrl, qrData: data.qrData });
      setStatus('ready');
      setPollingLabel('Waiting for mobile scan');
    } catch (err: any) {
      setStatus('error');
      toast.error(String(err.message || err));
    }
  };

  const copyLink = async () => {
    if (!session) return;
    await navigator.clipboard.writeText(session.mobileUrl);
    toast.success('Mobile link copied');
  };

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-text-muted">Scanner connect</p>
            <h2 className="section-title">Open on mobile</h2>
            <p className="section-subtitle">Use this page on the laptop, then scan the QR code from your phone camera to connect the mobile scanner.</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={status === 'ready' ? 'success' : status === 'loading' ? 'warning' : 'info'}>
              {status === 'loading' ? 'Creating session' : status === 'ready' ? 'Ready' : 'Idle'}
            </Badge>
            <Button variant="secondary" onClick={startSession}><RefreshCw className="h-4 w-4" /> New session</Button>
          </div>
        </div>
      </Card>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card className="p-5">
          <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-border/70 bg-surface/80 p-8 text-center">
            {session ? <QRCodeSVG value={session.qrData} size={240} bgColor="transparent" fgColor="currentColor" /> : <ScanLine className="h-20 w-20 text-primary" />}
            <div>
              <p className="text-sm text-text-muted">Mobile URL</p>
              <p className="mt-1 break-all text-sm text-text-primary">{session?.mobileUrl ?? 'Generating link...'}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Button onClick={copyLink} disabled={!session}><Copy className="h-4 w-4" /> Copy link</Button>
              <Button variant="secondary" asChild disabled={!session}>
                <Link to={session ? `/scanner/${session.sessionId}` : '/scanner/demo'} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4" /> Open scanner
                </Link>
              </Button>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="section-title">How to connect</h3>
          <div className="mt-4 space-y-3 text-sm text-text-muted">
            <p>1. Open this page on the laptop.</p>
            <p>2. Scan the QR code from your phone.</p>
            <p>3. The phone opens the mobile scanner page.</p>
            <p>4. On the phone, use live camera when available, or tap the upload button to open the phone camera.</p>
          </div>
          <div className="mt-5 rounded-2xl border border-border/70 bg-surface/80 p-4 text-sm text-text-muted">
            {pollingLabel}
          </div>
        </Card>
      </section>
    </div>
  );
}
