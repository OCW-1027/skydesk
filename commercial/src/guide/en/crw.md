# Crew Schedule
page: crw
lead: Assign crew to the flights on the bar chart and send them their published roster. Flight time and rest rules are checked automatically with every assignment.
who: Crew members check their own schedule and request swaps. Schedulers build and publish the monthly roster. Department heads see their team's published schedule.
before: The month's flights on the bar chart | Crew ranks and aircraft qualifications | Your company's scheduling rule values
goal: Check your schedule and swap a duty. | Build a month automatically and publish it. | Update the roster when flights or leave change after publishing. | Find and fix assignments that break a rule.

## home | The screen and its terms | 2
@fig home
1) **New pairing**. Create a single flight duty by hand.
2) **Monthly roster**. Use it to run auto-roster one step at a time.
3) **Roster actions**. Changes since publishing. The number shows how many need attention.
4) **Roster planning**. Edit directly on a table of people and dates.
5) **Duty swaps**. Approve swaps that crew members have agreed.
The menu depends on your permission. Crew members see 「My schedule」, 「Day-off requests」 and 「Duty swaps」.
The menu is grouped in working order: 「Plan」, 「Publish · changes」, 「Day of operation」, 「Master Data」 and 「Records · checks」. On a phone, tap 「Menu」 to expand it.
@tbl
Term|Meaning
Pairing|A set of flights from reporting for duty until release
Rotation|From leaving base until returning to it. With a night away, it covers several days
Report time|When you must report. It is set as a fixed time before the first departure
Deadhead|Traveling as a passenger without working
Base|The airport where crew members start and finish duty
### Monthly work status
Schedulers see this screen first. It shows which stage the month is at and what to do next.
@fig hm
1) **Stages**. Auto-roster → resolve open items → publish → changes and day of operation.
2) **Next step**. One button opens what needs to be done now.
3) **Open items**. Counts of flights without pairings, unassigned crew, qualifications not met, HR and leave changes, compliance check and flight schedule changes. Use the button on a line to deal with it.
4) **Assignment balance**. Compares the minimum and maximum block hours, duty days and weekend duty by base and position. Large spreads are highlighted.
5) **Today**. Delayed flights and affected crew. Use 「Open day-of control」 to respond.

## my | Checking your schedule | 2
This is the first screen crew members see after signing in. It covers the past week and the next five.
@fig my
1) **Acknowledge schedule**. Confirm all new or changed duties at once.
2) Your next duty and report time.
3) Hours flown in the last 28 days.
4) One duty, with flight numbers, sectors, times and the crew flying with you.
5) Use this to confirm just one duty.
6) Request a swap with **Duty swaps**.
1. You get an alert when a new schedule is published. Select it to open this screen.
2. Check the report times and sectors, then select 「Acknowledge schedule」.
@ok The yellow 「Unconfirmed」 label disappears, and the scheduler sees that you have confirmed.
@tip If a report time changes after publishing, the old time is shown as well and the duty becomes 「Unconfirmed」 again. Check the new time and confirm once more.
**My last 3 months** at the bottom compares your block hours, weekend and holiday duty, night and early duty, and overseas layovers with the average of your group. The average is hidden when the group has fewer than 5 crew.

## wish | Requesting days off | 2
Request the days you want off before the next month is rostered. Auto-roster gives them priority but does not guarantee them. Apply for leave if you must have the day off.
@fig ws
1) The closing date.
2) Days selected and the monthly limit.
3) Select a day you want off. Select it again to clear it.
4) Your request is sent only after you select **Save**.
1. In Crew schedule, select Day-off requests.
2. Use the arrows to choose the month. The closing date is shown at the top.
3. Select the days you want off. There is a limit for each month.
4. Select Save.
@ok "Day-off requests saved." appears.
After the schedule is published, the same calendar shows Granted or Not granted for each day. Days with duty, standby or an overseas layover are not granted.
@tip Days that were not granted count toward your balance index and get priority in later rosters.
@warn You cannot change your requests after the closing date. Ask the crew scheduler.
### Managing requests
@fig wm
1) Crew and days requested, the busiest day, and the closing date.
2) Requests per day. Darker means more.
Crew schedulers see the number of requests per day and the requests of each crew member in Plan → Day-off requests. Select a day to list only the crew who asked for it.
Select Edit to enter requests for someone. This works after the closing date too, until the schedule is published.
**Request rules** sets the number of days per crew member a month and the closing date. It needs crew schedule admin access (level 4).
Requested days are marked in Roster planning and in the list of candidates.

