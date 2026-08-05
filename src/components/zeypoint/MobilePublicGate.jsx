import React from 'react';
import { Outlet } from 'react-router-dom';
import { useIsMobile } from '@/hooks/use-mobile';
import MobileCaregiverEntry from '@/components/zeypoint/MobileCaregiverEntry';

// Layout gate for public marketing routes. On phones it replaces the marketing
// page with a stripped, image-free caregiver entry; on desktop it renders the page.
export default function MobilePublicGate() {
  const isMobile = useIsMobile();
  if (isMobile) return <MobileCaregiverEntry />;
  return <Outlet />;
}