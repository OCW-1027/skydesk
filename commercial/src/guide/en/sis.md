# Sales Analysis
page: sis
lead: See how many passengers you carried and how much you earned, by route, flight, sales channel and agency. Compare with last year or the plan, and produce a monthly report in moments.
who: Sales, planning, executives
before: The period and routes you want to see | Monthly plans by route, to compare with the plan
goal: Choose a period, route and channel to see results. | Find why results improved or worsened, by route or agency. | Produce a monthly report to print, share or submit for approval. | Judge whether a route makes or loses money.

## home | Setting conditions and reading results | 3
Changing the conditions at the top changes every number below. They stay the same when you move between views.
@fig home
1) Choose what to see.
2) **Period**. 「Custom」 lets you choose the months.
3) **Compare** with last year, 2019 or the plan.
4) **Region, distance, route**. Search routes by airport code. You can choose several.
5) **Sales**. Separate direct and agency sales, or sales in Korea and abroad.
6) The results. Small text shows the comparison period.
@tbl
Term|Meaning
Load factor (L/F)|Share of seats filled
Passenger revenue|Fares plus fuel surcharge
Average fare (A/R)|Received per passenger
Revenue per flight|Earned by one flight
RASK|Earned for moving one seat 1 km. Use it to compare routes of different lengths
Direct, indirect|Sold by the company, or through agencies
@warn The figures shown now are fictional, for demonstration. To see real ones, your company's results must be connected.
@tip Load factor alone can mislead you, because seats may have been filled with cheap fares. Look at the average fare too. RASK combines the two in one number.

## rt | Routes and flights | 4
### Finding routes that changed
1. Open 「By route」.
@fig rt
1) **Group by** route, direction, region or distance.
2) Select a column heading to sort. Do not look only at the biggest routes. Try sorting by average fare or RASK.
3) Green is up, red is down.
4) This route's share of all passengers.
### Comparing flights
2. Select a route to see its results by flight.
@fig fl
1) Region, distance and aircraft type.
2) Passengers and load factor by month. The dotted line is the comparison period.
3) **Results by flight**. Even on one route, load factor and fare differ by departure time.
3. When you are done, select 「Clear all routes」 at the top.
### Comparing with other airlines
With a route selected, 「Competitor comparison」 shows load factor and passenger share for each airline on it, from public airport statistics. Revenue is not published, so it is not shown.

## ch | Channels and agencies | 3
### Where tickets were sold
@fig ch
1) How the mix of channels changed by month.
2) Passengers, revenue and average fare by channel. Many passengers can still mean a low average fare.
「Sales region」 shows the countries where tickets were sold.
### Agency results
@fig ag
1) Number of agencies, and the share of the top five. If the share is too high, trouble at one agency affects you a lot.
2) Filter by type of agency.
3) One agency. Select it to see its routes and monthly results.
@warn Selecting an agency adds it to the conditions at the top. Before you move on, select 「All agencies」 to remove it.

## fc | Fares and booking lead time | 2
See how many days ahead passengers bought, and at what price. Useful for deciding how long to keep a sale open.
@fig fc
1) The main point in one sentence.
2) Average lead time, share of sale fares, and share of last-minute bookings.
3) **Booking curve**. What share had booked by each day before departure. Further left than last year means it is selling earlier.
4) **Booking lead time**. The average fare is normally higher closer to departure.

## rpt | Producing reports | 4
### Monthly report
1. Under 「Report」, choose the type and month.
@fig rpt
1) **Report type**. Monthly results, regions and routes, channels and agencies, against plan, or annual.
2) **Reporting month**.
3) **Report language**. You can produce a Japanese or Korean report while using the screen in English.
4) Print, save as PDF, share, or submit for approval. 「Add to favourites」 opens the latest month with the same conditions next time.
5) This month's conclusions in sentences.
2. To report on certain regions or routes, set the conditions at the top first.
@tbl
Label|Meaning
AC|Actual
PY|Previous year
PL|Plan
ΔPY, ΔPL|Difference from the previous year or plan
### Sharing by messenger
@fig share
1) A one-line conclusion and a link. You can edit it first.
2) Choose a Garrula channel to post it straight away.
### Building your own table
In 「Custom analysis」, choose the rows, columns and measures to get a table and chart. Keep ones you use often with 「Save this report」.
@fig rep
1) **Rows**. Items on the left of the table.
2) **Sections**. Items along the top.
3) **Indicator**. The numbers to show.
4) Download as CSV for Excel, print, or save the layout.

## pf | Profitability and plans | 3
### Does the route make money?
@fig pf
1) Total profit and the number of routes losing money.
2) **Break-even load factor**. You must fill this much to avoid a loss. If the actual load factor is lower, the row is red.
3) Revenue, cost and profit by route.
Costs are not from accounting. They are worked out from 「Cost assumptions」 at the bottom. Set the cost per seat-km and per passenger for your company, and select 「Save assumptions」.
@warn Before you decide to cut or expand a route, check again with actual costs from Finance.
### Uploading a plan
1. Under 「Plan entry」, choose the year and download the template.
2. Edit passengers and revenue by route and month in Excel, and save it as CSV.
3. Upload it with 「Upload CSV」.
@fig pl
1) Choose the year.
2) Download and upload the template here.
3) Monthly plans by route. Values you uploaded are dark. The rest are estimated from last year's results.
@ok Set the comparison to 「Plan」 to compare with what you uploaded.

## qa | Questions
?? The numbers suddenly got smaller.
Check whether a route or agency is still in the conditions at the top. Select ✕ on the blue label to remove it.
?? I cannot see this month.
Results are shown up to the last month received. That month is written next to the period.
?? Who entered the plan figures in the report?
They were uploaded under 「Plan entry」. Routes and months without a plan are estimated from last year.
?? Route profitability does not change with the sales conditions.
Costs apply to a whole flight, so revenue is also calculated from all sales.
?? I want the raw data.
Download it as CSV for the current conditions under 「Raw data」. Up to 200,000 rows at a time.
