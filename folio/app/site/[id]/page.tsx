'use client';

import { useParams } from 'next/navigation';
import { SiteBuilder } from '@/components/site/SiteBuilder';
import { ProjectGate } from '@/components/ProjectGate';

export default function SitePage() {
  const { id } = useParams<{ id: string }>();
  return (
    <ProjectGate id={id}>
      <SiteBuilder />
    </ProjectGate>
  );
}
