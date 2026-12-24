// Conversation practice with Claude. Test version only: it runs on the visitor's own Claude account.
import { useEffect, useRef, useState } from "react";
import { Button, Card, H1, H2, Note } from "@/components/ui";
import type { Lang } from "@/lib/i18n";
import type { Level } from "@/lib/plan";
import spec from "../content/lessons.json";
import lod from "../content/lod.json";
import { Dictionary, loadEntries } from "./dictionary";
import { clipUrl } from "./clip";
import { buildPrompt, parseTurn, splitWords, TOPICS, type Topic, type Turn } from "./chat-core";

type Msg = { role: "user" | "assistant"; content: string };
type Sample = { json(input: Msg[], o: { modelTier: string; cache: boolean; signal: AbortSignal }): Promise<unknown> };
declare global { interface Window { claude?: { use(n: "sample"): Promise<Sample | null> } } }

const S = {
  title: ["Parler avec Claude", "Talk with Claude", "Conversar com o Claude", "Mit Claude sprechen"],
  intro: ["Claude écrit en luxembourgeois, corrige vos phrases et vous aide à répondre.", "Claude writes in Luxembourgish, corrects your sentences and helps you answer.", "O Claude escreve em luxemburguês, corrige as suas frases e ajuda-o a responder.", "Claude schreibt auf Luxemburgisch, korrigiert Ihre Sätze und hilft beim Antworten."],
  warn: ["Texte écrit par une IA, non vérifié par un professeur : il peut contenir des erreurs. Seuls les mots soulignés ont une vraie voix luxembourgeoise.", "Written by AI and not checked by a teacher, so it can contain mistakes. Only underlined words have a real Luxembourgish voice.", "Texto escrito por IA, não revisto por um professor: pode ter erros. Só as palavras sublinhadas têm uma voz luxemburguesa real.", "Von einer KI geschrieben und nicht von einer Lehrkraft geprüft: Fehler sind möglich. Nur unterstrichene Wörter haben eine echte luxemburgische Stimme."],
  privacy: ["Vos messages sont envoyés à Claude. N'écrivez rien de privé. La conversation s'efface quand vous quittez cet écran.", "Your messages are sent to Claude. Do not write anything private. The conversation is cleared when you leave this screen.", "As suas mensagens são enviadas ao Claude. Não escreva nada privado. A conversa apaga-se quando sai deste ecrã.", "Ihre Nachrichten gehen an Claude. Schreiben Sie nichts Privates. Das Gespräch wird gelöscht, wenn Sie diese Seite verlassen."],
  pick: ["Choisissez un sujet", "Choose a topic", "Escolha um tema", "Wählen Sie ein Thema"],
  wait: ["Claude écrit…", "Claude is writing…", "O Claude está a escrever…", "Claude schreibt…"],
  tr: ["Traduction", "Translation", "Tradução", "Übersetzung"],
  better: ["Mieux", "Better", "Melhor", "Besser"],
  good: ["Votre phrase est bonne", "Your sentence is good", "A sua frase está bem", "Ihr Satz ist gut"],
  help: ["Aide pour répondre", "Help me answer", "Ajuda para responder", "Hilfe beim Antworten"],
  yours: ["Votre réponse (en luxembourgeois ou dans votre langue)", "Your answer (in Luxembourgish or your language)", "A sua resposta (em luxemburguês ou na sua língua)", "Ihre Antwort (auf Luxemburgisch oder in Ihrer Sprache)"],
  send: ["Envoyer", "Send", "Enviar", "Senden"],
  other: ["Changer de sujet", "Change topic", "Mudar de tema", "Thema wechseln"],
  retry: ["Réessayer", "Try again", "Tentar de novo", "Erneut versuchen"],
  fail: ["Claude n'a pas répondu.", "Claude did not answer.", "O Claude não respondeu.", "Claude hat nicht geantwortet."],
  limit: ["Limite atteinte pour le moment. Attendez un peu, puis réessayez.", "Limit reached for now. Wait a little, then try again.", "Limite atingido por agora. Espere um pouco e tente de novo.", "Limit vorerst erreicht. Warten Sie etwas und versuchen Sie es dann erneut."],
  denied: ["Claude n'est pas disponible ici. Ouvrez cette page sur claude.ai, connectez-vous et acceptez la demande.", "Claude is not available here. Open this page on claude.ai, sign in and accept the request.", "O Claude não está disponível aqui. Abra esta página em claude.ai, inicie sessão e aceite o pedido.", "Claude ist hier nicht verfügbar. Öffnen Sie diese Seite auf claude.ai, melden Sie sich an und stimmen Sie der Anfrage zu."],
  odd: ["Pas trouvé dans le LOD (un nom, un mot rare ou une erreur) :", "Not found in LOD (a name, a rare word or a mistake):", "Não encontrado no LOD (um nome, uma palavra rara ou um erro):", "Nicht im LOD gefunden (ein Name, ein seltenes Wort oder ein Fehler):"],
  lod: ["Claude s'appuie sur le dictionnaire LOD et chaque mot est comparé au LOD. La grammaire n'est pas vérifiée.", "Claude is given entries from the LOD dictionary, and every word is compared with LOD. The grammar is not checked.", "O Claude recebe entradas do dicionário LOD e cada palavra é comparada com o LOD. A gramática não é verificada.", "Claude erhält Einträge aus dem LOD-Wörterbuch, und jedes Wort wird mit dem LOD verglichen. Die Grammatik wird nicht geprüft."],
  you: ["Vous", "You", "Você", "Sie"],
  listen: ["Écouter", "Listen", "Ouvir", "Anhören"],
};
const tr = (l: Lang) => (k: keyof typeof S) => S[k][["fr", "en", "pt", "de"].indexOf(l)];
const sounds = new Map(lod.filter((x) => x.kind === "word").map((x) => [x.lb.toLowerCase(), x.audio]));

