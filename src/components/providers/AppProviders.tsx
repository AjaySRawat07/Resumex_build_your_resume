"use client";

import { SessionGuard } from "./SessionGuard";
import { createContext, useContext, type ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

const ClerkStatusContext = createContext<boolean>(false);

export function useClerkMounted(): boolean {
  return useContext(ClerkStatusContext);
}

interface AppProvidersProps {
  children: ReactNode;
  clerkMounted: boolean;
}

export function AppProviders({ children, clerkMounted }: AppProvidersProps) {
  return (
    <ClerkStatusContext.Provider value={clerkMounted}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
      >
        <MotionProvider>
          <TooltipProvider delayDuration={200}>
            {clerkMounted ? <SessionGuard>{children}</SessionGuard> : children}
            <Toaster position="bottom-right" richColors />
          </TooltipProvider>
        </MotionProvider>
      </ThemeProvider>
    </ClerkStatusContext.Provider>
  );
}
