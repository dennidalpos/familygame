; Installer Windows di FamilyGame (Inno Setup 6).
; Compilato da tools/dist/build.mjs, che passa AppVersion, StageDir, OutputDir e OutputName.
#ifndef AppVersion
  #error Avvia la build con: npm run dist (nella cartella app)
#endif

[Setup]
AppId={{6F3C2B1E-8A4D-4C57-9E21-7B5D0A9C3F18}
AppName=FamilyGame
AppVersion={#AppVersion}
AppVerName=FamilyGame {#AppVersion}
DefaultDirName={autopf}\FamilyGame
DefaultGroupName=FamilyGame
DisableProgramGroupPage=yes
; Per utente, senza diritti di amministratore (si può scegliere "per tutti" nel dialogo).
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir={#OutputDir}
OutputBaseFilename={#OutputName}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
UninstallDisplayName=FamilyGame
UninstallDisplayIcon={app}\runtime\node.exe

[Languages]
Name: "it"; MessagesFile: "compiler:Languages\Italian.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "{#StageDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[InstallDelete]
; Un aggiornamento non deve lasciare file di versioni precedenti.
Type: filesandordirs; Name: "{app}\web"
Type: filesandordirs; Name: "{app}\node_modules"

[Icons]
Name: "{autoprograms}\FamilyGame"; Filename: "{app}\FamilyGame.cmd"; WorkingDir: "{app}"; Comment: "Avvia il server e apre la pagina con il QR"
Name: "{autodesktop}\FamilyGame"; Filename: "{app}\FamilyGame.cmd"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\FamilyGame.cmd"; WorkingDir: "{app}"; Description: "Avvia FamilyGame"; Flags: postinstall nowait skipifsilent shellexec
