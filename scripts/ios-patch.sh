#!/usr/bin/env bash
# Adatta il progetto iOS generato da Capacitor (eseguire dopo `cap add ios` / `cap sync ios`):
#  - audio in background (UIBackgroundModes) e sessione audio "playback"
#  - dichiarazione di esportazione (solo crittografia standard)
#  - icona dell'app (resources/icon-1024.png)
set -euo pipefail
cd "$(dirname "$0")/.."
PLIST="ios/App/App/Info.plist"
[ -f "$PLIST" ] || { echo "Info.plist non trovato: esegui prima 'npx cap add ios'"; exit 1; }
PB=/usr/libexec/PlistBuddy

# 1) Audio in background
$PB -c "Delete :UIBackgroundModes" "$PLIST" 2>/dev/null || true
$PB -c "Add :UIBackgroundModes array" "$PLIST"
$PB -c "Add :UIBackgroundModes:0 string audio" "$PLIST"

# 2) Esportazione: solo HTTPS / crittografia standard
$PB -c "Delete :ITSAppUsesNonExemptEncryption" "$PLIST" 2>/dev/null || true
$PB -c "Add :ITSAppUsesNonExemptEncryption bool false" "$PLIST"

# 3) Nome visualizzato
$PB -c "Set :CFBundleDisplayName Palladianist" "$PLIST" 2>/dev/null || $PB -c "Add :CFBundleDisplayName string Palladianist" "$PLIST"

# 4) Sessione audio "playback": l'audio continua a schermo spento e con l'app in background
APPDELEGATE="ios/App/App/AppDelegate.swift"
if [ -f "$APPDELEGATE" ] && ! grep -q "AVAudioSession" "$APPDELEGATE"; then
  python3 - "$APPDELEGATE" <<'PY'
import re, sys
p = sys.argv[1]
s = open(p, encoding='utf8').read()
if 'import AVFoundation' not in s:
    s = s.replace('import UIKit', 'import UIKit\nimport AVFoundation', 1)
needle = re.search(r'func application\(_ application: UIApplication, didFinishLaunchingWithOptions[^{]*\{', s)
if not needle:
    sys.exit('AppDelegate: didFinishLaunchingWithOptions non trovato, aggiungere a mano la sessione audio')
add = '\n        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [])\n        try? AVAudioSession.sharedInstance().setActive(true)'
s = s[:needle.end()] + add + s[needle.end():]
open(p, 'w', encoding='utf8').write(s)
PY
fi

# 5) Icona (1024x1024, senza trasparenza)
ICONSET=$(find ios/App/App/Assets.xcassets -type d -name "AppIcon.appiconset" | head -1)
if [ -n "$ICONSET" ] && [ -f resources/icon-1024.png ]; then
  rm -f "$ICONSET"/*.png
  cp resources/icon-1024.png "$ICONSET/AppIcon-1024.png"
  cat > "$ICONSET/Contents.json" <<'JSON'
{
  "images" : [
    { "filename" : "AppIcon-1024.png", "idiom" : "universal", "platform" : "ios", "size" : "1024x1024" }
  ],
  "info" : { "author" : "xcode", "version" : 1 }
}
JSON
fi
echo "Patch iOS applicata."
