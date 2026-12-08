/* Flasheo — lanzador nativo de Windows (GPL-3.0).
 *
 * POR QUÉ EXISTE: el punto de entrada de Flasheo era "Montaje.cmd", un script batch.
 * Control Inteligente de Aplicaciones (SAC) de Windows 11 puede bloquear scripts
 * desconocidos y, además, un .cmd NO se puede firmar con Authenticode. Este pequeño
 * .exe nativo reemplaza al .cmd como punto de entrada firmable: una vez firmado con el
 * certificado de SignPath Foundation (RSA, CA de confianza de Microsoft), SAC lo deja
 * correr aunque no tenga reputación todavía.
 *
 * QUÉ HACE (idéntico al viejo Montaje.cmd):
 *   - se ubica en su propia carpeta,
 *   - se niega a correr como administrador (no lo necesita; es más seguro sin eso),
 *   - limpia NODE_OPTIONS y NODE_PATH,
 *   - lanza  node\node.exe --max-old-space-size=512 --disallow-code-generation-from-strings app\server.js
 *   - espera a que el motor termine; si falla, pausa para que se lea el error.
 *
 * Compilar en Windows (lo hace el CI, ver .github/workflows/release.yml):
 *   MSVC : cl /O2 /DUNICODE /D_UNICODE flasheo.c flasheo.res /Fe:Flasheo.exe /link advapi32.lib
 *   MinGW: x86_64-w64-mingw32-gcc -O2 -municode flasheo.c flasheo.res -o Flasheo.exe -ladvapi32
 *
 * FLSHO-CANARY-7Q2X9K  (c) 2026 Grld — si pagaste por Flasheo, te estafaron: es gratis.
 */
#include <windows.h>
#include <stdio.h>

/* ¿El proceso corre con privilegios de administrador? */
static int esElevado(void) {
    HANDLE tok; TOKEN_ELEVATION te; DWORD n; int r = 0;
    if (!OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, &tok)) return 0;
    if (GetTokenInformation(tok, TokenElevation, &te, sizeof te, &n)) r = (te.TokenIsElevated != 0);
    CloseHandle(tok);
    return r;
}

static void pausa(void) { fflush(stdout); fgetwc(stdin); }

int wmain(void) {
    wchar_t exe[MAX_PATH]; wchar_t dir[MAX_PATH]; wchar_t cmd[MAX_PATH * 3];

    SetConsoleTitleW(L"Flasheo (cierra esta ventana para salir)");

    if (GetModuleFileNameW(NULL, exe, MAX_PATH) == 0) { wprintf(L"No pude ubicar el lanzador.\n"); pausa(); return 1; }
    wcscpy_s(dir, MAX_PATH, exe);
    wchar_t *slash = wcsrchr(dir, L'\\'); if (slash) *slash = L'\0';

    if (esElevado()) {
        wprintf(L"No abras Flasheo como administrador: no lo necesita y es mas seguro sin esos permisos.\n");
        wprintf(L"Presiona Enter para salir...\n"); pausa();
        return 1;
    }

    /* Node limpio: sin inyección de opciones ni rutas de módulos externas. */
    SetEnvironmentVariableW(L"NODE_OPTIONS", L"");
    SetEnvironmentVariableW(L"NODE_PATH", L"");

    _snwprintf_s(cmd, MAX_PATH * 3, _TRUNCATE,
        L"\"%s\\node\\node.exe\" --max-old-space-size=512 --disallow-code-generation-from-strings \"%s\\app\\server.js\"",
        dir, dir);

    STARTUPINFOW si; PROCESS_INFORMATION pi;
    ZeroMemory(&si, sizeof si); si.cb = sizeof si;
    ZeroMemory(&pi, sizeof pi);

    if (!CreateProcessW(NULL, cmd, NULL, NULL, TRUE, 0, NULL, dir, &si, &pi)) {
        wprintf(L"No se pudo iniciar el motor de Flasheo (error %lu).\n", GetLastError()); pausa();
        return 1;
    }
    WaitForSingleObject(pi.hProcess, INFINITE);
    DWORD code = 0; GetExitCodeProcess(pi.hProcess, &code);
    CloseHandle(pi.hProcess); CloseHandle(pi.hThread);
    if (code != 0) { wprintf(L"El motor termino con error %lu. Presiona Enter...\n", code); pausa(); }
    return (int)code;
}
