import http from "node:http";
import { AppConfig } from "../config.js";
import { logger } from "../utils/logger.js";

const REDIRECT_PORT = 8787;
const REDIRECT_URI = `http://127.0.0.1:${REDIRECT_PORT}/oauth2callback`;
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive";

/**
 * Interactive one-time OAuth2 helper run locally on Mac/PC to obtain a permanent
 * Google Drive refresh_token for headless server/OVH cron uploads.
 */
export async function runGdriveOAuthSetup(config: AppConfig): Promise<void> {
  const clientId = config.GDRIVE_CLIENT_ID.trim();
  const clientSecret = config.GDRIVE_CLIENT_SECRET.trim();

  if (!clientId || !clientSecret) {
    logger.error("Brak GDRIVE_CLIENT_ID lub GDRIVE_CLIENT_SECRET w tools/news-radar/.env!");
    console.log(`
Jak uzyskać GDRIVE_CLIENT_ID i GDRIVE_CLIENT_SECRET (jednorazowo, 2 minuty):
1. Wejdź na https://console.cloud.google.com/apis/library/drive.googleapis.com i włącz "Google Drive API".
2. W "Google Auth Platform" → "Audience" (OAuth consent screen) dodaj swój e-mail jako test user
   (a docelowo kliknij "Publish app", żeby refresh_token nie wygasał po 7 dniach!).
3. W "Clients" → "Create Client" wybierz typ: "Desktop app" (Aplikacja komputerowa).
4. Skopiuj Client ID oraz Client Secret do tools/news-radar/.env:
     GDRIVE_CLIENT_ID=...
     GDRIVE_CLIENT_SECRET=...
5. Uruchom ponownie: npm run radar:gdrive-auth
`);
    process.exitCode = 1;
    return;
  }

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", REDIRECT_URI);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", DRIVE_SCOPE);
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");

  console.log("");
  logger.step("Jednorazowa autoryzacja Google Drive OAuth2 (dla serwera OVH)");
  console.log("1. Otwórz ten link w przeglądarce i zaloguj się na swoje konto Google:");
  console.log("");
  console.log(`   ${authUrl.toString()}`);
  console.log("");
  console.log(
    `2. Po kliknięciu "Zezwól" przeglądarka przekieruje na ${REDIRECT_URI} i token pojawi się tutaj automatycznie.`
  );
  console.log("   (Oczekuję na odpowiedź... Naciśnij Ctrl+C, aby anulować.)");
  console.log("");

  const code = await new Promise<string>((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || "/", `http://127.0.0.1:${REDIRECT_PORT}`);
        if (reqUrl.pathname !== "/oauth2callback") {
          res.writeHead(404);
          res.end("Not found");
          return;
        }
        const err = reqUrl.searchParams.get("error");
        const authCode = reqUrl.searchParams.get("code");

        if (err || !authCode) {
          res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
          res.end(`<h2>Błąd autoryzacji: ${err || "brak kodu"}</h2>`);
          server.close();
          reject(new Error(`Autoryzacja przerwana: ${err || "brak kodu"}`));
          return;
        }

        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(
          "<h2>Autoryzacja Google Drive zakończona!</h2><p>Możesz zamknąć tę kartę i wrócić do terminala.</p>"
        );
        server.close();
        resolve(authCode);
      } catch (e) {
        server.close();
        reject(e);
      }
    });

    server.on("error", reject);
    server.listen(REDIRECT_PORT, "127.0.0.1");
  });

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: REDIRECT_URI,
      grant_type: "authorization_code",
    }),
  });

  const bodyText = await tokenRes.text();
  if (!tokenRes.ok) {
    throw new Error(`Nie udało się wymienić kodu na token (${tokenRes.status}): ${bodyText}`);
  }

  const tokens = JSON.parse(bodyText) as {
    refresh_token?: string;
    access_token?: string;
  };

  if (!tokens.refresh_token) {
    throw new Error(
      "Google nie zwróciło refresh_token. Spróbuj cofnąć dostęp aplikacji w myaccount.google.com/permissions i uruchomić komendę ponownie."
    );
  }

  logger.ok("Uzyskano refresh_token! Wklej poniższe zmienne do tools/news-radar/.env na serwerze OVH:");
  console.log("");
  console.log(`GDRIVE_UPLOAD_ENABLED=true`);
  console.log(`GDRIVE_FOLDER_ID=${config.GDRIVE_FOLDER_ID || "14j8vaEJPSw3eUW5O7JGbD-ipwUtuwgLP"}`);
  console.log(`GDRIVE_CLIENT_ID=${clientId}`);
  console.log(`GDRIVE_CLIENT_SECRET=${clientSecret}`);
  console.log(`GDRIVE_REFRESH_TOKEN=${tokens.refresh_token}`);
  console.log("");
}
