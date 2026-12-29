# Bar Chart
page: chart
lead: Bars show which aircraft goes where, and when. Move a bar to see in advance how a delay or aircraft change affects other flights.
who: Operations control, fleet planning, sales, stations
before: The date you want to see | A base station, for local times
goal: Read each aircraft's day at a glance. | Open a flight to see its times, bookings and live status. | Try changing times and aircraft, and check for problems. | Compare options when an aircraft is grounded. | Show and print only your own routes.

## home | Reading the screen | 3
Each row on the left is one aircraft, and time runs to the right. One bar is one flight.
@fig home
1) **Summary**. Flights, seats, bookings and items to check for the period shown.
2) **Period**. Choose the start date and number of days. 「Today」 brings you back.
3) **Zoom in**. Make bars wider if you cannot read the flight numbers. 「Fit」 matches the screen width.
4) **Time scale**. The top line is UTC, and the lower line is local time at the chosen station.
5) Registration, type, seats and base of the aircraft.
6) The pink line is the current time.
@tip To zoom with a mouse, hold Ctrl and turn the wheel. On a phone, use two fingers.
### Changing the view
@fig tool
1) **View**. 「Schedule」 colors bars by route length. 「Sales」 colors them by sales figures such as booking rate.
2) **Live**. Shows the actual flight status too.
3) The station whose **local time** is shown.
4) In the view settings, switch the times inside the bars between UTC and local, or choose which aircraft types to show.

## bar | Reading a bar | 3
@fig bar
1) Flight number and sector. The length of the bar is the block time.
2) The number between bars is the time on the ground. Red means there is not enough time to turn around.
3) The tag at the upper right of a bar shows the live status.
@tbl
Look|Meaning
Blue, green, yellow or purple bar|Domestic, short haul, medium haul, long haul
Red outline|A problem to fix
Orange outline|Something to check
Thick band on the left|Moved to a different aircraft from the plan
Dotted empty box|Where it was before you moved it
Black corner|Has a note
Hatched block|Gray is maintenance, red is AOG, dotted green is standby
Red N, green G|Waiting for a group's name list, or all names received
### Live tags
@tbl
Tag|Meaning
✓|Departed or arrived
+number|Minutes late
Cancelled, diverted|Did not fly, or landed somewhere else
Aircraft|The actual aircraft is not the one on the chart
The thin line under a bar is green when on time, orange when more than 15 minutes late, and red when more than 60 minutes late. If you are not sure, open the legend below the chart.

## detail | Opening a flight | 3
1. Select a bar to see its **Selection details** on the right.
@fig detail
1) Flight number, sector and date.
2) Departure and arrival times, in UTC and in local time at both ends.
3) Aircraft and seats.
4) Bookings, seats left, and bookings by class.
Scroll down for the live status, crew and notes. If the right-hand side is hidden, select 「Panel」 at the top.
### Finding flights with problems
2. Select **Check results**.
@fig issue
1) The number shows how many there are.
2) Select a row to go to that flight. Red is an error, orange is a caution.
@tbl
Common result|What to do
Not enough ground time|Delay the next flight or change the aircraft
Location gap|The aircraft is at a different airport from its next departure. Check the assignment
Curfew|The flight falls when the airport is closed. Move the time
Overbooked|More bookings than seats. Look at the no-show rate or find a larger aircraft
Type change|Not the planned type. Check that there are enough seats

## move | Trying a change | 4
The master schedule does not change. You move bars on the bar chart to see the effect. If your company uses bar chart server storage, your changes also appear on other people's screens.
1. Drag a bar sideways to change its time, or to another row to change its aircraft.
@fig moved
1) The flight you moved. The orange number is the change in minutes.
2) The dotted box is where it was.
3) To undo, use this button or Ctrl+Z.
@fig acts
1) After selecting a flight, you can also move it by 15, 30 or 60 minutes here.
2) 「Cancelled」 and 「Set as unassigned」. Unassigned flights go to the bottom row.
3) 「Restore plan」 puts just this flight back.
2. After moving it, check **Check results** for any new problems.
@tip In the view settings, choose how much moves at once. 「Flight」 moves one flight, 「Round trip」 the outbound and return, and 「All after」 every later flight of that aircraft. Turn on **automatic delay of following flights** to push back the next flights when time is short.
@warn On a phone, bars are locked so that you do not move them by accident. They move only while **moving bars by touch** is turned on in the view settings.

### If your company uses server storage
When 「Saved to server」 is shown at the top, changes to times, aircraft and cancellations, and maintenance or spare blocks, are saved to the company server and appear on other people's screens. Notes and bookings are saved to the server once your company starts sharing them.
@tbl
Label|Meaning
Saved to server|All your changes are on the server
Sending|Saving now
Offline|Changes are kept on this device and sent when the connection returns
To review|Someone else changed the same flight first, or a change could not be saved
Read only|You changed data that your account can only view, so the change is not saved to the server
Baseline changes not registered|You changed the schedule or aircraft but have not registered it for everyone yet
1. When 「to review」 is shown, select it.
2. Compare your change with the server value, then choose 「Use server value」 or 「Save my change」.
@ok Nobody else's change is overwritten until you choose.
Changes that could not be sent because the account or permission changed stay under 「Changes kept on this device」 in the same window. Select 「Load and review」 to check them one by one before saving.

