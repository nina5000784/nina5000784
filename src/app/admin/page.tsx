import type { Metadata } from "next";
import { AdminLogin, AdminPanel, type Row } from "@/components/admin-panel";
import { H1 } from "@/components/ui";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
export const metadata: Metadata = { title: "Teacher review", robots: { index: false } };

export default async function Page() {
  if (!(await isAdmin())) return <div lang="en" className="space-y-5"><H1>Teacher review</H1><AdminLogin /></div>;
  const [r, l] = await Promise.all([
    db().query(`select t.id, t.kind, t.lb, t.translations, t.translation_origin, t.status, t.source, t.source_url, t.reviewed_by,
      case when a.id is null then null else json_build_object('id',a.id,'kind',a.kind,'types',(select json_agg(f.mime order by f.mime desc) from audio_file f where f.audio_id=a.id)) end audio
      from lb_text t left join audio a on a.id=t.audio_id order by (t.status='needs_review') desc, (t.translation_origin='app') desc, t.kind, t.lb`),
    db().query("select id, title->>'en' title from lesson order by level, position"),
  ]);
  return <div lang="en" className="space-y-5"><H1>Teacher review</H1><AdminPanel rows={r.rows as Row[]} lessons={l.rows} /></div>;
}
