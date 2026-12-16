'use client';

import { useCallback, useEffect, useState } from 'react';
import { ResumeView } from '@/components/resume/Resume';
import type { ResumeDoc } from '@/lib/types';

declare global {
  interface Window {
    __FOLIO_DOC__?: ResumeDoc;
  }
}

/** Чистый рендер листов. Используется сервером (Chromium → PDF) и для печати из браузера. */
export default function PrintPage() {
  const [doc, setDoc] = useState<ResumeDoc | null>(null);
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    if (window.__FOLIO_DOC__) {
      setDoc(window.__FOLIO_DOC__);
      return;
    }
    const raw = localStorage.getItem('folio:print');
    if (raw) setDoc(JSON.parse(raw));
    setAuto(new URLSearchParams(location.search).has('auto'));
  }, []);
  const onReady = useCallback(() => {
    if (auto) setTimeout(() => window.print(), 400);
  }, [auto]);
  if (!doc) return null;
  return (
    <div className="print-root">
      <style>{`@page{size:A4;margin:0}html,body{background:#fff!important;margin:0}.print-root .rs-pages{gap:0}`}</style>
      <ResumeView doc={doc} onReady={onReady} />
    </div>
  );
}
