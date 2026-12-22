"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export function RetrySignIn() {
  return (
    <div className="grid w-full gap-4 rounded-3xl border border-hairline bg-surface p-5 shadow-e2 sm:p-8">
      <Notice error>Couldn’t connect to the sign-in service.</Notice>
      <Button onClick={() => window.location.reload()}>
        <RotateCcw /> Try again
      </Button>
      <Button asChild variant="outline">
        <Link href="/ats-checker">Check a resume as a guest</Link>
      </Button>
    </div>
  );
}
