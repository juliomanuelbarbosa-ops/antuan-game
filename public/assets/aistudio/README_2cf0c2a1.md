# Las Aventuras de Antuan

- Play: open `www/index.html`. Six levels, original music generated in code (no audio files).
- Progress, best rank and mute are saved on the device.
- Title picture and outfit photos are in `art/` (`outfits.py` rebuilds them) and embedded in `src/game.html`.
- Character art is built into the game; `www/spritesheet.png` is the cleaned copy.
  To change it, replace the data URI after `SPRITES=` in `src/game.html`.
- APK from a phone: upload these files to a GitHub repo (branch `main`),
  keeping the folder structure, including `.github/workflows/apk.yml`.
  Open Actions > Build APK > download `antuan-debug-apk`.
- APK on a computer: `npm install && npx cap add android && npx cap open android`,
  then set `android:screenOrientation="sensorLandscape"` on the activity.
- `src/game.html` is the source; `python3 build.py` regenerates `www/index.html`.
