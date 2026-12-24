# Groups & Incentives
page: gpl
lead: Manage group travel and company reward trips from inquiry to ticketing. It reminds you of deadlines, and confirmed seats go straight to the bar chart and bookings.
who: Group desk, sales
before: The client, number of people and preferred dates | The group fare and deadlines for the quote
goal: Register a new group and hold seats. | Never miss a deadline for quotes, deposits, names or ticketing. | Manage incentive conditions and subsidies. | See how many groups and seats are at each stage.

## home | Reading the screen | 2
@fig home
1) **Step**. Choose inquiry, quote, confirmed, names or ticketed. 「In progress」 covers everything not yet ticketed.
2) Search by type, airport or name. Turn on 「Include finished」 to see groups that have already departed.
3) Groups in progress, seats, expected revenue and coming deadlines. If any are **overdue**, deal with them first.
4) Groups and seats at each stage. Select one to see only that stage.
@tbl
Type|Meaning
Incentive|A trip a company gives employees or dealers as a reward. It has a target number and a subsidy
Group|People traveling together, such as a school trip or club
Block|Seats set aside for an agency, often on the same flight for many dates
@warn The groups you see at first are samples. They disappear once you register one.

## new | Registering a group | 4
1. Select 「New」.
@fig new
1) The type and group name.
2) Client, person in charge and current stage. For a first contact, leave it at 「Inquiry」.
3) **Outbound** and date.
4) **Inbound** and date. For one way, leave it at 「None (one way)」. The length of the trip is shown beside it.
5) Number of seats and the group fare per person. For a round trip, enter the round-trip fare.
6) **Due** for the quote, deposit, names and ticketing.
2. Select 「Save」. You are told how many flights have seats held.
@tbl
Why it will not save|How to fix it
No flight on that date|Change the flight or date
The return is before departure|Enter the date of the return flight
A deadline is after departure|Choose a date before departure
### The same flight on many dates
Turn on 「Recurring departures (flight series)」, then enter the last departure date and the weekdays. Seats are held on every departure, and on return flights the same number of days later.

## inc | Incentive conditions | 2
Choose 「Incentive」 as the type and the conditions appear at the bottom.
@fig inc
1) **Incentive target passengers**. The condition is met when this many travel.
2) **Subsidy per person**. Paid for each ticketed passenger.
3) **Free seat ratio**. Enter 15 to give one free seat for every 15 people.
4) **Tickets issued**. Enter this after ticketing to see whether the target was met and the total subsidy.
Free seats are not counted in expected revenue.

## st | Stages and deadlines | 3
### Changing the stage
Change it directly in the **Step** column of the list.
@fig list
1) Where you change the stage.
2) Outbound, return and dates.
3) **Next deadline**. Orange within three days, red when it has passed.
4) 「Edit」 changes the details, and 「Seats」 shows the seats for each date.
@tbl
Stage|Seats
Inquiry|Not held
Quote|Held. Shown as group seats on the bar chart and in Booking Entry
Confirmed|Held. Counted in expected revenue
Names, ticketed|Held. Marked as names received
Cancelled|Seats are released
### Deadlines
Deadlines within three days, or already past, also appear in your tasks on Home.
@tip If you leave the name deadline empty, the number of days in Settings is used (14 days before departure by default).

## seat | Editing seats for each date | 2
To reduce seats on one date, or when some names arrive early, use the seat block register.
1. Select 「Seats」 in the list. The 「Seat block register」 in Booking Entry opens with just this group.
@fig led
1) Outbound and return are on separate rows.
2) Select the **sales stage** to come back here with the group open.
2. To change just one date, switch the item in Booking Entry to 「Blocks & Incentives」 and select the cell.
For a round trip, changing one direction changes the other. Deleting removes both rows.

## qa | Questions
?? I want to delete the samples.
They disappear by themselves once you register a real group.
?? I cannot change the stage.
It is not your airport, or you have view-only access. Ask an administrator.
?? I deleted one by mistake.
Restore it from the trash in Settings, under Master Data. For a round trip, both rows come back.
?? Is the revenue here actual revenue?
It is expected revenue: seats times the group fare. Only the confirmed, names and ticketed stages are added up.
