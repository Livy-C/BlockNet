; BlockNet installer customisation.
; Injected by electron-builder via nsis.include; compiled with -INPUTCHARSET UTF8.

; The wizard footer. Keeps the fictional-universe branding on every page.
BrandingText "BlockNet · Blockrooms ARG"

!macro customInstall
  ; Remember the install location so support instructions can point at it.
  WriteRegStr HKCU "Software\BlockNet" "InstallLocation" "$INSTDIR"

  ; electron-builder's protocols config does not create the handler key for a
  ; per-user silent install, and the app only registers it on first launch.
  ; Write both handlers here so blr:// and blockrooms:// work right after setup.
  WriteRegStr HKCU "Software\Classes\blockrooms" "" "URL:blockrooms"
  WriteRegStr HKCU "Software\Classes\blockrooms" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\blockrooms\shell\open\command" "" '"$INSTDIR\BlockNet.exe" "%1"'
  WriteRegStr HKCU "Software\Classes\blr" "" "URL:blr"
  WriteRegStr HKCU "Software\Classes\blr" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\blr\shell\open\command" "" '"$INSTDIR\BlockNet.exe" "%1"'

  ; Two shells, two shortcuts. The stock BlockNet shortcut keeps the Chrome
  ; layout; this second one launches the same exe with the IE6 skin.
  CreateShortCut "$DESKTOP\BlockNet IE6.lnk" "$INSTDIR\BlockNet.exe" "--layout=ie6" "$INSTDIR\BlockNet.exe" 0
  CreateShortCut "$SMPROGRAMS\BlockNet IE6.lnk" "$INSTDIR\BlockNet.exe" "--layout=ie6" "$INSTDIR\BlockNet.exe" 0
!macroend

!macro customUnInstall
  ; Bookmarks and ARG progress live in Electron's userData directory. Ask once
  ; instead of either silently keeping a stranger's save or silently deleting it.
  ${IfNot} ${Silent}
    MessageBox MB_YESNO|MB_ICONQUESTION "是否同时删除 BlockNet 的收藏与游戏存档？$\r$\n$\r$\n选择“是”会清空进度；选择“否”会保留，方便重新安装后继续。" /SD IDNO IDNO blocknet_keep_profile
    RMDir /r "$APPDATA\BlockNet"
  ${EndIf}
  blocknet_keep_profile:
  Delete "$DESKTOP\BlockNet IE6.lnk"
  Delete "$SMPROGRAMS\BlockNet IE6.lnk"
  DeleteRegKey HKCU "Software\BlockNet"
  ; Drop the protocol handlers too: electron-builder writes them at install
  ; time but its stock uninstaller leaves them pointing at a deleted exe.
  DeleteRegKey HKCU "Software\Classes\blockrooms"
  DeleteRegKey HKCU "Software\Classes\blr"
!macroend