# Austerbitz

[Play in your browser](https://www.deep-tech-week.com/games/austerbitz) · [Grand Campaign](https://www.deep-tech-week.com/games/austerbitz#grand) · [Campaign editor](https://www.deep-tech-week.com/games/austerbitz#editor)

Command a French regiment from 1792 to Waterloo in a pixel-art 3D strategy game. Lead your companies through 24 campaigns and 180 battlefields, or see how long they can hold out against the risen dead in Seven Nights.

![Austerbitz title screen with a regiment on the march](docs/austerbitz.png)

Between battles, walk the camp, review the troops, promote veterans and decide which companies to bring forward. The wounded can return to duty. Lost standards can change hands again. Your campaign saves in the current browser, separately for each site.

Open **Battles** to try ten [campaign operations](docs/BATTLE-DESIGN.md), including the breakout at Bailén, the two-stage march at Auerstedt, a moving column, timed relief and a standard raid. Practice leaves your campaign untouched.

## Run locally

Use Node.js 22.13 LTS or Node.js 24+ and npm. The game runs in a WebGL 2 browser.

```sh
git clone https://github.com/anderote/austerbitz-game.git
cd austerbitz-game
npm ci
npm run dev
```

Vite opens `/regiment.html`. Add `#grand` to open the campaign map or `#editor` to start making a campaign.

## Build for offline play

```sh
npm run build
```

Open **dist/Austerbitz.html** directly in a browser. The single file contains the game, graphics, fonts and 17 instrumental tracks. Open **dist/regiment-preview/atlas.html** to explore the field plans and alternate endings without touching a save.

## Change the game

- Start in the [campaign editor](https://www.deep-tech-week.com/games/austerbitz#editor) to experiment with terrain and orders.
- For a custom campaign, see the [atlas guide](docs/regiment/README.md) and the [scenario files](src/regiment/scenarios).
- The [game entry point](src/regiment/main.ts) connects the interface to the [battle simulation](src/regiment/battle.ts) and [campaign state](src/regiment/regiment.ts).
- The [orchestra notes](scripts/regiment-score/README.md) cover the arrangements, source melodies, sample credits and optional music build. Press **Shift + M** in the field to choose a piece.

## Verify a build

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
npm run test:atlas
```

The browser tests use fresh profiles. Set `CHROME_PATH` to use an existing Chromium or Chrome executable instead of downloading one.
