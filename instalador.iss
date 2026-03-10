;======================================
; INSTALADOR ETIQUETAR APP
;======================================
; Este script crea un instalador profesional con Inno Setup
; Descarga Inno Setup de: https://jrsoftware.org/isdl.php

#define MyAppName "Etiquetar App"
#define MyAppVersion "1.0"
#define MyAppPublisher "Tu Empresa"
#define MyAppExeName "EtiquetarApp.exe"

[Setup]
; Información básica
AppId={{UNIQUE-APP-ID-12345678-1234-1234-1234-123456789012}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\EtiquetarApp
DefaultGroupName={#MyAppName}
AllowNoIcons=yes
OutputDir=instalador_output
OutputBaseFilename=EtiquetarApp_Instalador
Compression=lzma
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
DisableProgramGroupPage=yes

; Iconos y estilo
SetupIconFile=compiler:SetupClassicIcon.ico
UninstallDisplayIcon={app}\{#MyAppExeName}

; Idioma
ShowLanguageDialog=no

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"

[Tasks]
Name: "desktopicon"; Description: "Crear icono en el escritorio"; GroupDescription: "Iconos adicionales:"; Flags: unchecked
Name: "defenderexclusion"; Description: "Agregar exclusión en Windows Defender (recomendado)"; GroupDescription: "Seguridad:"; Flags: checked

[Files]
; Copiar todos los archivos de la aplicación
Source: "dist_pkg\EtiquetarApp\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
; Acceso directo en el menú inicio
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\Desinstalar {#MyAppName}"; Filename: "{uninstallexe}"
; Acceso directo en el escritorio (opcional)
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
; Agregar exclusión a Windows Defender si el usuario lo seleccionó
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-Command ""Add-MpPreference -ExclusionPath '{app}' -ErrorAction SilentlyContinue"""; Flags: runhidden; Tasks: defenderexclusion
; Preguntar si quiere ejecutar la aplicación al finalizar
Filename: "{app}\{#MyAppExeName}"; Description: "Ejecutar {#MyAppName}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
; Remover exclusión de Windows Defender al desinstalar
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-Command ""Remove-MpPreference -ExclusionPath '{app}' -ErrorAction SilentlyContinue"""; Flags: runhidden

[Code]
procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssPostInstall then
  begin
    // Crear carpetas necesarias
    CreateDir(ExpandConstant('{app}\uploads'));
    CreateDir(ExpandConstant('{app}\logs'));
  end;
end;

[Messages]
spanish.WelcomeLabel2=Esto instalará [name/ver] en su computadora.%n%nEsta aplicación permite generar códigos de barras desde archivos Excel de manera fácil y rápida.%n%nSe recomienda cerrar todas las demás aplicaciones antes de continuar.
spanish.FinishedLabel=La instalación de [name] se ha completado.%n%nPuede ejecutar la aplicación haciendo doble clic en el icono del escritorio o desde el menú inicio.
