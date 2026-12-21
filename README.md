# HENKKA INVESTS

A one-page portfolio dashboard in Finnish. The sample contains 156 fictional observations. All charts, fonts, and calculations work inside the single index.html file. Open it in your browser or serve it over HTTPS.

## Use your own data

Select the refresh icon and choose a Salkku v2 JSON file. The dashboard reads its full history and verifies the totals. In compatible desktop browsers you can instead select a locally synced report folder. While the tab is visible, the dashboard checks once per minute for the newest dated report. Reloading the page clears the imported data and the directory selection. No browser storage, third-party scripts or analytics are used.

Only the dated investment history, holdings, currency conversions and investment account breakdown feed the charts. The first point can be a reconstructed baseline. The euro change subtracts external cash flows, and period returns compound the daily flow-adjusted rates. A change in share count suppresses that holding's daily comparison. The map shows securities only. Prices in the list are in the quoted currencies, and values are in euros.

## GitHub Pages

Keep personal reports outside the repository. Publish the provided sample index.html and .nojekyll at the root of the main branch. Select **Settings → Pages → Deploy from a branch → main → / (root)** and save. Treat all published files as public.

The source files are included for editing. Run `node build.cjs` to rebuild index.html using the fictional values in demo.js. No package installation is required. The Inter font subsets are distributed under the license in fonts/OFL.txt.

[GitHub Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
