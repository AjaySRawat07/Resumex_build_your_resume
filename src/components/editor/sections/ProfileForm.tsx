"use client";

import { useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { Camera, Link2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import type { PersonalInfo, ResumeData } from "@/types/resume";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface ProfileFormProps {
  data: ResumeData;
  onChange: (next: ResumeData) => void;
  onJumpToJdMatch: () => void;
}

const PROFILE_FIELDS: ReadonlyArray<
  readonly [keyof Omit<PersonalInfo, "avatarUrl">, string, string]
> = [
  ["fullName", "Full name", "e.g. Rohan Deshmukh"],
  ["role", "Target role or title", "e.g. Full-Stack AI Engineer"],
  ["email", "Email", "name@example.com"],
  ["phone", "Phone", "+1 (555) 014-8820"],
  ["location", "Location", "City, Country or Remote"],
  ["linkedin", "LinkedIn", "linkedin.com/in/your-handle"],
  ["github", "GitHub", "github.com/your-handle"],
  ["portfolio", "Portfolio or website", "yourdomain.com"],
];

export function ProfileForm({
  data,
  onChange,
  onJumpToJdMatch,
}: ProfileFormProps) {
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [showPhotoUrlInput, setShowPhotoUrlInput] = useState(false);

  const initials = (data.personalInfo.fullName || "RS")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Unsupported photo format", {
        description: "Choose a PNG, JPG, or WebP image.",
      });
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      toast.error("Photo is too large", {
        description: "Keep uploaded portraits under 4 MB.",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const compactDataUrl = canvas.toDataURL("image/jpeg", 0.85);
        onChange({
          ...data,
          personalInfo: {
            ...data.personalInfo,
            avatarUrl: compactDataUrl,
          },
        });
        toast.success("Profile photo updated");
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <Card elevation="1">
      <CardHeader className="flex-row items-center justify-between border-b border-hairline pb-3.5">
        <CardTitle>Personal profile</CardTitle>
        <Button variant="link" size="xs" onClick={onJumpToJdMatch}>
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Job description match
        </Button>
      </CardHeader>

      <CardContent className="space-y-5 pt-4">
        {/* Optional Photo Control */}
        <div className="rounded-md border border-hairline bg-canvas p-3.5">
          <input
            ref={photoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handlePhotoUpload}
            className="sr-only"
            aria-label="Upload profile photo"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {data.personalInfo.avatarUrl ? (
                <Image
                  src={data.personalInfo.avatarUrl}
                  alt={data.personalInfo.fullName || "Profile portrait"}
                  width={44}
                  height={44}
                  unoptimized
                  className="h-11 w-11 rounded-full border border-hairline object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-accent-ink/20 bg-accent-tint text-xs font-bold text-accent-ink">
                  {initials || "RS"}
                </div>
              )}
              <div>
                <p className="text-xs font-semibold text-ink">
                  Resume photo{" "}
                  <span className="font-normal text-ink-muted">
                    (Optional · Photo CVs)
                  </span>
                </p>
                <p className="text-xs text-ink-muted">
                  Displayed in Photo CV layouts; initials appear when empty.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                variant="outline"
                size="xs"
                onClick={() => photoInputRef.current?.click()}
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                Upload
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setShowPhotoUrlInput((v) => !v)}
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                URL
              </Button>
              {data.personalInfo.avatarUrl && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Remove photo"
                  onClick={() =>
                    onChange({
                      ...data,
                      personalInfo: {
                        ...data.personalInfo,
                        avatarUrl: undefined,
                      },
                    })
                  }
                  className="text-danger hover:bg-danger-tint"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>

          {showPhotoUrlInput && (
            <div className="mt-3">
              <Input
                label="Portrait HTTPS URL"
                value={data.personalInfo.avatarUrl ?? ""}
                onChange={(e) =>
                  onChange({
                    ...data,
                    personalInfo: {
                      ...data.personalInfo,
                      avatarUrl: e.target.value.trim() || undefined,
                    },
                  })
                }
                placeholder="https://example.com/headshot.jpg"
                hint="Use an https:// URL or upload a PNG, JPG, or WebP."
              />
            </div>
          )}
        </div>

        {/* Contact & Links Grid */}
        <div className="grid gap-4 sm:grid-cols-2">
          {PROFILE_FIELDS.map(([field, label, placeholder]) => (
            <Input
              key={field}
              label={label}
              value={data.personalInfo[field]}
              placeholder={placeholder}
              onChange={(e) =>
                onChange({
                  ...data,
                  personalInfo: {
                    ...data.personalInfo,
                    [field]: e.target.value,
                  },
                })
              }
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