## swap | Swapping a duty | 3
You can exchange a duty with another crew member, or hand yours over. It changes only after they accept and a scheduler approves.
### Making a request
1. Select 「Duty swaps」 on the duty you want to change.
@fig give
1) The duty you are giving up.
2) Search for a colleague by name. Only crew in the same division and job group are listed.
3) Choose who will take it.
4) **Their duty to exchange**. Choose one to swap, or none to hand yours over.
5) Enter the **reason**.
6) Select **Request** to notify them.
### Receiving a request
@fig recv
1) The details. The person who asked is on the left.
2) **Accept** sends it to the scheduler.
3) **Decline** if you cannot do it.
### Approving (schedulers)
@fig swok
1) Swaps waiting for approval.
2) **Approve**. The rules are checked again for both people, then the duties change.
3) **Reject**. Nothing changes, and both people are notified.
@warn Your original duty stands until the swap is approved. Report for it unless you see that the swap is approved.

## month | Building a month | 6
Three actions in 「Monthly work status」 build the month.
1. Use the arrows to choose the month.
2. Select 「Auto-roster」. Check the number of flights and positions, then confirm. It creates the pairings, assigns crew and saves, one after another.
3. Resolve any open items, then select 「Publish schedule」. Crew members are notified.
@ok The status at the top changes to published. Crew cannot see anything before you publish.
### Reading the auto-roster result
If positions stay open, the result shows the reason and what to do.
@tbl
Reason|What to do
Not enough crew|See which base, aircraft type and rank is short in 「View crew needed」. Add crew in HR, then run auto-roster again
Overlaps duty or leave|Check candidates in 「View pairings」, or add crew
Not enough rest|Adjust the duty before or after, or assign someone else
Over company limits|Check the monthly block-hour and days-off limits in the rule values
Over flight and rest limits|These are legal limits. Add crew or split the pairing
Positioning needed|Add deadhead or ground transport to the pairing, then assign
Pairing not possible|Enter it in New pairing
@tip Running auto-roster again never changes crew who are already assigned. It only fills what is left.
@warn A full month saves a lot of data and can pass the daily save limit. A message appears if it does. Raise the limit, or select 「Auto-roster」 again the next day to continue.
### Working step by step
Use 「Monthly roster」 to plan one base at a time or to check each result. Work through the four steps from top to bottom.
@fig head
1) The month to build.
2) Current status and the publishing deadline. By default it is the 20th of the month before.
3) **Scope**. You can work base by base.
4) How much can still be saved today.
**① Create pairings**
@fig s1
1) Flights in the month, and the rotations created.
2) Same-day trips, trips with a night away, and home standby duties.
3) Select **Save pairings** to save.
**② Crew**
@fig s2
1) Crew needed and crew on the list by base, aircraft type and rank. A minus in **Difference** means a shortage.
2) Total shortage and surplus.
3) **Adjust crew list**. Fills gaps with virtual crew who cannot sign in. Use it only for a trial. For a real roster, register crew in HR.
**③ Auto-assign**
@fig s3
1) **Positions still open**. Fill them with company-limit exceptions, or leave them open. Legal limits and leave are respected either way.
2) How much has been filled.
3) How block hours are spread. The smaller the **spread**, the more even the split.
4) **Save as draft**. Crew members cannot see it yet.
**④ Publish**
@fig s4
1) **Publish schedule**. Crew members are notified and asked to acknowledge.
2) **Open schedule planning**. Check the table before you publish.
3) You can change the deadline.
@tip Open 「Simulation」 with the button at the top of the Monthly roster screen. It runs the same calculation without saving. Use it to see whether you have enough crew for next month.
### Compare assignment balance
@fig eq
1) Crew compared, and how many are away from the average.
2) The lowest and highest index in the group.
3) Opens the values for each crew member.
Plan → Assignment balance compares the last 3 months combined. Auto-roster uses the same measure, then applies swaps that reduce the spread between crew.
@tbl
Item|How it is counted
Block hours|Block hours of operated flights. Deadhead is excluded
Weekend and holiday duty|Days on duty on Saturdays, Sundays and public holidays, standby included
Night and early duty|Duties that touch 00:00 to 06:00. Home standby is excluded
Overseas layover|Nights spent at an overseas airport
Days off granted|The share of requested days that were free of duty. Counted only for crew who made requests
The **balance index** combines the five items with equal weight. 100 is the average of the same group, and a value above 100 means more work than average. Groups are set by base and position, and by aircraft type for pilots.
Select View crew to see the index and the values for each person. An index of 115 or more, or 85 or less, is highlighted.
@tip Leave and time before joining are adjusted for. Crew available for less than 1 of the 3 months are left out of the comparison.

