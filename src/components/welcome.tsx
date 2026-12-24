import { translator } from "@/lib/i18n";
import { ProfileForm } from "./profile-form";
import { H1 } from "./ui";

export const Welcome = () => (
  <>
    <header className="space-y-1"><H1>Moien Lëtzebuerg</H1><p>{translator("fr")("tagline")}</p><p lang="en" className="text-muted">{translator("en")("tagline")}</p></header>
    <ProfileForm isNew init={{ lang: "fr", level: "A0", examDate: null, minutes: 20 }} />
  </>
);
