# Date Night

A couples date picker for GitHub Pages. No build step, no server.

## Install
1. Unzip and put the **contents** in the repository root (include the hidden `.github` folder and `.nojekyll`).
2. Settings, Pages: deploy from branch `main`, folder `/ (root)`.
3. Actions tab: open **Update local events** and choose **Run workflow** once. It then runs twice a day.
   If the push step is refused: Settings, Actions, General, Workflow permissions, **Read and write**.
4. On each phone, open the site and use **Add to Home Screen**.

## Where the information comes from
| What | Source | Key |
|---|---|---|
| Local events | Batavia MainStreet and Park District calendars, refreshed by GitHub Actions | none |
| Weather | Open-Meteo | none |
| Nearby venues | OpenStreetMap | none |
| Photos | Wikipedia (representative, not the exact venue) | none |
| Concerts, sports, theatre | Ticketmaster | free |
| Ratings, reviews, hours, venue photos | Google Places | billing account |
| Open-ended web search | Claude API with web search | paid per use |
| Curated ideas | `js/data.js`, checked December 2026 | none |

Prices in `js/data.js` change. Entries without a source check are labeled as estimates in the app.

## Keys
Enter them on the Profile page (stored on that device only). To share a Ticketmaster or
referrer-restricted Google key between phones, put it in `js/config.js`.
Never commit an Anthropic key.

## Two phones
Swipe, then **Send a link**. Your partner swipes the same cards and sends the result back.
History and saved ideas move between phones with Export and Import.

## Add calendars
Add any iCal URL to `data/feeds.json`. Sites using The Events Calendar usually offer `/events/?ical=1`.
