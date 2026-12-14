# Daily Bread

A Saturday market planner for a home bakery. Store records planned and sold quantities. Process works backward from Friday's first bake. Recipe uses equal-parts starter and raw portion weights. Costs includes an oven comparison and estimated active labor. Scale retains the original pilot models, independent of the store.

This is a single-browser sales tally. There is no payment processing, order sync or customer database. Print records before starting another week. Test the formula, oven capacity, energy use, proof times and packaging before selling.

Use Node 22 and run `npm ci`, `node --test src/plan.test.mjs`, then `npm run dev`. For production use `npm run build`. The GitHub Pages workflow publishes dist/ on pushes to main under /dailybread/.

The default and legacy overview links open Store. Use ?view=process for production, ?view=scale for the old project, or ?view=scale&page=model for its calculator.

## Week and Trials

Use ?view=week to model Monday and Wednesday pickups and a combined Friday/Saturday bake. Monday, Wednesday and Friday input fields represent additional orders. Saturday comes from Store. Week uses a refrigerated proof, while Process is a separate same-day example. Validate dough timing, equipment and capacity in your own kitchen. Weekly gross sales are projected from prices, sell-through and selling weeks. No labor or expenses are deducted.

Use ?view=trials to record a single home oven test manually or select an unzipped Emporia 1MIN CSV with timestamps in the first column and an oven-only kW channel. Select the first preheat minute, first baking minute and final included minute. The browser sums minute averages divided by 60. Files never leave the browser. Applied trial rates are snapshots. Solar estimates are separate from gross sales.

Use ?view=batch to try quantities without editing orders or step through the actual weekly bake days. Trial starter builds assume a repeating batch. The calculator shows active bake minutes, preheat, gaps, overlapping cooling, and conservative full-session equipment counts. Peak rack use assumes cooled loaves can move off the racks as soon as their estimated cooling time has elapsed.

## Phase 2

Open ?view=batch&phase=2 for the separate home-oven and VEVOR rack scenario. It starts with two loads of six large loaves, one trial load of eight small loaves and one load of 32 rolls (four eight-packs). Copy weekend or trial quantities explicitly. This view keeps its own per-shelf capacities and inventory, leaving Store and Week unchanged. It assumes shaped, oven-ready dough, a movable division between proofing and cooling, and prompt removal of cool bread. It does not replace cold storage. Verify pan fit and cooling times before purchasing.

Choose Full loads to size the menu from shelf capacity or Exact quantities to preserve order counts. Existing four-pack sales stay intact. Store offers a separate eight-pack conversion before sales. Raw materials shows recipe-equivalent starter inputs, butter for finishing and service, fractional Costco package use, and rounded purchases after on-hand stock. Trial prices leave sales and portions unchanged.

Use ?view=trials for the Dec 16 metal tray test. Tuesday prep reserves seed for the next market build. Applying the tested layout changes home capacity and switches Phase 2 to fixed quantities with half sheets for large loaves. Test dough does not enter sales. Unsold four-pack plans convert to eight-packs when piece counts divide evenly. Partial packs require confirmation and recorded bun sales stay locked.

Open ?view=scale for oven payback, solar overlap, starter capacity and the equipment reserve. Legacy projections remain at ?view=scale&page=overview. Compare large loaves in the same time window. Extra sales only earn credit above existing capacity. The 1,200 g trial leaves the recipe unchanged. The shared energy rate defaults to $0.225/kWh. Earlier $0.17 defaults migrate on first load. Edit actual rates in Costs.

Only recorded Store large-loaf sales accrue the reserve. Starting the next Saturday carries forward the open market amount at its closing rate. Withdrawals are cumulative. Records live in browser storage and no money is transferred. Fund balances never reduce the installed cost used in payback.

The Store and Costs views price Friday loaves and Saturday morning dinner rolls with a separate preheat on each active day. Defaults are two loads of six 1,200 g family loaves, eight small loaves and four eight-packs of rolls. These capacities are assumptions. An unsold legacy 1,048 g default recipe migrates to the larger formula. The former 12/8/8 plan at standard capacity becomes 12/8/4. Recorded sales remain unchanged. Week and Process retain their alternative combined-bake schedules. Store tracks bread only. Breakfast stays in recipe testing until actual monthly bread sales reach $2,000 and the business has the required approvals.
