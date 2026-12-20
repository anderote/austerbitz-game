# Austerbitz · Two Regiments

The two-player LAN campaign shares the solo game renderer and battle engine. Two commanders lead the 9e and 18e de ligne through the 12 battles of the Russian campaign. Each has six infantry companies, two cavalry companies and a battery. Guard difficulty increases enemy density and damage. Both regiments deploy even on missions that normally restrict the roster.

## Start a game

Use a recent Node.js installation on the host. This checkout was tested with Node 26. On a fresh checkout run `npm ci` once. From the project directory run

```sh
npm run lan
```

Open the first printed link locally and give the second commander the link with the host’s Wi-Fi or Ethernet address. Both players need a WebGL-capable browser. Use a trusted LAN. The HTTP server listens on all interfaces by default and the private links grant control of their regiments. Keep the host awake. Allow incoming connections to Node if macOS prompts. Stop the host with Ctrl-C in its terminal.

## Command

- Spend crowns in your camp. A depot increases income, a school trains each company and an infirmary returns wounded soldiers. Each has three levels. Choose company skills, equipment, training and recruits independently.
- Both press **Ready to deploy** to enter the battlefield. Reposition companies before both press **Start battle**. Blue A flags belong to the 9e, coral B flags to the 18e. Gold identifies your selection and objective markers.
- Number keys recall companies by type. F1–F9 select individual companies. Shift-click cards for a range and Control-click to toggle. Use Pixel art and Team ink to compare rendering. Click ground to move, Shift-click ground to queue and right-drag to form a front. Drag to pan, scroll to zoom, Q/E to rotate. **Map** resets the view and **Focus** centers the selected company.
- Select **Ping** and click the field to mark a position for both players. **Signal** boosts selected companies. **Rally army** uses a shared cooldown. Either player can resolve an envoy decision or claim an available victory. Each player can pause with Space and must release their own pause.
- Winning advances both regiments together. A minimum of 55% starting strength is restored per company. Defeat restores the pre-battle roster for a retry.

## Saves and recovery

The host writes camp changes and battle outcomes to `.lan/campaign.json` along with the seat links. Restarting uses the same file. To start another campaign without overwriting the first, stop the host and run `LAN_SAVE_DIR=.lan/second npm run lan`. Use one host per save. Set `PORT` to change the default 1812.

The Node host simulates battles at 24 steps per second. Browsers replay the same ordered commands locally for the 3D view. Disconnects pause combat. Reopen the same link to replay the current battle up to the host clock. Late rejoins can take time. A server restart during combat returns both players to the saved camp. Browser saves from solo play stay separate.

## Development

- `npm run build` type-checks the host and game and builds the LAN client.
- `npm test` runs the solo suite and co-op tests. `npm run test:lan` isolates co-op.
- `npm run test:lan:browser` builds the client, starts an isolated test campaign on loopback port 1813 and exercises two Chrome sessions. Set `CHROME_PATH` outside macOS.
- `node --import tsx scripts/sim-lan.ts` runs an unattended combat simulation until defeat, campaign completion or the step limit.
- [Solo documentation](README.md) describes the broader single-player game. Co-op shares the solo simulation and renderer and has its own interface for orders.

The host runs the simulation at 24 fixed steps per game second. Comma and period adjust shared speed between ½×, 1× and 2×. Space toggles your independent pause. Tab toggles team ink on your screen. Your partner is outlined in blue. A selected company has a dark inner edge and a white outer stroke.
