export default function Offline() {
  return (
    <div className="space-y-3 text-lg">
      <h1 className="text-3xl font-bold">Offline</h1>
      <p lang="fr">Pas de connexion. Les leçons gardées hors ligne restent accessibles.</p>
      <p lang="en">No connection. Lessons you kept offline still open.</p>
      <p lang="pt">Sem ligação. As lições guardadas offline continuam acessíveis.</p>
      <p lang="de">Keine Verbindung. Offline gespeicherte Lektionen sind weiter verfügbar.</p>
      <ul className="space-y-2">{[1, 2, 3, 4, 5].map((n) => <li key={n}><a className="font-semibold underline" href={`/lesson/a1-${n}`}>A1 · {n}</a></li>)}</ul>
    </div>
  );
}