## plan | Editing on the table | 4
### Reading the table
@fig bd
1) The period shown. You can also jump to a date.
2) View flight crew and cabin crew separately.
3) Solid color is published, a dotted outline is a draft, and an orange dot means the crew member has not confirmed yet.
4) Open positions for each date. Select a number to see only that day's open pairings.
5) **Fill vacancies**. Fills only the period shown.
6) **Publish**. Publishes the drafts in the period shown.
### Putting someone into an open position
1. Select a duty or an open number to open the pairing.
2. Select 「View candidates」 on the open position.
@fig cand
1) Who is assigned to each position, and which ones are open.
2) **Candidates**. People who meet the rules come first, then those at the same base, then those with fewer recent flight hours.
3) **Result**. If it says 「Rule violation」, the rule is shown below.
4) Select **Assign** to put them in.
5) Use **Unassign** to remove someone.
@warn Only people with manage permission can assign someone who breaks a rule, and they must enter a reason. The reason is kept on record.
### Creating a flight or training by hand
Use 「New pairing」 for training, ground duty or standby that is not on the bar chart.
@fig new
1) **Pairing number**.
2) Type of duty. Sectors are not needed unless it is a flight.
3) Report and end times. An earlier end time means the next day.
4) Enter the sectors in order.
5) Crew needed for each position.