### Keep the schedule and aircraft baseline the same for everyone
Once the season schedule, aircraft, airports and settings are registered, everyone uses the same baseline. Staff with flight operations management permission register it.
1. Edit the schedule or aircraft under Master Data. Until you register, the change applies only to your device.
2. Select 「Baseline changes not registered」 above the bar chart.
3. Check what changed, then select 「Register changes」. Other screens update at the next sync.
@ok When someone else registers a new baseline, your unregistered changes are not removed. You choose between 「Use the server baseline」 and 「Keep my changes」 only when the same item was changed differently.

### Share records
Once your company starts sharing a type, anything one person saves appears on other people's screens. Select 「Saved to server」 to see which types are shared.
@tbl
Situation|What happens
You and someone else changed different fields|Both changes are combined
You changed the same field differently|Choose which value to save under 「to review」
Someone else saved while your edit window was open|Your change is not saved and you are told. Reopen the record to see the latest content
You changed a record you cannot save|Your change is not saved and you are told. Ask an administrator for the permission you need
These records can be shared. Each needs the permission shown.
@tbl
Records|Who can see them
Notes, non-scheduled flights, planning (airports, routes under review, range, slots)|Flight operations permission
Groups, monthly targets, bookings, fare survey, sales analysis, market analysis settings|Sales permission
Station records (delay codes, sales reports, irregularity reports, recurring tasks)|Flight operations permission
Route costs, organization, targets, budgets, monthly close|Revenue permission
@ok Staff with an assigned airport can save station records for that airport even if their flight operations permission is view only.
@tip Group fares, incentives, charter contract amounts, target revenue and agency revenue are shown only to staff with revenue permission. If someone without that permission edits the seats or the note, the amounts stay as they are.
Bookings are loaded by departure month. The first time you open a distant month, it may take a moment for the data to appear.
Records that were only on your device before sharing started stay under 「Changes kept on this device」. The roster page and the home follow-up notes are not shared and stay on each device.

## alt | When a flight is cancelled | 2
See whether passengers can move to other flights.
1. Select the flight, then 「Find alternatives」.
@fig alt
1) How many days ahead to search.
2) Passengers to move. For a cancelled flight, this is everyone booked.
3) Whether everyone fits, and if not, how many are left over.
4) Sorted by the closest departure time, with free seats added up as you go down.
@tip Turn on the option to include other airports in the same city to search Incheon and Gimpo, or Narita and Haneda, together.

## aog | When an aircraft is grounded | 4
An aircraft that cannot fly because of a fault is called **AOG** (aircraft on ground). Three options are worked out at once so you can compare them.
1. Select the aircraft's name cell, then 「AOG response plan」.
@fig aog
1) The aircraft, when it stopped, and how long until it can fly again. After changing them, select 「Recalculate」.
2) Where it stopped and how many flights are affected.
3) Cancellations, delays and affected passengers for each option. Start with the one marked **Recommended**.
4) 「Draw on the bar chart」 applies the whole option to the chart.
@tbl
Option|What it does
Use another aircraft|Puts in a free aircraft. A smaller one may not have enough seats
Delay until it is fixed|Waits for the repair, then flies in order
Cancel|Cancels all affected flights
2. If you do not like the result, select Undo once.
@warn The recommendation is the option with the fewest cancelled and affected passengers. Crew duty time and maintenance plans must be checked separately.

## mine | Your routes only, and printing | 3
### My bar chart
1. Select **My bar chart** on the right.
@fig mine
1) Choose the aircraft to show.
2) Choose the routes to show. You can search by airport code.
3) Enter a name and save. Next time, choose it from **My bar chart** at the top.
The number of days, local time and view are saved too. The summary and check results count only the routes you chose.
### Printing
2. Select 「Print」.
@fig print
1) Choose the bar chart, a daily station timetable or a sales summary.
2) Period, paper and row height. One day per page is easiest to read.
3) Select 「Print / Save as PDF」.

## qa | Questions
?? Can other people see what I moved?
If 「Saved to server」 is shown at the top, yes. If it is not shown, your changes stay on your device. To change the master schedule, edit it in 「Schedule」 under Master Data.
?? Two flights overlap on one aircraft.
The first assignment is made automatically from the schedule, so it may differ from reality. In 「Live Operations」, use the option that matches the actual aircraft.
?? The printout has no color.
In the browser's print window, open 「More settings」 and turn on 「Background graphics」. Turn off 「Headers and footers」 to remove the address and date.
?? The bars are empty and only show numbers.
Bars get narrow when you show many days. Show fewer days or zoom in.
?? Can I see past dates?
Yes, just move the date. Live flight records are kept for 90 days.
