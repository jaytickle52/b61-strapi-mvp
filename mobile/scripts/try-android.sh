#!/usr/bin/env bash
# Installs the APK on the connected phone or emulator and uses it like a parent would.
#   try-android.sh <apk> <folder for screenshots>
# DEMO_APP_CODE, when set, is a school's code to open. It is never printed.
set -euo pipefail
apk=$1 shots=$2 app=com.banner61.schools
mkdir -p "$shots"

screen() { adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1 && adb shell cat /sdcard/ui.xml || true; }
shot() { adb exec-out screencap -p > "$shots/$1.png"; }
# The words on screen, for the log.
words() { screen | grep -oE '(text|content-desc)="[^"]+"' | sort -u | sed 's/^/  /' || true; }
# Waits until the screen has text matching a pattern.
see() {
  for _ in $(seq 1 "${2:-30}"); do
    ui=$(screen)
    if grep -qE "$1" <<< "$ui"; then echo "ok: $1"; return 0; fi
    sleep 1
  done
  shot failed; echo "Never saw: $1. On screen:"; words; adb logcat -d -t 200 '*:E'; return 1
}
# Taps the middle of the first thing whose text or label starts with this.
tap() {
  local at l t r b
  at=$(screen | grep -oE "<node[^>]*(text|content-desc)=\"($1)[^>]*>" | head -1 | grep -oE 'bounds="[^"]+"' | grep -oE '[0-9]+' | tr '\n' ' ' || true)
  [ -n "$at" ] || { shot failed; echo "Nothing to tap: $1. On screen:"; words; return 1; }
  read -r l t r b <<< "$at"
  adb shell input tap $(((l + r) / 2)) $(((t + b) / 2))
}

# A slow emulator's own "isn't responding" boxes would cover the app.
adb shell settings put global hide_error_dialogs 1
adb install -r "$apk"
adb logcat -c
adb shell am start -W -n "$app/.MainActivity" > /dev/null
see 'Enter Your School' 90
shot 1-first-launch

# Turned away by the live site, not "couldn't connect": the app and the website are talking.
tap 'School code|XXXX-XXXX'
adb shell input text ZZZZ2222
adb shell input keyevent KEYCODE_ENTER
see 'That code didn' 40
shot 2-wrong-code

if [ -n "${DEMO_APP_CODE:-}" ]; then
  adb shell pm clear "$app" > /dev/null
  adb shell am start -W -n "$app/.MainActivity" > /dev/null
  see 'Enter Your School' 60
  tap 'School code|XXXX-XXXX'
  adb shell input text "$DEMO_APP_CODE"
  adb shell input keyevent KEYCODE_ENTER
  see 'Home|Grades|Calendar' 60
  sleep 5
  shot 3-school; words
fi

if adb logcat -d | grep -E "Process: $app|E ReactNativeJS"; then echo 'The app reported an error'; exit 1; fi
