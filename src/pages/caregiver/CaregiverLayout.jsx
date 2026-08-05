import React from 'react';
import { Outlet } from 'react-router-dom';
import BottomNav from '@/components/zeypoint/BottomNav';

export default function CaregiverLayout() {
  return (
    <div className="bg-[#F5F5F5] min-h-screen">
      <main className="pb-[68px] max-w-md mx-auto min-h-screen bg-white">
        <Outlet />
      </main>
      <div className="max-w-md mx-auto">
        <BottomNav />
      </div>
    </div>
  );
}