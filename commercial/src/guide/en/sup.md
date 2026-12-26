# Capacity Trends
page: sup
lead: See every airline's recent capacity, based on flights actually operated up to yesterday. It tells you when competitors add flights or enter a route.
who: Network planning, sales planning, route managers
before: The routes or regions you are interested in
goal: See whether market capacity went up or down this week. | Spot competitors entering your routes. | Estimate recent load factors by route. | Take the data to Excel.

## home | Setting conditions and reading the summary | 3
@fig home
1) **Period**. The last 7 days to a year, or your own dates. Data goes back to December 2006.
2) **Compare** with the period just before, or the same period last year.
3) **Align weekdays**. Compares the same number of each weekday. Normally leave it on.
4) Choose international or domestic, airports, regions and airlines.
5) The data in use, and when it last arrived.
6) **Figures per week**. Even if you choose 4 weeks, you see the weekly average.
@tbl
Term|Meaning
Weekly flights|Departures and arrivals at Korean airports added together. One round trip is 2 flights
Seat share|Your share of all seats in the market
Load factor (est.)|Actual passengers ÷ estimated seats. Seats are estimated from the aircraft type
The difference from Market Analysis is speed. Market Analysis uses final monthly results. This screen shows movements up to yesterday.

## alert | Spotting competitors' moves | 3
@fig alert
1) Airlines that added flights on your routes, or are new on them.
2) When to alert you, by flights per week or percentage.
3) Flights in the previous and current periods, and seats added.
### Competition on your routes
@fig own
1) Your flights and **share of capacity**.
2) The other airlines and their flights.
3) Change in competitors' capacity. Red if up more than 10%, green if down.
@tip For routes in red, also check the booking trend on the Sales Dashboard and Fare Comparison. You can act before bookings slow down.

## trend | The market as a whole | 3
@fig day
1) Seats by day. Faint bars are the previous period, and dark bars are the selected one.
@fig chg
1) **Increases and new routes**. Airline, route and flights added. New routes show the first flight date.
2) **Decreases and ended routes**.
Select a region, an airline bar or a route in a table to see only that. To return, select 「Reset filters」.

## route | One route in detail | 2
1. Find and select a route under 「Route · Load factor by airline」.
@fig route
1) The route and period.
2) Flights, seats and load factor by airline. Below are the flights for each day.
2. To compare several routes, see the **capacity by route** table below.
For Excel, use 「Copy CSV」 or 「Download route table CSV」.

## data | About the data | 3
There are two sources. Both arrive automatically every day, so there is little for you to do.
@tbl
Source|Contents
Air portal results|From December 2006 to yesterday, with flights and passengers
Live collection|From 29 November 2026 to today, with cancellations and aircraft types
Choose which to use under 「Data」 at the top.
@tbl
Choice|Load factor|How it is worked out
Results + latest flights|Yes|Passengers and flights come from air portal results; seats come from aircraft types in the live data. Days without results are filled from the live data
Results only|Yes|Only days with air portal results
Latest flights only|No|Flights, aircraft types and seats. There is no passenger data
The air portal has no seat data. When the actual aircraft type for the day is known, its seats are used; other flights use recent averages for the same airline and route. 「Seat basis」 in the route details shows the share of actual types.
### Monthly check
Once a month, check that the two sources agree. A reminder appears at the top and on Home.
@fig cmp
1) Flights and difference by airport. Green within 5%, red above 15%.
2) When you have checked, select 「Mark this month's check as done」.

## qa | Questions
?? The load factor is over 100%.
The estimated seats are fewer than the real ones. Correct them in the 「Aircraft seat table」 at the bottom.
?? It says data was replaced or excluded.
Data for that date was missing, so another source was used or the date was left out. Mention this if you use the figure in a report.
?? It says data could not be received.
Check your internet connection and select 「Reload」. If it continues, tell your administrator.
?? Our flights do not match the schedule.
This screen counts flights actually operated. Cancelled or late flights can make a difference.
