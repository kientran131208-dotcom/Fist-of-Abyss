# Fist of Abyss

**[Play in your browser](https://kientran131208-dotcom.github.io/Fist-of-Abyss/)** · Keyboard and touch controls · No installation required

An offline, top-down pixel-art roguelike. Choose one of six martial artists, equip a different glove on each hand and chain attacks to fill the Rage meter. Your school and glove combination determine how you finish the fight.

![First wave in the Volcano dungeon](docs/combat.jpg)

## Play locally

Serve the bundled game from the repository root with Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory Game
```

Open [the local game](http://127.0.0.1:8080/). For a single file that works offline, use the build instructions below.

**Four Realms** takes you through three stages per realm. Pick a boon after stage two, then find the boss room in stage three. **Three Realms** has a separate checkpoint and an optional Asura difficulty. **Training** lets you test fighters, gloves, spirits and boss phases.

During a run, choose **Pause → Home** to freeze the current room. Select the same mode to resume it. Starting a different mode or closing the game leaves the checkpoint at the start of the stage. Training ends when you go Home.

| Action | Keyboard |
| --- | --- |
| Move | WASD or arrow keys |
| Attack with the left or right hand | J / K |
| Dodge | Space |
| School skill / ultimate | L / R |
| Equip a glove | Q / E |
| Open a chest or use a gate | F |
| Inventory / map | I / M |
| Pause | Esc |

Touch controls support moving and attacking at the same time.

## Build and test

Use Python 3, Node.js 20 or newer, and npm. Run these commands from the repository root.

```sh
npm ci
npm run build
npm test
```

The build generates the shared app entry point in `Game/index.html` and the standalone game in `dist/Fist-of-Abyss.html`. Edit the scripts, HTML templates, styles and animation data in `src/`. The file `src/scripts.txt` sets the script load order. Art assets live in `Game/`.

The tests use Chrome through Playwright. Set `CHROME_PATH` to a local Chromium executable if needed. The suite checks desktop and touch navigation, Home and Resume, dungeon progression, purchases, checkpoints and victory.

## GitHub Pages

The [Pages workflow](.github/workflows/pages.yml) builds the game and publishes the contents of `Game/` when game files change on `main`. You can also run it manually from the Actions tab. The first visit downloads about 62 MB of art.

## Native projects

Keep the platform folders next to `Game/`. Each app uses the same local game files.

| Target | Build |
| --- | --- |
| Android | Open `Android/` in Android Studio with JDK 17 and SDK 35, or run `cd Android && ./gradlew :app:assembleDebug`. |
| iPhone and iPad | Open `Apple/FistOfTheAbyss.xcodeproj` in Xcode. Select your signing team and bundle ID for a device build. The project targets iOS 16 and later. |
| Apple Silicon Mac | Install the Xcode command line tools and run `./Mac/build.sh` on macOS 13 or later. The script produces a locally signed app in `Mac/`. |

The game and app display name is **Fist of the Abyss**. The Barlow Condensed font is distributed under the [SIL Open Font License](Barlow-Condensed-LICENSE.txt).