## change | Handling changes after publishing | 4
### Roster actions
Flight changes on the bar chart, and crew going on leave, are collected here. Open it at least once a day.
@fig al
1) Switch between open and finished items.
2) A crew member who can no longer work.
3) **Auto-replace**. Finds someone else who meets the rules.
4) **Open pairing**. Choose someone yourself.
@tbl
Change|Button|What happens
Flight added|Create pairing, auto-assign|Creates a new pairing and assigns crew
Time changed|Apply time|Checks the rules again for each person and updates the times
Aircraft changed|Apply aircraft|Checks aircraft qualifications again and recalculates the cabin crew need from the new seat count
Destination changed|Apply destination|Updates the return flight as well, and checks block time and qualifications again
Seats changed|Apply crew need|Adjusts the cabin crew need to the seat count (shown only when the minimum changes)
Cancelled|Cancel pairing|Cancels the duty and notifies the crew
Leave|Auto-replace|Replaces the crew member
Qualification not met|Auto-replace|Replaces crew whose qualification was suspended or expired after publishing
Items with less than 48 hours to departure have a different color. Deal with those first.
### Handle everything at once with Partial re-roster
Partial re-roster works out all listed changes in one go and shows a proposal. Only the duties affected by the changes are rostered again, and other crew schedules stay as they are.
@fig pr
1) The number of changes to apply, crew released, new assignments and positions still open.
2) What happens for each change. Crew who cannot work the changed times are released and replaced.
3) **Apply proposal**. Nothing is saved before you select it.
1. In Roster actions, select Partial re-roster.
2. Check the proposal.
3. Select Apply proposal.
@ok "Partial re-roster result" appears.
@tip New assignments are saved as drafts. Check them in Roster planning, then publish to notify the crew.
@warn Crew released from a published duty, or whose published duty changes, are notified as soon as you apply.
For rotations with an overseas layover, the remaining duties of the same rotation are replaced together. Crew freed by a cancellation can be assigned to added flights or to duties that need a replacement. Changes that cannot be applied automatically are listed under Left out with the reason, and you handle them one by one with the buttons below.
### Seeing what changed
「Roster changes」 compares the current roster with the one first published and lists additions, cancellations, time changes and replacements. You can send another reminder to crew who have not confirmed.
### Entering actual flight times
After the flight, open the pairing and enter the actual times. Accumulated flight hours and overseas allowances are calculated from them.
@fig act
1) When the crew reported.
2) **Block out**. When the aircraft left the stand.
3) **Block in**. When it arrived on stand.
4) **Save results**. Everyone assigned changes to 「Flown」.
5) **Fill with planned times** puts the original plan back.
If the bar chart already has the actual departure and arrival times, select **Fill from bar chart actuals** to enter them all at once. Check them before you save.
### Seeing where crew are
「Crew by airport」 shows the crew at each airport now and the crew on every flight in the air. Crew on layover also show their next flight and its departure time.
1) **3 h earlier, 3 h later**. Move the clock to see where crew are at that time. You can also choose another date.
2) **Airport**. Select it to list the names and positions of the crew there.
3) **In flight**. Each flight shows its actual departure, estimated arrival and any delay.
4) **Name**. Select it to open that person's duty.
@tip When a flight is late or cancelled, this is a quick way to find crew who are already at the airport.
### Seeing how delays and cancellations affect crew
「Day-of control」 shows flights that are running late and the duties of the crew on them. Duties that will exceed the flight duty period or rest limits because of the delay appear at the top as 「Limit exceeded」.
1) **Flight · Delay (min)**. Try a what-if delay or cancellation on a flight that has not departed. What-ifs are calculated on this screen only and are not saved.
2) **Duties affected**. The delay carries over to the next flight of the same aircraft and to the next flight of the same crew. 「Low margin」 marks duties that reach the limit within 30 minutes.
3) **Show alternatives**. Lists the options available for that duty.
@tbl
Alternative|When it appears|What it does
Later report time|The crew have not reported yet|Tells you whether a later report keeps the duty within limits. Save the change in the pairing.
Call standby crew|The first flight has not departed|Lists standby crew who meet the rules. **Call** changes the assignment and notifies both people.
Later report for the next duty|Rest before the next duty is too short|Tells you the report time that meets the minimum rest.
Duty swap candidate|Another duty departs from the same airport|Shows a duty where both crews stay within limits if they swap.
Operate after rest|The crew have already flown a sector|The earliest time the crew can report again after minimum rest.
Aircraft options|The flight is late because of the aircraft|Opens the bar chart window that compares another aircraft, delayed operation and cancellation.
@tip If you call someone whose airport standby has already started, the flight duty period counts from the start of the standby. Home standby is not counted.
@tip When you call standby crew, their report time follows the delayed departure. The called crew member sees that report time in 「My schedule」.
@warn 28-day and annual totals are not calculated here. Check them in 「Compliance」.
### Registering the qualifications a flight needs
In 「Flight requirements」, register once the crew qualifications a route, airport or aircraft type needs. For example, “captains and first officers on Incheon – Los Angeles all hold ETOPS”, or “flights to this airport need at least one person qualified for low-visibility operations”.
1) **Add requirement**. Enter a name and select a qualification. The list comes from the qualification types registered in 「Training → Qualifications」.
2) **Positions · Who needs it**. Choose the positions, and whether everyone in them needs it or one person is enough.
3) **Routes · Airports · Aircraft types**. Separate with commas. Leave routes and airports empty to apply to all flights.
4) **Save**. From then on, matching flights are checked against the same requirement.
@tbl
Where it is checked|What happens
Assignment · candidate list|People without the qualification, or whose qualification expires before the duty ends, do not appear as candidates and cannot be assigned.
Auto-assignment|Only people holding the required qualification are placed. If there are not enough, the seat stays open.
Duty swap|A duty cannot be handed to someone without the qualification.
Publishing|If a qualification is suspended or expires after assignment, nothing is published and the duties are listed. “At least one” requirements are also checked at publishing.
Day-of control|Only qualified standby crew are offered for a call.
@tip Who holds which qualification and until when is managed in 「Training → Qualifications」. After the expiry date, the person drops out of assignment from the next day.
@warn Registering a new requirement does not change existing assignments right away. Crew without the qualification on duties already published (next 31 days) appear in 「Roster actions」. They are checked again at publishing, so replace the affected duties then.