export const ChatCard = ({ lang }: { lang: Lang }) => {
  const t = tr(lang);
  return <Card><H2>{t("title")}</H2><p className="mb-4">{t("intro")}</p>
    <a href="#chat" className="inline-flex min-h-12 items-center rounded-2xl bg-brick px-5 font-semibold text-white">{t("pick")}</a></Card>;
};

function Lux({ text, listen }: { text: string; listen: string }) {
  return <p lang="lb" className="text-xl font-bold break-words">{splitWords(text, sounds).map((p, i) => p.audio
    ? <button key={i} type="button" aria-label={`${listen}: ${p.text}`} onClick={() => { new Audio(clipUrl(p.audio!)).play().catch(() => {}); }}
        className="font-bold text-brick-deep underline decoration-2 underline-offset-4">{p.text}</button>
    : <span key={i}>{p.text}</span>)}</p>;
}

export function Chat({ lang, level }: { lang: Lang; level: Level }) {
  const t = tr(lang);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [log, setLog] = useState<({ me: string } | { turn: Turn; raw: string; odd: string[] })[]>([]);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "wait" | "fail" | "limit" | "denied">("idle");
  const [dict, setDict] = useState<Dictionary | null>(null);
  useEffect(() => { let on = true; loadEntries().then((e) => { if (on && e) setDict(new Dictionary(e, lang)); }); return () => { on = false; }; }, [lang]);
  const call = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => () => call.current?.abort(), []);
  useEffect(() => { if (log.length) end.current?.scrollIntoView({ block: "end" }); }, [log, state]);

  const ask = async (tp: Topic, l: typeof log) => {
    call.current?.abort();
    const c = (call.current = new AbortController());
    setState("wait");
    try {
      const s = await window.claude?.use("sample");
      if (c.signal.aborted) return;
      if (!s) { setState("denied"); return; }
      // The first message carries the instructions; old exchanges are dropped in pairs so roles keep alternating.
      const past = l.map((m): Msg => ("me" in m ? { role: "user", content: m.me } : { role: "assistant", content: m.raw }));
      const keep = past.slice(Math.max(0, past.length - 20) & ~1);
      const mine = l.flatMap((m) => ("me" in m ? [m.me] : [])).slice(-2).reverse().join(" ");
      const v = parseTurn(await s.json([{ role: "user", content: buildPrompt(tp, lang, level, spec.lessons, dict?.lookup(mine)) }, ...keep], { modelTier: "complex", cache: false, signal: c.signal }));
      if (c.signal.aborted) return;
      setLog([...l, { turn: v, raw: JSON.stringify(v), odd: dict?.unknown([v.lb, v.correction?.better ?? "", ...v.hints.map((h) => h.lb)].join(" ")) ?? [] }]);
      setState("idle");
    } catch (e) {
      if (c.signal.aborted) return;
      const code = (e as { code?: string })?.code;
      setState(code === "rate_limited" ? "limit" : code === "not_granted" ? "denied" : "fail");
    }
  };
  const send = () => {
    const me = text.trim();
    if (!me || !topic || state !== "idle") return;
    const l = [...log, { me }];
    setLog(l); setText(""); ask(topic, l);
  };

  if (!topic) return <div className="space-y-5"><H1>{t("title")}</H1><p>{t("intro")}</p>
    <Card><H2>{t("pick")}</H2><div className="grid gap-3">{TOPICS.map((x) => <Button key={x.id} kind="soft" onClick={() => { setTopic(x); setLog([]); ask(x, []); }}>{x.name[lang]}</Button>)}</div></Card>
    <Note>{t("warn")}</Note>{dict && <Note>{t("lod")}</Note>}<Note>{t("privacy")}</Note></div>;
  const last = log.at(-1);
  return <div className="space-y-4">
    <H1>{topic.name[lang]}</H1><Note>{t("warn")}</Note>
    <div className="space-y-4" aria-live="polite">{log.map((m, i) => "me" in m
      ? <div key={i} className="ml-8 rounded-3xl bg-pine p-4 text-white"><p className="text-sm font-semibold">{t("you")}</p><p className="break-words">{m.me}</p></div>
      : <Card key={i} className="space-y-3">
          {m.turn.correction && <div className="rounded-2xl bg-cream p-3"><p className="text-sm font-semibold text-muted">{t("better")}</p><p lang="lb" className="font-bold break-words">{m.turn.correction.better}</p><p className="break-words">{m.turn.correction.why}</p></div>}
          {!m.turn.correction && i > 0 && <p className="font-semibold text-pine-deep">✓ {t("good")}</p>}
          <Lux text={m.turn.lb} listen={t("listen")} />
          {m.odd.length > 0 && <p className="text-sm break-words text-brick-deep">{t("odd")} <b lang="lb">{m.odd.join(", ")}</b></p>}
          <details><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-pine-deep underline">{t("tr")}</summary><p className="break-words">{m.turn.translation}</p></details>
        </Card>)}</div>
    {state === "wait" && <p role="status" className="font-semibold text-muted">{t("wait")}</p>}
    {(state === "fail" || state === "limit" || state === "denied") && <div role="alert" className="space-y-3"><p className="text-brick-deep">{t(state)}</p><Button kind="soft" onClick={() => ask(topic, log)}>{t("retry")}</Button></div>}
    {state === "idle" && last && "turn" in last && <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
      {last.turn.hints.length > 0 && <details><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-pine-deep underline">{t("help")}</summary>
        <ul className="space-y-2">{last.turn.hints.map((h, i) => <li key={i}><button type="button" onClick={() => setText(h.lb)} className="min-h-11 w-full rounded-2xl border-2 border-sand bg-white px-4 py-2 text-left"><span lang="lb" className="block font-bold break-words">{h.lb}</span><span className="block text-sm break-words text-muted">{h.translation}</span></button></li>)}</ul></details>}
      <label className="block font-semibold" htmlFor="chat-text">{t("yours")}</label>
      <textarea id="chat-text" rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-2xl border-2 border-sand bg-white p-3 text-base" />
      <Button type="submit" disabled={!text.trim()}>{t("send")}</Button>
    </form>}
    <Button kind="soft" onClick={() => { call.current?.abort(); setTopic(null); setLog([]); setText(""); setState("idle"); }}>{t("other")}</Button>
    <div ref={end} className="scroll-mb-28" />
  </div>;
}
