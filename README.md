# Austerbitz · Napoleonic Infantry Tycoon

[Play in your browser](https://www.deep-tech-week.com/games/austerbitz) · [Grand Campaign](https://www.deep-tech-week.com/games/austerbitz#grand) · [Campaign editor](https://www.deep-tech-week.com/games/austerbitz#editor)

The [interactive tutorial](https://www.deep-tech-week.com/games/austerbitz#tutorial) walks you through eleven short field and camp exercises. Use the lesson list to jump in anywhere. Practice leaves your campaign save intact.

Command a French regiment from 1792 to Waterloo in a pixel-art 3D strategy game. Lead your companies through 24 campaigns and 180 battlefields, or see how long they can hold out against the risen dead in Seven Nights.

![Austerbitz title screen with a regiment on the march](docs/austerbitz.png)

Between battles, walk the camp, review the troops, promote veterans and decide which companies to bring forward. The wounded can return to duty. Lost standards can change hands again. Your campaign saves in the current browser, separately for each site.

After each march the campaign map opens over camp. The tricolour follows your route for 12 seconds. **Historical context** describes the ground, the people involved and what followed. Choose **Read on** to turn the page or **Full page** for a larger view. **Esc** returns to the map. Changing orders preserves your place. Reopen the account at any visited stop on the campaign map. The [accounts](docs/regiment/dispatches/README.md) work offline. Their source links open online. At 17 stops in the Grand Campaign, choose which of two assignments to take. Use **Choose orders** in camp to change your mind before deploying. On other days, **March route** reopens the map of your last march.

Open **Battles** to try any of the 180 [campaign fields](docs/BATTLE-DESIGN.md). Search by battle, year or place. Check the field plan, orders and history before deploying. The **Field armies** filter lists 76 battles with a wider front. Choose **Regiment** for the smaller drill. **Grand battles** offers 21 fields where you can command 50 companies on Regular or Imperial. Choose 24 to open the battle. The rest arrive in later waves.

The picker compares your deployed soldiers and their allies with the enemy's first wave. The live counter shows troops currently fighting. **History** gives the historical context, estimates where available and sources. These estimates guide the balance of the two armies. Each soldier you see in combat is simulated individually. Practice leaves your campaign untouched.

Choose **Endless Mode** (`#endless`) on the main menu to deploy all 6,144 soldiers together on the Marchfeld with 100,000 crowns and full kit. All 50 companies start at level 100 and earn promotions in battle. The first attack brings 4,200 enemies. Subsequent attacks grow to 6,000 each and continue until defeat or withdrawal. Each credited kill pays five crowns. Open **Camp** to improve the hospital, stretcher teams, towers and breastworks during the battle. The game records your best wave and kill count separately from campaign saves.

## Headquarters

After defeat, refit in camp or retry the same battle. Your original force and defences return with combat XP, training, bounties and recovered supplies up to capacity. Field purchases reset. Victory rewards still require a win.

Enemy regiments match the average earned level of deployed companies at deployment. Later waves keep that level. Jemappes has a fixed garrison and two finite reserve waves. Each wave can field at most 60% and 85% of your standing troops respectively. Unused reserves never carry over. Campaign infantry on Volley fire one extra rank with the volley bonus. At will adds two full firing ranks at ordinary damage. Neither changes training. Infantry firing on the move march at 60% pace, or 90% while flanked, exposed from behind or scattered.

Camp and Parade share the same two rows of shortcuts. Find **Banners** and **Pennants** inside **Colours**. **Start next mission** opens the briefing or deployment.

Use **Camp** to build facilities, pack a support crew and set rations. Hover over buildings or upgrade cards to see the current benefit, price and next improvement. On **Parade**, use **←** and **→** to cycle through the companies in card order, or select a company to manage its skills, kit, banners and recruits. **Personnel** covers the muster roll, staff appointments and service records. **Regiment** includes Traditions, Colours and the campaign journal. **Orders** covers expeditions and deployment.

* **Supplies** pay for facilities and the march. The staff college, sutlers’ stalls and convalescent garden depend on the barracks, train and hospital respectively.
* **Research** has 36 studies in six branches. Start with 3 RP and earn 2 per win plus 1 for fulfilling all orders. In the Grand Campaign the staff college adds 1 to 15 RP on the first win in each theatre.
* **Attachés** have two starting desks. Appoint a specialist for 24 supplies, then fund their two training paths to qualify for their final skill. Extra desks start at 32 supplies.
* **Crews** let you bring one of seven services into a battle. Water carriers speed recovery after a run. The repair party restores damaged camp sites after ten seconds of quiet. Crew upgrades take supplies and service marks.
* **Defences** travel with you. Start with the breastworks and guardhouse to unlock the gabion yard. The guardhouse begins with one tower and adds pairs at levels 7 and 15. Each has its own sentries, damage and range. Hold **Space** to see coverage. Repairs restore the whole chain. A belfry shortens the rally cooldown.
* **Captured colours** train your reserves. A company can send up to five volunteers for flags and supplies. A swarm blocks a new pickup. Once a runner sets out, approaching zombies alone won't turn him back. Each soldier can carry one enemy standard. While holding it, the bearer deals 2.5× damage, takes half combat damage, reloads 50% faster and gains 25 points of aim. Every flag adds 3% melee and ranged damage and 0.25 morale per second to its company. This stacks across victories while you keep the flags. The runner must reach the assigned flag and stay four seconds. Only troops in formation activate the wider pickup ring. During the 30 seconds after victory, volunteers also collect loose provisions. Keep troops in the pickup ring for four seconds to claim a flag. Marching ranks and successive companies can share the time. Enemy guards contest the pickup, and leaving the ring empty resets progress. In **Colours**, select three of one arm or one of each. **Max sets** previews as many trios as the wagons can hold, lower grades first. Review the remaining training bonus before selling. Regular, veteran and elite flags pay 5, 8 and 12 supplies plus 1, 2 and 3 crowns respectively. Sold colours still count toward victory income.
* **Renown** buys Traditions. Company skill points and soldier experience stay with the troops that earn them.

Grand Campaign infantry reach **level 900**, cavalry and artillery **850**. The endless march keeps your veteran companies earning XP after the finale. At levels 100, 250, 400, 600 and the cap they earn the titles Veterans, Elite, Grognards, Legends and Immortals. These titles track the company’s service separately from individual soldiers’ grades.

Each promotion gives one stat point and every third promotion gives one skill point. Each stat takes up to 150 points, with smaller bonuses after 50. Each skill has 15 ranks. Ranks 2–4 add 12% of the base effect each, then 5–15 add 3% each. **Shift-click** a stat or skill for up to ten ranks per eligible company. Training stops at prerequisites and available points.

Campaign maps use [NOAA ETOPO1](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO1/data/ice_surface/grid_registered/binary/) relief and [Natural Earth](https://www.naturalearthdata.com/downloads/10m-physical-vectors/) geography. The tracks between battle sites illustrate travel over the terrain. See [the atlas generator](scripts/atlas-terrain.py) for source files.

### Mission briefing

Read the [battlefield notes](docs/BATTLEFIELDS.md) for the 30 individually studied landscapes. Look for approach roads, usable crossings and high ground on the briefing map. Reinforcements and supply columns can enter from the edges. Rain can ease and return during a battle.

Check the deployment line before placing companies. The three buttons beside the company cards select all deployed infantry, cavalry or artillery. Use **Option / Alt + I**, **C** or **A** respectively.

Hold **Space** to see company orders, their destinations and facing, numbered waypoints, attack arrows and firing arcs. Selected companies show gold routes. Blue routes belong to the rest of the army. Release Space to return to the battle.

Select a battery and click the ammunition name beside its fire orders. **Round shot** has full range and can bounce twice. **Explosive** bursts on impact at 78% range. **Canister** spreads out at 40% range. The order applies to all selected cannons and keeps their current reload progress. Automatic fire looks for the centre of a formation. An explicit target or priority overrides it.

Halt a battery and press **Shift + B**, then click a point to keep firing at the ground. Press **Backspace** to stop. Right-click an enemy camp with a battery to bombard it.

A fallen gun crew leaves its carriage on the field. Select infantry and right-click each abandoned gun to dispatch a separate volunteer. You can give several orders while paused, including to guns at the edge of the enemy deployment zone. **Shift + right-click** picks a carriage under an enemy. Dotted lines show the men on their way. **Backspace** halts the company and recalls the volunteers still on their way. Troops halted alongside an unclaimed gun can also recover it automatically outside the enemy arrival strip. A volunteer needs 2½ seconds clear of enemies to take over the gun for the rest of this battle. The enemy can recover it too. Use **Spike** on a stationary battery to disable its pieces permanently. Press it again or halt within four seconds to cancel.

Both armies are protected from their own fire. Ordinary flames on the ground are dangerous to everyone, including stretcher teams. Volunteers recovering flags or supplies and teams fetching casualties wait for a route clear of large zombie crowds.

Zombies rise on foot, including fallen riders. About 70% of the risen linger within 4 m of where they rose, 20% roam up to 9–17 m and the rest range up to 24–40 m. They investigate fighting and pursue nearby living troops. Occasionally a group forms crooked ranks and tries a badly aimed volley. You can clear the field without hunting down these stragglers. Regular waves advance as usual.

On the **retreat from Moscow**, frozen bodies lie on the routes through Medyn, Yelnya, Krasny, Orsha and the Berezina. Ice-blue lights mark them. Send a torch from 12 m away or get through quickly. Once your troops come within 9 m, six of the dead rise after a four-second warning and infection spreads.

Green lights mark **restless mounds**. An outbreak needs 36 bodies within 5 m, including at least 12 within 2.5 m. Once awake, infection can spread through scattered casualties. As the pile grows, the dead rise in groups of up to eight and the affected ground spreads from 7 m to as far as 28 m. Each rise consumes an actual casualty, including fallen zombies that have rested for six seconds. Explosive impacts damage living targets throughout the blast. Only the central fifth of its radius (at most 0.85 m) clears remains and rot. Risen soldiers keep their uniforms. Empty ground stays quiet until there are bodies again. In Seven Nights, revival rates build up across the siege. Hold **Space** to see the affected ground.

Violet lights warn of **deadly rot**. With at least 54 bodies in a 5 m core, the mound targets one living soldier at a time, including enemies. An exposed soldier turns after 12 seconds, a wounded one after six. March clear or get the wounded onto stretchers to break exposure. Equip an infantry company with **Torches** under **Gear**, select it and press **T**, then left-click dry ground to burn casualties before a mound forms. Right-click or press Escape to cancel targeting. You can also right-click a glow directly. Fire spreads between bodies. Deeper layers keep burning longer and horse carcasses burn three times as long as a foot casualty at the same depth. Black smoke rises and drifts downwind. With gore enabled, blood runs downhill and pools in hollows. **T** opens Traditions before battle.

Open **Defences** with **Y** and select Barricade, Rampart or Abatis. Right-click the first post, then each bend or endpoint. Check the price on the preview before placing each span. Left-click to finish. On touchscreens, tap each post and use **Done**. Gatehouses stay under **Build** and accept barriers at both ends.

A garrison can buy **Firing steps** for six crowns each, up to three raised rows. **Walls** add durability independently. At wall level III choose a company bonus path. Play **Lobau** or **Winter depot** to defend the camp. Keep the wagons and hospital standing for the mission bonus.

Campaign armies can grow to **50 companies** as you expand the barracks. Returning Guard companies have their own places. Most battles call for a detachment or a field army of up to 24 companies. New campaigns have 21 grand battles for larger armies. Older saves keep the five original grand battles at Austerlitz, Jena, Eylau, Borodino and Waterloo. Pick up to 24 companies for the opening line. The other cards show when each column will arrive. Reinforcements can bring your total up to 8,000 over the whole battle, subject to your roster and casualties. Allies count separately. The largest engagements can last 18 waves. Enemy numbers on the briefing count all waves combined.

Before choosing companies, check the objectives, weather and opposing force. Click the map to enlarge it. Hire Colette Vallin in **Review army → Attachés** to learn more about the enemy. Her two paths reveal wave sizes and planned approaches. The spy report also appears in the campaign atlas.

The briefing tells you which camps will be present. A **Fixed force** leaves the hospital and wagons behind. **Regimental camp** brings your train. In **Two camps** the opposing army has its own stretcher teams and beds. Cut the evacuation route by holding its baggage flag uncontested with four soldiers for eight seconds, destroying all the hospital tents or wrecking both wagons. Torches, artillery and zombies can all damage the camp. Hover over an enemy to check its level and current orders.

Completing an assignment leaves surviving troops and reinforcements in play. Breakouts, ambushes, standard raids and withdrawals let you leave with victory after fulfilling your orders. Other battles continue until the enemy is defeated or routed. Marching battles also require both posts.

### Marching

Bodies settle more tightly as the pile grows. Deep piles slow troops and block sight. Green lights warn you before a dense pile wakes. Denser piles wake sooner. Buy **Torches** once per infantry company for 8 crowns under **Gear**. Any available soldier can throw, and separate orders can run at the same time. Select the infantry company and right-click the glow. The nearest available soldier moves into throwing range (initially 12 m), winds up and throws, then rejoins the ranks. Movement orders or a rout interrupt the throw before release. On impact the mound stops raising the dead. Fire spreads through nearby bodies, gradually lowering the pile and leaving ash. Ordinary fire kills exposed wounded. In **Camp → Research → The outbreak**, study **Missing rolls** and then **Blue Flame**. Torch-equipped infantry automatically carry both types. **Shift + T** burns only active zombies, leaving bodies, buildings and living troops intact. **Bearer relays** adds three evacuation teams. Zombies attack exposed crews. A lost team takes 18 seconds to replace, with another replacement every 10 seconds if needed. A besieged hospital suspends dispatch until the area clears.

**Camp → Research → Torches** adds six upgrades. **Throwing drill** extends range to 16 m and **Balanced shafts** to 20 m. **Hot pitch** raises damage by 50%. **Bound wicks** prolongs ground fires, **Storm torches** protects them in rain and **Fire pots** widens the burn area.

An unburned pile stays active through the battle. It can raise even a single body within its reach, including zombies killed there again. Each body has to lie still for at least six seconds. If the ground is empty the pile waits. A credited zombie kill gives the soldier 2 XP and the company one kill toward promotion. Killing the same zombie repeatedly pays only once. Put down your own risen soldiers, then clear the area. Stretcher teams can carry them to treatment and return them to their company with their experience.

Right-click open ground to walk. Double right-click to run that leg. Hold Shift to add a waypoint. Press **R** or use the pace button to switch selected infantry and cavalry between walking and running. Running costs more fatigue. Right-drag to set frontage, down to a single file where space permits. Choose **Column** to narrow the front, **[** or **]** to adjust by one file and **L** to return to line. During deployment, R opens the muster book and rotates a placement while building.

### Field care

In **Camp → Research → Field care**, learn **Field nursing** for 3 RP. Open **Hospital** and choose a company for the next battle. Its deployment sets a fixed stretcher post. Hold **Space** to see the 26 m area. Select a company and click **Rescue** to move the post to its position, or press it again to clear. Two trips in three favour casualties in the area. Teams prioritise the nearest safe casualty and avoid zombies. Every third trip considers the entire field. Field nursing also opens battlefield aid posts. Each post has four beds plus upgrades. It takes eight seconds longer to treat patients there. Stretchers reserve beds and favour nearby sites with room. Hold **Space** to see the queue at each tent.

Infantry fire from the exposed edge facing the enemy. Rank training lets them fire from deeper positions. A gap in a file exposes the next musket behind it.

In melee, the front files hold one another at weapon distance. Troops behind them advance as gaps open. Horses need more space and lose speed against a solid line. A galloping rider who drops a zombie can strike one more directly behind it.

Press **F** to fix or remove bayonets. Infantry keep their fire orders and take 20% longer to reload with bayonets fixed. Right-click marks a target without ordering a charge. **Shift + F** orders a charge, **Shift + X** braces and **Shift + G** triggers a surge or cavalry charge.

Facilities and crews have 50 levels. Levels 21–50 expand the army beyond regimental strength. At level 50 the barracks support companies of 264 infantry or 78 cavalry. The wagon train can carry 1,290 supplies before other bonuses. Each captured standard adds a smaller share of victory supplies. Standards held at camp also increase reserve training, with partial XP banked between victories. Fractional rewards carry forward until a whole point, supply or discharge is available. The combat panel shows company averages at rest, with clear aim at half range. Damage varies with the target and each attack. Select an entire arm for ranges across companies, then click cards to include or exclude them.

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

Open **dist/Austerbitz.html** directly in a browser. The single file contains the game, graphics, fonts and 30 instrumental tracks. Open **dist/regiment-preview/atlas.html** to explore the field plans and alternate endings without touching a save.

## Change the game

The [progression study](docs/progression/README.md) maps camp services, company and soldier experience, and the research tree. Its interactive diagrams compare current rules with proposed changes.

- Start in the [campaign editor](https://www.deep-tech-week.com/games/austerbitz#editor) to experiment with terrain and orders.
- For a custom campaign, see the [atlas guide](docs/regiment/README.md) and the [scenario files](src/regiment/scenarios).
- The [game entry point](src/regiment/main.ts) connects the interface to the [battle simulation](src/regiment/battle.ts) and [campaign state](src/regiment/regiment.ts).
- The [orchestra notes](scripts/regiment-score/README.md) cover the arrangements, source melodies, sample credits and optional music build. Press **Shift + M** to choose a piece or **Follow the campaign**. The 30-piece score draws on different playlists for the title, map, camp, deployment, battle, Egypt, the Dead March, the report and the retreat.

## Verify a build

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
npm run test:atlas
```

Run `npm run test:pressure` after building the game to check repeated map loads, a dense zombie battle and twelve returns to a 50-company camp. The test measures simulated steps and drawing separately. It checks graphics resource counts after warmup and reports machine-dependent timings.

The browser tests use fresh profiles. Set `CHROME_PATH` to use an existing Chromium or Chrome executable instead of downloading one.

## Two Regiments

Run `npm run lan` to host [LAN co-op](COOP.md). The two private links open separate camps and one shared battle. Solo play and browser saves remain independent.

## Local play and previews

On one host with Node.js 22.12+ and npm installed, run `npm ci` and `npm run lan`. Open the Regiment I link yourself and send the Regiment II link privately to the second player on the same trusted network. Only the host needs this repo. Keep the terminal running. The campaign and seat keys stay in `.lan/`.

Run `npm run build:viewer` and open `dist/Battle viewer.html` to compare the art styles and preview effects. The Deep Tech Week site uses `npm run build:solo` and serves `dist/Austerbitz-solo.html` without the LAN menu.
