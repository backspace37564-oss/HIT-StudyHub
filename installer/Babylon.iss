#ifndef AppVersion
  #error "Set AppVersion from the application configuration."
#endif
#ifndef PortableExe
  #error "Set PortableExe to the built 64-bit executable."
#endif

#define ProductName "巴比伦"
#define AppExe "Babylon.exe"

[Setup]
AppId={{48337FD9-1898-475B-8EED-C4CF1D724FCD}
AppName={#ProductName}
AppVersion={#AppVersion}
AppPublisher=HIT-StudyHub
AppPublisherURL=https://github.com/backspace37564-oss/HIT-StudyHub
DefaultDirName={localappdata}\Programs\Babylon
DefaultGroupName={#ProductName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
SetupIconFile=..\assets\app.ico
UninstallDisplayIcon={app}\{#AppExe}
OutputDir=..\dist
OutputBaseFilename=Babylon_v{#AppVersion}_Windows_Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes

[Languages]
Name: "chinesesimplified"; MessagesFile: "ChineseSimplified.isl"

[Tasks]
Name: "desktopicon"; Description: "创建桌面快捷方式"; Flags: unchecked

[Files]
Source: "{#PortableExe}"; DestDir: "{app}"; DestName: "{#AppExe}"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\{#ProductName}"; Filename: "{app}\{#AppExe}"
Name: "{autodesktop}\{#ProductName}"; Filename: "{app}\{#AppExe}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#AppExe}"; Description: "启动巴比伦"; Flags: nowait postinstall skipifsilent
