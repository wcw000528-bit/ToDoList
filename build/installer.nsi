Unicode true
Name "To Do List"
OutFile "..\release\To Do List Setup 1.0.0.exe"
InstallDir "$LOCALAPPDATA\Programs\To Do List"
RequestExecutionLevel user

Page directory
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles

Section "Install"
  SetOutPath "$INSTDIR"
  File /r "${APP_DIR}\*.*"

  CreateDirectory "$SMPROGRAMS\To Do List"
  CreateShortCut "$SMPROGRAMS\To Do List\To Do List.lnk" "$INSTDIR\To Do List.exe"
  CreateShortCut "$DESKTOP\To Do List.lnk" "$INSTDIR\To Do List.exe"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\To Do List" "DisplayName" "To Do List"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\To Do List" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\To Do List" "DisplayVersion" "1.0.0"
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\To Do List" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\To Do List" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\To Do List.lnk"
  Delete "$SMPROGRAMS\To Do List\To Do List.lnk"
  RMDir "$SMPROGRAMS\To Do List"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\To Do List"
  RMDir /r "$INSTDIR"
SectionEnd
