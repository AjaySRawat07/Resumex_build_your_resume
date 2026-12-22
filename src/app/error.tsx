"use client";

import Link from "next/link";
import { useEffect } from "react";
import { CloudAlert, RotateCcw } from "lucide-react";
import { TaskState } from "@/components/shared/TaskState";
import { Button } from "@/components/ui/button";

export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    if (error instanceof Error && "digest" in error && typeof error.digest === "string") {
      console.error("Resumix route boundary error", error.digest);
    }
  }, [error]);

  return (
    <TaskState
      icon={CloudAlert}
      title="This page couldn’t load"
      message="Try again or go back to your resumes."
    >
      <Button onClick={retry}>
        <RotateCcw /> Try again
      </Button>
      <Button asChild variant="outline">
        <Link href="/dashboard">My resumes</Link>
      </Button>
      <Button asChild variant="ghost">
        <Link href="/">Back home</Link>
      </Button>
    </TaskState>
  );
}
