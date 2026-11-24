; Personnalisation de l'installateur NSIS (electron-builder charge build/installer.nsh tout seul).
; Page de fin : « Lancer <application> » puis la case « Créer un raccourci sur le bureau », cochée par défaut.
; Le modèle ne crée aucun raccourci de bureau (createDesktopShortcut: false) : la case le crée, à la fin.
; Réinstallation ou mise à jour : le fichier .lnk porte toujours le même nom, il est remplacé, jamais en double.
; Désinstallation : le raccourci est retiré (sauf pendant une mise à jour, où le modèle garde les raccourcis).

!macro customFinishPage
  Function StartApp
    ${if} ${isUpdated}
      StrCpy $1 "--updated"
    ${else}
      StrCpy $1 ""
    ${endif}
    ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"
  FunctionEnd

  Function CreerRaccourciBureau
    CreateShortCut "$newDesktopLink" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" 0 "" "" "${APP_DESCRIPTION}"
    ClearErrors
    WinShell::SetLnkAUMI "$newDesktopLink" "${APP_ID}"
  FunctionEnd

  !define MUI_FINISHPAGE_RUN
  !define MUI_FINISHPAGE_RUN_FUNCTION "StartApp"
  ; Case cochée par défaut (pas de MUI_FINISHPAGE_SHOWREADME_NOTCHECKED) ; la fonction n'est appelée que si elle est cochée.
  !define MUI_FINISHPAGE_SHOWREADME ""
  !define MUI_FINISHPAGE_SHOWREADME_TEXT "Créer un raccourci sur le bureau"
  !define MUI_FINISHPAGE_SHOWREADME_FUNCTION "CreerRaccourciBureau"
  !insertmacro MUI_PAGE_FINISH
!macroend

; Installation silencieuse (sans page de fin) : raccourci créé pour une première installation seulement.
!macro customInstall
  ${if} ${Silent}
  ${andIfNot} ${isUpdated}
    CreateShortCut "$newDesktopLink" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" 0 "" "" "${APP_DESCRIPTION}"
    ClearErrors
    WinShell::SetLnkAUMI "$newDesktopLink" "${APP_ID}"
  ${endIf}
!macroend

!macro customUnInstall
  ${ifNot} ${isKeepShortcuts}
    WinShell::UninstShortcut "$oldDesktopLink"
    Delete "$oldDesktopLink"
    ; Raccourci créé sous le nom actuel si le nom a changé entre deux versions.
    Delete "$newDesktopLink"
  ${endIf}
!macroend
