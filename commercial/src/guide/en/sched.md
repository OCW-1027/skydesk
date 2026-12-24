# Schedule
page: sched
lead: Build and edit the flight schedule for each season. The bar chart, bookings, slots and KPIs are all based on the flights you enter here.
who: Schedule planning, flight planning
before: Flight numbers, sectors, local departure and arrival times, days and aircraft types
goal: Create a new season and copy from the last one. | Add and edit flights. | Change many flights at once with Excel. | Enter charters and non-scheduled flights.

## season | Creating a season | 3
Airline schedules are split into summer and winter. Summer starts on the last Sunday of March, and winter on the last Sunday of October.
@fig season
1) The season you are editing. All changes go here, so check it first.
2) 「Add next season」 creates the next one with the right dates.
3) Copy flights from an earlier season, then edit only what changes.
@ok Just type a name such as S28 or W27 and the dates are filled in.
@warn 「Delete working season」 deletes the season with all its flights. If it was a mistake, restore it from the trash in Settings.

## flight | Adding and editing flights | 3
@fig flight
1) Flight number, origin, destination and aircraft type.
2) Enter times in local time at each airport. If it arrives the next day, just enter the time.
3) If it runs for only part of the season, enter the dates. Leave them empty for the whole season.
4) Days of operation.
5) Add the return flight at the same time.
@tip If times differ by day, enter the flight twice with different days.
### Editing from the list
@fig list
1) Search by flight number or airport.
2) Select 「Edit」 to fill the form above. Make your changes and save.
3) Switch the view to **weekly capacity by route** to see flights and seats per week.

## airport | Adding a destination | 1
A new airport must be added to the destinations first.
@fig airport
1) Enter the three-letter code. For known airports, the name and time zone are filled in.
2) Time zone. Where daylight saving is used, enter the zone's name rather than a number so that it follows the season.
3) Save.

## excel | Changing many flights with Excel | 4
Use this when a new season means many changes.
1. Select 「Copy table (for Excel)」 above the list and paste it into the first cell in Excel.
2. Edit it there. Deleting a row removes the flight, and adding a row creates one.
3. Copy everything, including the headings, and paste it into the box below.
@fig import
1) How to treat the pasted table. If you pasted only some routes, be sure to choose **Add and update only**.
2) Paste here.
3) Flights that will change, be added or be removed are shown first.
4) Check them, then select 「Apply」.
@tbl
Column|Accepted formats
Time|09:00, 0900, 9:00
Days|1234567, 135
Type|B737, 737-8, 333, 77W
Date|2026-12-01, 2026/12/01
@ok The schedule as it was before is kept in the trash. Restore it if something went wrong.

## charter | Charters and non-scheduled flights | 3
Flights on particular dates are entered separately from the season schedule.
@fig charter
1) Choose charter, non-scheduled or ferry.
2) Dates and days. For a single day, use the same start and end date.
3) Customer, seats and amount. For a charter, the contract amount counts as revenue.
4) If you are still in talks, choose **Negotiating**. It is hatched on the bar chart.
@tbl
Type|Meaning
Charter|One customer has booked all the seats
Non-scheduled|Extra flights sold to the public
Ferry|Moving an aircraft without passengers. Not counted in sales

## qa | Questions
?? I changed the schedule, but the bar chart does not show it.
Check that the bar chart is on a date in that season. If there are not enough aircraft, the flight is in the unassigned row at the bottom.
?? I cannot save a flight.
The same flight number already exists on the same day at the same airport. Check the number and dates.
?? Do I need to adjust for daylight saving?
No. Times are saved in local time, and UTC is worked out for you.
?? I cannot delete an airport.
Flights still use it. Remove those flights first.
