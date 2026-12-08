import { Suspense } from 'react';
import { AuthClient } from '@/components/auth/AuthClient';

export default function AuthPage() {
  return (
    <main id="main-content">
      <Suspense fallback={<div className="min-h-screen bg-[#F5EEE4]" />}>
        <AuthClient />
      </Suspense>
    </main>
  );
}
