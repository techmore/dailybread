# Daily Bread

A Saturday market planner for a home bakery. Store records planned and sold quantities. Process works backward from Friday's first bake. Recipe uses equal-parts starter and raw portion weights. Costs includes an oven comparison and estimated active labor. Scale retains the original pilot models, independent of the store.

This is a single-browser sales tally. There is no payment processing, order sync or customer database. Print records before starting another week. Test the formula, oven capacity, energy use, proof times and packaging before selling.

Use Node 22 and run `npm ci`, `node --test src/plan.test.mjs`, then `npm run dev`. For production use `npm run build`. The GitHub Pages workflow publishes dist/ on pushes to main under /dailybread/.

The default and legacy overview links open Store. Use ?view=process for production, ?view=scale for the old project, or ?view=scale&page=model for its calculator.
