# Austerbitz campaign atlas

The game and the atlas use the same 24 campaigns in four chapters. Each new Grand Campaign visits 180 fields. A win at Waterloo takes the army to Paris. A withdrawal leads to the Loire. Use `#war/hundred`, `#belgium/6`, `#belgium/paris/plan` or `#belgium/7/plan` to inspect the final chapter and its two endings. Play through them in order from the game’s Grand Campaign. The atlas includes terrain plans, headquarters orders, local rules, weather and outpost rewards from the game. Expand an order to see its instructions. The atlas never writes to a campaign save.

Run `npm run build:regiment:atlas` and open `dist/regiment-preview/atlas.html` offline. **Full march** shows the itinerary from any selected field and keeps that point in the URL. **All fields** searches orders, outposts, weather and local rules, with an optional terrain filter. Use the left and right arrow keys to turn pages across chapter boundaries.

**Inspect field plan** opens the same paper survey used in the game, with the default posting and planned approaches. The game adds your deployed companies and the opposition numbers for your army. Zoom with **+ / −**, cycle through **Posts** or point to the ground for the height, base movement speed and deployment limit. Click or tap to pin it. The disk button saves the illustration. To link directly to a field, use the open plan’s URL, such as `atlas.html#russia/12/plan` for the Berezina. The atlas bundles [the same chart renderer](../../src/regiment/field-plate.ts) in the offline file.

In **The Russian March** or **Field guide** open **Strength map** for a complete example from a simulated game. Select any halt in the engraving to see that day's orders. The game draws its own live map from your campaign. The atlas uses [muster.json](muster.json) only. Each of its twelve records gives the fit and living counts before and after battle, wounded and discharges, and the losses, illnesses, recoveries and arrival roll on the next journey. The final record ends at the crossing. **Watch march** (`atlas.html#russia/12/trace`) plays back the same returns with the game's timeline controls. The records contain no personal data.

Edit [dispatches.json](../../src/regiment/dispatches.json) and [countries.json](../../src/regiment/countries.json) for terrain. Map IDs are stable. [Itinerary](../../src/regiment/itinerary.ts) defines the order of battle, [career](../../src/regiment/career.ts) the Paris alternate and [chapters](../../src/regiment/war-eras.ts) the four periods. The atlas imports [orders](../../src/regiment/orders-book.ts), [instructions](../../src/regiment/field-orders.ts), [optional assignments](../../src/regiment/objectives.ts), [weather](../../src/regiment/road.ts) and [chapter rules](../../src/regiment/column.ts) when it builds. The original mission and reward sketches in the JSON are omitted.

| Column | Contents |
| --- | --- |
| Date and title | Time of the mission and a short name |
| Anchor | Approximate longitude and latitude in degrees |
| Terrain | Principal feature, used by the index |
| Extent | Playable width and depth in game metres |
| Plan | Five rows of seven cells from the far line to the French approach |
| Orders | Stages, timing and instructions for the selected battle |
| Outpost | Optional dispatch and Grand Campaign reward |

The key for the sketches is `.` open ground, `^` slope, `X` crags, `T` forest, `g` orchard, `c` crop, `s` sand, `m` marsh, `~` water, `+` bridge, `i` ice, `=` road, `-` wall, `A` fort, `H` farm or hamlet, `#` dense streets, `u` ruins and `p` pyramid. Each diagram shows the shape of the playable area. The game uses these sketches to generate the terrain. They are intentionally coarse.

The **Field guide** explains the campaign and links to the historical references, including [Minard’s 1869 chart](https://commons.wikimedia.org/wiki/File:Minard.png). Natural Earth [public-domain physical geography](https://www.naturalearthdata.com/about/terms-of-use/) supplies waterways and land. The bundled data is clipped by `shore.py` from the [1:50m GeoJSON](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson). The script is optional. The atlas builds from the checked-in geometry without network access. Political boundaries are omitted.

For verification use `npm run test:atlas`. Set `CHROME_PATH` when using an existing Chromium executable. The checks cover all 180 battles, both final plans and their orders, regional rules, the Russia example, pin collisions at six viewport sizes, touch-width navigation, deep links and search.
