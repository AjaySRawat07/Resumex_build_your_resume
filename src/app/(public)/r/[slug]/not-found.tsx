import Link from "next/link";
import { FileLock2 } from "lucide-react";
import { TaskState } from "@/components/shared/TaskState";
import { Button } from "@/components/ui/button";

export default function PublicResumeNotFound() {
  return (
    <TaskState
      icon={FileLock2}
      title="This resume link is private or unavailable"
      message="Ask the owner for an active link."
    >
      <Button asChild>
        <Link href="/">Back home</Link>
      </Button>
      <Button asChild variant="outline">
        <Link href="/onboarding">Build a resume</Link>
      </Button>
    </TaskState>
  );
}
