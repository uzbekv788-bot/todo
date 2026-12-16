'use client';

import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { Editor } from '@/components/editor/Editor';
import { ProjectGate } from '@/components/ProjectGate';

export default function EditorPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <ProjectGate id={id}>
      <Suspense>
        <Editor />
      </Suspense>
    </ProjectGate>
  );
}
