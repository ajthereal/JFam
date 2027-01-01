# JFam

Our family app: chores become quests, paid jobs become pocket money, and the family's week, lists and prayer wall live in one place.
Made for iPhone and iPad. Open it in Safari and tap Share, then Add to Home Screen.

Live: https://ajthereal.github.io/JFam/

## How it works
- Two kinds of quests. A Duty is part of being a family: it gives stars, no money. A Job pays real money (shown in Rp) plus 5 stars. Only a job can be "first one to do it".
- A job a child marks waits until a parent taps OK. Until then it holds its place and pays nothing.
- A kid's Today screen shows one thing to do now. Each part of the day has at most three main duties, the rest are "extra". A parent can set a quest to "Always on the main list" or "Extra only".
- School holiday: set the two dates in Family. School quests and repeating school events rest on those days.
- Family time is one flow for everyone: read, talk, pray. Amen marks Bible time for each child. Answers to the family question are kept, and anyone can reply.
- On an iPad that belongs to nobody, JFam shows the family board, with Done! buttons for each child.
- Stars come from duties, jobs, Bible time, streaks and star bonuses. They drive levels and badges and buy treats in the shop.
- Money comes only from jobs and money bonuses. It lands as "not divided yet" and the child divides it into three jars: Give (at least 10%, the Sunday school offering), Save and Spend. Parents record money given out of a jar and can add a saving bonus to Save.
- Quests open by time of day in Jakarta: morning 4 am to 12 pm, day 4 am to midnight, evening from 5 pm.
- Each child can add their own plush "little ones" and take care of them in the "Take care of my little ones" duty.
- Old history still counts. Coins from before the money system (before `econFrom` in the settings) are money to divide, and levels keep everything earned.
- Plain HTML, CSS and JS. No build step. Hosted on GitHub Pages.
- Data lives in the HQ Data Google Sheet, tab `jflog`, through the same Apps Script web app as HQ and Worship.
- A device connected with the HQ code swaps it for JFam's own key, which opens only `jflog`. This needs the new JFam lines in the Apps Script. Until they are pasted, parents see a note and everything keeps working.
- `jflog` is an append-only log (id, ts, by, k, d). Nothing is ever edited or deleted there; the app rebuilds the current state from it.
- Each device keeps its own copy and syncs every minute, when opened and after every change. Rows a device writes stay "to sync" until a read shows them in the Sheet, so two devices saving at the same moment never lose anything.
- The PIN only keeps the kids out of the parent buttons. It is not strong security.
- No names, photos or family data in this repo. It is public.

## Files
- `js/core.js` pure logic (levels, streaks, coins, quests for a day, agenda). Tested by `node tests/core.test.js`.
- `js/seed.js` starter quests and rewards, and the sample family for "Look around".
- `js/store.js` device storage, connection and sync.
- `js/ui.js` sheets, toasts, sound, confetti.
- `js/app.js` screens and actions.

- `js/plan-bible2027.js` Bible in 2027, the parents' own yearly plan: each day an Old Testament, a New Testament and a Psalms or Proverbs reading, the whole Bible in 365 days. Progress is `year` events, one set per parent. Missed days wait; Skip to today starts fresh. Open in Bible app links to YouVersion (MSG, ESV or NIV, picked per parent on each device).
- `data/bible/*.json` the World English Bible (public domain), one file per book, fetched when a reading needs it and kept offline by the service worker.
- `js/plan-dec2026.js`, `js/plan-jan2027.js` the Bible plans (public domain WEB text, both reading versions). The `-deep.js` files are the parents' study notes. Loaded as scripts.