## rule | Rules and qualifications | 3
### Rule check
@fig ck
1) Violations, items to check, leave conflicts and unconfirmed duties in the period.
2) People with a problem are listed first. Select a name for details.
@tbl
Label|Meaning|What to do
Violation|Breaks a legal limit on flight time or rest|Replace the person
Check|Not enough data to decide, or close to a limit|Read the details and decide
Leave conflict|A duty falls on a day of leave|Replace under 「Roster actions」
Unconfirmed|The crew member has not acknowledged|Send a reminder
### Crew list
@fig rs
1) Filter by flight crew, cabin crew and base.
2) **Type qualification not set**. Find new crew here and add their rank and type. Without them, they are left out of auto-assignment.
3) **Monthly cap**. Flight hours for people who fly less, such as team leaders.
4) **Unavailable periods**. Leave, joining and leaving dates come from HR automatically.
5) Use **Edit** to change rank, type and monthly limit.
### Company rule values
Under 「Rule settings」, set report time, minimum days off per month, flight hour limits, the standby ratio and more. Leave a value empty to use the default. Changes apply from the next calculation.
### Operations manual limits
Enter the limits from your operations manual at the bottom of 「Rule settings」. They apply when assignments, swaps and schedule publication are checked. Only values equal to or stricter than the legal limit can be saved.
@tip The law gives no figure for cabin crew flight time per month or per 3 months. The company sets both in its operations manual, and they are checked once you enter them.

## team | Team schedule and past months | 2
### Team schedule
Department heads see the published schedule of their own team. Drafts and other teams are not shown.
@fig tm
1) Choose a department.
2) The number of flights, standbys, training days and leave.
3) Select a name to see only that person's schedule.
### Last month
@fig lm
1) Average, highest and lowest flight hours.
2) Sort from high to low, or low to high.
3) Flight hours and routes for each person. Anyone more than 20% away from the average is marked, so you can even things out next month.
「Edit history」 shows who changed what, and when.

## qa | Questions
?? I cannot see my schedule.
That month has not been published yet. You will get an alert when it is.
?? Auto-roster keeps leaving someone out.
Check their rank and aircraft qualification in the 「Crew list」, and whether they have unavailable dates or a monthly limit.
?? Positions are still open after auto-roster.
Check the reason in 「Auto-roster result」. Most often there are too few crew for that base, aircraft type and rank. Add crew and run auto-roster again. It fills only what is left.
?? Some flights show no pairing on the bar chart.
See them under 「Flights without pairings」 in 「Monthly work status」. Run 「Auto-roster」 again to create the missing pairings.
?? I want to start auto-roster over.
Select 「Delete draft assignments」 in 「Monthly roster」, then run 「Auto-roster」 again. Published duties are kept.
?? On my phone I see only three days.
The screen is narrow, so it shows three days at a time. Choose a date to jump straight to it.
?? Can I download it to Excel?
The roster table cannot be downloaded yet. Flight hours and allowances are available under overseas stay allowance in Payroll.
