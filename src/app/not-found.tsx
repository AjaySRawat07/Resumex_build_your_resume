import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { TaskState } from "@/components/shared/TaskState";
import { Button } from "@/components/ui/button";

export default function GlobalNotFound() {
  return (
    <TaskState
      icon={FileQuestion}
      title="Page not found"
      message="Check the address or return to your resumes."
    >
      <Button asChild>
        <Link href="/dashboard">My resumes</Link>
      </Button>
      <Button asChild variant="outline">
        <Link href="/">Back home</Link>
      </Button>
    </TaskState>
  );
}
