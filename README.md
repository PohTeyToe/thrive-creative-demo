# Timecard

[Open the demo](https://thrive-creative-demo.vercel.app)

Timecard starts from the staff-time example in Thrive Creative's guide for Canadian nonprofits ([the guide](https://www.thrivecreative.ltd/articles/canadian-nonprofits-cut-software-costs/#:~:text=For%20a%20Canadian%20nonprofit%20with)): fifteen staff, each losing one hour a week to bad tooling. It turns that example into a first discovery step for a nonprofit team.

1. **Guide.** A receipt printer prints the example. A Weekly/Daily switch shows it both ways: one hour a week each is 15 hours a week, about 0.4 of a full-time role; one hour a day each is 75 hours a week, about 2 roles. "See math" shows the assumption behind both: 37.5 hours a week over five days.
2. **Compare tasks** opens the sample nonprofit. Choose **Your team** for your own numbers. Enter staff and minutes per person for each task, per week or per day, and tick the tasks that have approved test records. Timecard picks the task with the most weekly time among those, and asks you to break a tie.
3. **Pilot brief.** A time target for that one task (25% to start, adjustable), the rule for going on (time both methods on the same five approved records, including review), a one-page client PDF and an engineering ticket that state the same target.
4. **Sample referral pilot.** From the sample brief, "Try 5 sample referrals" fills draft intake forms from five fictional referrals. Rows with a missing client code or a duplicate referral ID are held for review. Only drafts a reviewer confirms go into the exported CSV.

5. **Inspect duplicate** jumps straight to the repeated ID. Both occurrences stay on hold even if their other fields agree. Try a file with the same ID and different service codes.
6. **Test the goal** opens an independent timing exercise for five paired records. It does not time the uploaded file. Edit the seconds or add a second review to every case. In the example, 600 seconds manually becomes 200 seconds drafting and 150 reviewing. With a 25% target that leaves 100 seconds for extra review across five cases. Try 20 and then 21 extra seconds each. Both quality checks must also be marked passed. Save result downloads the inputs, checks and decision as text.

## What is sample data

The guide quote and its link are Thrive's. Everything else on the page is a sample: the three task names, the 8/4/3 split of the fifteen staff, the referral rows and service codes, and every pilot. The 25% is a target to test, not a result, and no payroll savings are assumed. Both receipts, the PDF and the ticket say when they show the sample.

Nothing leaves the browser. Inputs live in page state and a reload clears them. No server, keys or outside services.

## Run it

Node 24 and npm:

```sh
npm ci
npm run dev
```

`npm test` covers weekly time, the pilot pick, referral imports, confirmation, exports and the client PDF. `npm run build` runs the tests, then builds a static site into `dist`; `npm run preview` serves it.

With Playwright available, run `node tests/pilots.cjs` against the local preview on port 4173. Set `TEST_URL` for another origin and optionally `SCREENSHOTS` to an existing folder outside the repo. The test uses both desktop and mobile dimensions.

## The calculation

The guide's example is 15 staff × 1 hour a week. The same article puts 1,300 hours at about two-thirds of a full-time year, which implies 1,950 hours a year, or 37.5 hours a week over 52 weeks and five equal days (7.5 hours a day). On that basis:

- 15 people × 1 hour a week = 15 hours a week, about 0.4 of a full-time role.
- 15 people × 1 hour a day × 5 days = 75 hours a week, about 2 full-time roles.

These are capacity equivalents only. Timecard says nothing about real client results or payroll.

## Trying your own referral file

Download **Sample CSV** from the referral pilot and replace the rows with fictional codes. Keep the header `referral_id,client_code,service_code`, one to five unquoted rows, and the file at or under 4 KB. Referral IDs are R plus three digits, client codes C plus three digits, and service codes MEAL, HOME or RIDE. Anything else is rejected or held for review. Loading another file replaces the uploaded batch. Switching between the example and an uploaded file keeps their confirmations separate. The sample nonprofit and your team have separate workspaces. Internal notes belong to the selected task, and reloading clears the session.

Built by Abdallah Safi.
