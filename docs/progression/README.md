# Austerbitz · How the regiment grows

The important question after a victory is **what can this particular regiment do next?** A victory that costs the company its best sergeant can make the next battle harder. A hard retreat that saves the wounded and the wagons can leave the player with a better army.

## What the player should control

These are design recommendations. The interactive study separates current rules from proposals.

| Layer | Player decision | How long it matters |
| --- | --- | --- |
| Campaign | Read the next orders, choose a route and commit to local support. | This theatre, with casualties and expenditure carried forward. |
| Camp | Buy and repair capacity. Set rations, assign a crew and pack for the march. | Facilities travel. Damage interrupts service. Supplies get spent. |
| Research | Spend research points to make a new order, forecast or service available. | Once learned, the regiment knows how to do it. |
| Regiment | Spend renown on customs earned through deeds. Keep or exchange captured colours. | Traditions survive turnover. Trading trophies sacrifices their training benefit. |
| Company | Spend company points on proficiency and crowns on kit. Choose roles and staff. | The company retains its training through replacements. |
| Soldier | Assign a veteran, protect a mentor or bring along a promising recruit. | Personal experience follows the individual, including through recovery. |
| Battle | Decide where to commit people, when to relieve them and what to recover. | The result changes the next roster, inventory and set of choices. |

Keep temporary decisions visible together before deployment. Show the next orders, fit strength, likely returns, rations and remaining cargo space on one screen. Let each figure open its source and return to the same deployment. Leave permanent choices in Research, Traditions and the company book. A battle report should link straight to the person, unit or facility that needs attention.

## Try field care first

Before the prototype, Hospital beds I, Field nursing and Convalescents I together took a fresh hospital from six to 27 beds while leaving five teams and a 22-second treatment time. The prototype retains the extra beds on older saves. New regiments have 14 beds after the same purchases, a dispatch order and a reward for successful rescues. A player with empty beds and stranded casualties needs transport. A player with full beds and waiting teams needs space or faster treatment. Show those counts alongside the upgrade offer.

The prototype puts new bed purchases in Camp and lets Field nursing unlock the **stretcher post**. A post assigns existing teams to a chosen area. The player can favour a distant company while accepting slower collection elsewhere. Make the consequences visible before committing.

1. In orders, see that the Russian draft is closed. A vacancy may last the rest of the theatre.
2. At camp, compare transport and ward capacity. Pick one crew and see the supplies left after rations.
3. Deploy the post near a company with a veteran mentor. The same teams now have farther to travel to reach the other wing.
4. In the report, separate the men never reached, the patients still waiting and the veterans returning to duty. Name the people whose return restores a role.
5. On the march, choose how much space to give patients. At the next muster show returning veterans separately from vacant and occupied places. A new recruit can fill an empty place where the draft permits. A wounded soldier still has a place.

Measure whether the preferred upgrade changes between a long scattered engagement and a compact defence. If the same purchase wins in both, inspect the rescue queues before changing prices. If players can explain why a veteran missed the next battle and what they could have done, the report is doing its job.

## In the current campaign

* Camp → Research has six branches with six studies each. Finishing the whole tree costs 540 RP in the Grand Campaign. Shorter campaigns use lower prices. The college bonus applies once per theatre in Europe.
* Review Army → Attachés opens two desks. Hire a specialist, then pay for either line of their training. The final qualification needs both lines. A new desk competes with the same supplies used for camp buildings.
* Camp → Crews offers seven choices. Bring one on the next deployment. A victory with that crew earns service marks. Buying an upgrade still costs supplies.
* Camp → Defences adds protection for the rear. The belfry and palisade need a guardhouse. The gabion yard also needs breastworks.
* Keep three veteran flags for reserve drill, or trade a matching set for 24 supplies.

## Proposal for the next campaign pass

The council page explores six stops and eighteen possible keepsakes and pieces of kit. Pick one host service at a halt. Research unlocks travelling buildings that make local choices available on later marches. A winter halt can consume stores accumulated in autumn. This page runs independently of saved games.

An expedition would take one company out of the next battle and out of reserve drill. Warn the player about disrupted duties, block an invalid deployment and allow recall until departure. Resolve the find once against the saved mission and company at the next camp. Prefer unowned items, with one guaranteed after two misses. Record who found each object. Give each company one kit slot and one keepsake slot, with transfers at camp. If a company is lost, return the items to the common collection.

## Rebuild the interactive study

From the repository root after installing dependencies, run

```sh
node docs/progression/build.mjs
node docs/progression/verify.mjs
```

Open `dist/regiment-preview/research.html` offline. The verifier writes the seven PNG diagrams beside it. Set `CHROME_PATH` for a local Chromium executable or use the Playwright browser on Linux. A normal game build can replace the output directory. Regenerate the study after building the game.

The builder reads [research](../../src/regiment/studies.ts), [camp and income](../../src/regiment/baggage.ts), [the march](../../src/regiment/column.ts), [trophies](../../src/regiment/spoils.ts) and the [campaign itinerary](../../src/regiment/itinerary.ts). It calculates examples on fresh expeditions. The switches isolate effects and bypass purchase requirements. The [rewards](pages.js) and design notes are authored examples. No player data is accessed and the game does not load this study.
