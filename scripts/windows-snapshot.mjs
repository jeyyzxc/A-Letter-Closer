// Run from the project root. No plaintext copy or database contents on stdout.
import { DatabaseSync } from "node:sqlite";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
if (process.platform !== "win32")
  throw Error("Requires PowerShell 7 and Windows DPAPI");
const file = process.env.DB || "letters.sqlite";
const db = new DatabaseSync(file, { readOnly: true });
try {
  db.exec("BEGIN");
  if (
    db.prepare("pragma integrity_check").get().integrity_check !== "ok" ||
    existsSync(file + "-wal") ||
    existsSync(file + "-journal")
  )
    throw Error("Close writers and checkpoint first");
  const script = String.raw`
 $ErrorActionPreference='Stop'
 $dir = Join-Path $env:LOCALAPPDATA 'A-Letter-Closer\backups'
 [void][IO.Directory]::CreateDirectory($dir)
 $file = Join-Path $dir ("before-postgres-" + (Get-Date -Format 'yyyyMMdd-HHmmssfff') + ".sqlite.dpapi")
 $original = [Convert]::FromBase64String([Console]::In.ReadToEnd())
 $box=[System.Security.Cryptography.ProtectedData]::Protect($original,$null,'CurrentUser')
 [IO.File]::WriteAllBytes($file,$box)
 $restored=[System.Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($file),$null,'CurrentUser')
 if ([Convert]::ToBase64String($original) -cne [Convert]::ToBase64String($restored)) { throw 'Backup mismatch' }
 Write-Output "Verified encrypted backup $file"`;
  console.log(
    execFileSync("pwsh", ["-NoProfile", "-Command", script], {
      input: readFileSync(file).toString("base64"),
      windowsHide: true,
    }).toString(),
  );
} finally {
  db.close();
}
