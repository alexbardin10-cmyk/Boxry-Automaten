// E-Mail-Benachrichtigungen an das Boxry-Team (neue Bewertung, Feedback).
// Läuft über FormSubmit (formsubmit.co): kostenlos, ohne eigenen Server.
// Beim allerersten Absenden schickt FormSubmit eine Bestätigungs-Mail an
// NOTIFY_EMAIL. Erst nach dem Klick auf „Activate“ kommen die Mails an.
// Später kann das durch eine eigene Funktion (z. B. Supabase) ersetzt werden.

export async function notify(subject, fields) {
  const to = window.BOXRY_CONFIG?.NOTIFY_EMAIL;
  if (!to) return false;
  const body = {
    _subject: subject,
    _template: "table",
    _captcha: "false",
    ...fields,
    Seite: location.href,
    Zeit: new Date().toLocaleString("de-DE", { timeZone: "Europe/Berlin" }),
  };
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(to)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok;
  } catch (e) {
    console.warn("E-Mail-Benachrichtigung fehlgeschlagen", e);
    return false;
  }
}
