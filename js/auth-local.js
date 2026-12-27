// Zugang ohne Datenbank (nur aktiv, wenn in config.js kein Supabase eingetragen ist):
//  - Gäste: alle, die den Link öffnen. Kein Konto, kein Login.
//  - Admin: gibt es hier nicht. Die Anmeldung läuft nur über Supabase
//    (js/auth-supabase.js), dort wird das Passwort auf dem Server geprüft.
//
// Wichtig: Nie ein Passwort oder eine Prüfsumme davon in diesen Code schreiben.
// Das Projekt ist öffentlich.

export const authLocal = {
  user() { return null; },
  isAdmin() { return false; },
  onChange() { return () => {}; },

  async signIn() { throw new Error("unsupported"); },
  async signOut() {},

  // Kundenkonten gibt es nur mit Datenbank (Supabase)
  supportsAccounts: false,
  takePendingEvent() { return null; },
  canManage() { return false; },
  async signUp() { throw new Error("unsupported"); },
  async resetPassword() { throw new Error("unsupported"); },
  async updatePassword() { throw new Error("unsupported"); },
  async updateName() {},
};
