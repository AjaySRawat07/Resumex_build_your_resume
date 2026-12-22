import { ExternalLink, FileText, Mail, ShieldCheck } from "lucide-react";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { TaskDialog } from "@/components/ui/task-dialog";
import { Button } from "@/components/ui/button";

const resources = {
  privacy: {
    title: "Privacy policy",
    icon: ShieldCheck,
    items: [
      "The editor stores local drafts in your browser.",
      "Resumix checks uploaded PDFs and reads their text on the server. Uploads are kept separate for each user.",
      "Viewers must sign in to open a shared resume.",
    ],
  },
  terms: {
    title: "Terms of service",
    icon: FileText,
    items: [
      "You own the resumes, tailored versions, cover letters and PDFs you create.",
      "Resumix limits AI requests to keep usage fair.",
    ],
  },
  contact: {
    title: "Contact",
    icon: Mail,
    items: [],
  },
};

const profiles = [
  { name: "GitHub", href: "https://github.com/AjaySRawat07" },
  { name: "LinkedIn", href: "https://linkedin.com/in/engineer-ajay" },
];

export function ResourceDialog({ name }: { name: keyof typeof resources }) {
  const { title, icon, items } = resources[name];
  return (
    <Dialog>
      <DialogTrigger className="inline-flex min-h-11 items-center rounded-sm text-ink-muted transition-colors hover:text-accent-ink lg:min-h-6">
        {title}
      </DialogTrigger>
      <TaskDialog title={title} icon={icon}>
        {name === "contact" ? (
          <>
            <p>Connect with Ajay Singh Rawat</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {profiles.map(({ name, href }) => (
                <Button key={name} asChild variant="outline">
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {name} <ExternalLink aria-hidden />
                  </a>
                </Button>
              ))}
            </div>
          </>
        ) : (
          <ul className="list-disc space-y-3 pl-5 leading-relaxed marker:text-accent-ink">
            {items.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        )}
      </TaskDialog>
    </Dialog>
  );
}
