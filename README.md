# Austerbitz

[Play in your browser](https://www.deep-tech-week.com/games/austerbitz) · [Grand Campaign](https://www.deep-tech-week.com/games/austerbitz#grand) · [Campaign editor](https://www.deep-tech-week.com/games/austerbitz#editor)

Command a French regiment from 1792 to Waterloo in a pixel-art 3D strategy game. Lead your companies through 24 campaigns and 180 battlefields, or see how long they can hold out against the risen dead in Seven Nights.

![Austerbitz title screen with a regiment on the march](docs/austerbitz.png)

Between battles, walk the camp, review the troops, promote veterans and decide which companies to bring forward. The wounded can return to duty. Lost standards can change hands again. Your campaign saves in the current browser, separately for each site.

Open **Battles** to try ten [campaign operations](docs/BATTLE-DESIGN.md), including the breakout at Bailén, the two-stage march at Auerstedt, a moving column, timed relief and a standard raid. Practice leaves your campaign untouched.

## Headquarters

Use **Camp** to build facilities, pack a support crew and set rations. In **Review army**, use **←** and **→** to cycle through the companies in card order, or select a company to manage its skills, kit, banners and recruits. **Personnel** covers the muster roll, staff appointments and service records. **Regiment** includes Traditions, Colours and the campaign journal. **Orders** covers expeditions and deployment.

* **Supplies** pay for facilities and the march. The staff college, sutlers’ stalls and convalescent garden depend on the barracks, train and hospital respectively.
* **Research** has 36 studies in six branches. Start with 3 RP and earn 2 per win plus 1 for fulfilling all orders. In the Grand Campaign the staff college adds 1 RP per level on the first win in each theatre.
* **Attachés** have two starting desks. Appoint a specialist for 24 supplies, then fund their two training paths to qualify for their final skill. Extra desks start at 32 supplies.
* **Crews** let you bring one of seven services into a battle. Water carriers speed recovery after a run. The repair party restores damaged camp sites after ten seconds of quiet. Crew upgrades take supplies and service marks.
* **Defences** travel with you. Start with the breastworks and guardhouse to unlock the gabion yard. A belfry shortens the rally cooldown.
* **Renown** buys Traditions. Company skill points and soldier experience stay with the troops that earn them.

Campaign maps use [NOAA ETOPO1](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO1/data/ice_surface/grid_registered/binary/) relief and [Natural Earth](https://www.naturalearthdata.com/downloads/10m-physical-vectors/) geography. The tracks between battle sites illustrate travel over the terrain. See [the atlas generator](scripts/atlas-terrain.py) for source files.

### Mission briefing

Before choosing companies, check the objectives, weather and opposing force. Click the map to enlarge it. Hire Colette Vallin in **Review army → Attachés** to learn more about the enemy. Her two paths reveal wave sizes and planned approaches. The spy report also appears in the campaign atlas.

Completing an assignment leaves surviving troops and reinforcements in play. Breakouts, ambushes, standard raids and withdrawals let you leave with victory after fulfilling your orders. Other battles continue until the enemy is defeated or routed. Marching battles also require both posts.

### Marching

Right-click open ground to walk. Double right-click to run that leg. Hold Shift to add a waypoint. Press **R** or use the pace button to switch selected infantry and cavalry between walking and running. Running costs more fatigue. Right-drag to set frontage. During deployment, R opens the muster book and rotates a placement while building.

### Field care

In **Camp → Research → Field care**, learn **Field nursing** for 3 RP. Open **Hospital** and choose a company for the next battle. Its deployment sets a fixed stretcher post. Hold **Space** to see the 26 m area. Select a company and click **Rescue** to move the post to its position, or press it again to clear. Two trips in three favour casualties in the area. Every third trip takes the oldest reachable request. The separate aid tent heals nearby soldiers still on their feet.

**Ward rounds** lets you prioritise specialists or experienced troops during collection, group treatment and morning discharge. **Convalescents** earns one renown per rank on a campaign victory when three different soldiers have returned from the ward. The report accounts for each stage of evacuation. The next muster distinguishes vacancies from places held for the wounded.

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

The [progression study](docs/progression/README.md) maps camp services, company and soldier experience, and the research tree. Its interactive diagrams compare current rules with proposed changes.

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
