'use client';

import { useEffect, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const checkAuth = async () => {
      // Don't check auth for public routes
      if (
        pathname.startsWith('/auth') ||
        pathname.startsWith('/status') ||
        pathname.startsWith('/checkout') ||
        pathname.startsWith('/api')
      ) {
        return;
      }

      try {
        const supabase = createClient();
        
        // Se Supabase não está configurado, permitir acesso em modo demo
        if (!supabase) {
          return;
        }
        
        const { data: { user } } = await supabase.auth.getUser();

        // Redirect to login if not authenticated
        if (!user && !pathname.startsWith('/auth')) {
          router.push('/auth/login');
        }
      } catch (error) {
        console.log('[v0] Auth check error:', error);
        // On error, let the page load - user can still see content
      }
    };

    checkAuth();
  }, [pathname, router]);

  return <>{children}</>;
}
