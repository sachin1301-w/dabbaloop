# DabbaLoop

[Open the live DabbaLoop demo](https://dabbaloop-pune-1301.sach34861301.chatgpt.site/)

A campus surplus coordinator can estimate what to keep for late diners, plan a two-stop delivery and recover from a cancelled pickup. This is a working local simulation for the Grab the Tech × The Code Vibes hackathon. All organisations, meal counts and delivery windows are fictional.

![Pune rescue desk demo](docs/rescue-desk.png)

## Open the prototype

Open **dist/index.html** in a modern browser. No server, sign-in, API key or install is required. Alternatively, run **node scripts/offline.js** to create one portable file in **offline/DabbaLoop.html**. The app also runs on any static host serving **dist**. It stores this simulation in localStorage when available. The clock stays fixed at 1:30 PM IST for repeatable comparisons.

Try **What if?** on vegetable biryani and uncheck Sahyog House. The estimate drops from 80 to 68 meals, with a new recipient and 12 still open. Follow the [demo script and submission text](docs/unstop.md).

## How the agents work

- **Demand** uses a five-nearest-neighbours regression over 46 synthetic service examples. The distance features are meals served in the past ten minutes and minutes remaining scaled by 0.8. It rounds the mean of the five late-diner counts, reserves zero if service or recent demand is zero, and caps the hold at current stock. A kitchen can override the estimate. A partial dispatch locks the hold to avoid double reservation.
- **Routing** snaps each location to a connected street graph, finds shortest paths with A* and enumerates ordered one- and two-stop plans for the selected batch. Each trip assumes a dedicated available vehicle with enough room for the planned load. It budgets four minutes for loading, 18 km/h travel and three minutes per delivery. Both the partner closing time and batch deadline must hold. It maximizes accepted portions first and then minimizes finish time and distance. Capacity is shared across batches.
- **Contingency** tests removing each planned recipient separately on cloned state, highlights the largest loss under **How it works** and recomputes alternatives under any combination of partner pauses and simulated delay. Changes require approval. No external language model or cloud service is involved.
- **Coordinator** attests kitchen clearance and recipient/driver availability before capacity is deducted. Planned and received counts are separate. Handoffs require sequential confirmation. The log exports CSV. Reset restores the sample state.

## Verification

Node 24+ (tested on Node 24). Run **npm run test:agents** without any dependencies. Run **npm ci** and **npm test** for the DOM tests too. The suite checks 1,280 combinations of batches, availability and delays, plus user workflows. This is a feasibility check on synthetic inputs, not a field accuracy measurement.

## Boundaries and pilot

The demo does not contact anyone, evaluate food safety, assign real drivers or send navigation directions. See [map limitations and attribution](MAP.md). It does not reconcile changes across browsers or users. Use test data only.

A proposed pilot would first run in shadow mode at one canteen and two receiving partners. Compare eligible meals received on time, unserved late diners and minutes spent coordinating against the current manual process. Collect consented service counts for model validation before live decisions. Before rollout, verify donation procedures with responsible staff, add authenticated partner acceptance, use transactional inventory and integrate travel estimates from a routing service.

## Credits

[Lucide](dist/assets/lucide-license.txt) icons, [Manrope](dist/assets/manrope-license.txt) font and OpenStreetMap data via OpenFreeMap. Original illustrated rider and food images generated with OpenAI. Developed with AI assistance.
