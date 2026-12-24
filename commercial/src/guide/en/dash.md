# Sales Dashboard
page: dash
lead: See how well upcoming flights are filling up. Find routes and flights that are behind, forecast how full they will be on departure, and produce a weekly report.
who: Sales, route managers, revenue control
before: Bookings by flight entered in 「Booking Entry」 | Monthly targets for each route
goal: Choose a period and routes to see bookings. | Find routes behind target or last year, and decide which flights need action first. | See the expected load factor and recommended seats to sell. | Produce and print a weekly report.

## home | Reading the screen | 4
When you change the conditions at the top, every number and chart below changes too. The bar chart covers a few days. This screen covers a few weeks to a season.
@fig home
1) **What to show**. Switch between eight views.
2) **Departure period**. The next 30, 60 or 90 days, this month, or the past 30 days. Choose 「Set manually」 to set your own dates.
3) **Airport** and **route type**. Show only your airport, domestic, international or long haul.
4) **Aggregation basis**. Route, flight, weekday or departure week, for the chart on the right and the table below.
5) **Summary tiles**. Bookings and revenue for the period. Hover to see how each figure is calculated.
6) **Booking rate by departure week**. Blue bars are the booking rate, and the black line is the target.
@tbl
Card|Meaning
Booking rate|Bookings ÷ seats
7-day change|Bookings gained since a week ago. Needs at least two entries
vs target|Booking rate minus target. Flights still to depart are compared with the target for this point in time
vs last year|Compared with the same weekday 364 days earlier
Revenue per seat|Revenue ÷ seats. Shows whether seats were filled too cheaply
Entry rate, over 7 days old|Share of flights with bookings entered, and flights not updated for over a week
@warn Where it says the figures are samples, flights without bookings have been filled with made-up numbers. They are replaced as you enter real bookings.
@tip Revenue and average fare are shown only to people with permission to see revenue.

## att | Finding what is behind | 4
### Ranking routes
1. Scroll down to the **summary table**.
@fig tbl
1) Select a heading to sort by it. 「vs target」 puts the routes furthest behind first. Select it again to reverse the order.
2) **vs target**. Green is ahead, red is behind.
3) **Entry rate**. If it is low, do not rely on that route's numbers yet.
2. Use 「Copy table below (for Excel)」 to paste it straight into Excel.
### Flights to look at first
@fig att
1) **Cumulative bookings by date**. How bookings have built up at each entry.
2) **Priority flights**. The ones that need action now. Select one to see it on the bar chart.
@tbl
Why it is listed|What to do
Departs within 3 weeks and is more than 10 points below target|Consider a sale, promotion or agency push
A name list deadline is close for a seat block|Chase the agency for names or take the seats back
More bookings than seats|Check how many over, and the no-show rate

## pace | Comparing with last year and forecasting | 5
### How fast bookings build up
「Booking trend」 compares the booking rate from 120 days before departure with the same flights last year.
@fig pace
1) Choose the **route** and **departure month**.
2) The solid line is this year, and the dotted line is last year. If the solid line is higher, you are selling faster.
3) Booking rate and difference at each point.
The table below lists the routes furthest behind last year first.
### How full it will be on the day
「Load factor forecast」 adds the bookings still to come to today's booking rate.
@fig fc
1) The **Final booking forecast**, and the **Forecast load factor** after no-shows.
2) How far off the forecast was for the last four weeks. If the error is large, use it only as a rough guide.
3) The dark bar is the booking rate now, and the light bar is what is still to come.
@tbl
Item|How it is worked out
Bookings still to come|The average increase from the same point to departure over the last 91 days, same direction. If last year's figures exist, they are mixed 6 to 4
Same weekday|If there are 4 or more flights on the same weekday, only those are used
Expected load factor|Expected final booking rate × (1 − no-show rate of the last 90 days)
Flights likely to miss the target get a suggestion. More than 21 days out, it suggests promotions and opening lower fares. Within 7 days, last-minute sales. 「Action」 at the end of the row adds it to the action log on Home.
@warn Suggestions come from fixed rules and are for reference. The person in charge decides actual fares and seats.

## ns | No-shows and overbooking | 3
If some passengers never turn up, you can sell a few extra seats. 「No-show · Overbooking」 tells you how many.
@fig ns
1) Average no-show rate on recent departures.
2) **Assumptions**. The risk you accept of someone being denied boarding, and what it costs per person.
3) **Recommended sellable seats**. The number in brackets is how many above the seat count.
4) The chance of running out of seats if you sell that many.
Enter the number you decide on as 「Seats on sale」 in 「Booking Entry」. You can then compare it with 「Current booking limit」 in this table.
@warn The no-show rate needs 「Boarded passengers」 entered in 「Booking Entry」. With fewer than 5 flights, or a rate below 0.5%, nothing is recommended.

## money | Agencies and route profitability | 4
### Entering agency results
1. Open 「Agency results」. Type them in one by one, or paste a whole Excel table.
@fig agf
1) Month, agency, route, ticketed passengers and revenue. Leave the route empty to count all routes.
2) Select 「Save」. For many rows, 「Paste from Excel」 is faster.
2. The ranking above shows market share and change on last year.
@fig ag
1) Sorted by ticketed passengers.
2) Compared with the previous period and the same period last year.
3) Seats in this agency's blocks with no names yet. The block must have the same name as the agency.
### Does the route make money?
Enter costs, and 「Route profitability」 works out the profit and break-even load factor for each route.
@fig prof
1) Profit, which is revenue minus costs.
2) **Break-even load factor**. You need more than this to make money.
3) Cost per flight hour for each type. Add up fuel, maintenance, crew and lease.
4) Airport and handling cost per flight on each route.
@tip With no costs entered, made-up costs are used. Decide only after entering your company's figures.

## rpt | Reports and monthly targets | 4
### Producing a report
1. Open 「Report」. It is already made from the latest data.
@fig rpt
1) Choose the weekly summary or the 「Monthly report」.
2) The date and scope. You can limit it to a region or route.
3) 「Print / Save as PDF」. Turn off the appendix to get just the one-page summary.
4) The key points in sentences. A green dot is good, orange is caution, and red is a warning.
2. Write your plan in **Comments** at the bottom, and it appears at the end of the report.
3. To email it, select 「Copy email summary」 and paste it into your message.
### Entering monthly targets
@fig tgt
1) Choose target booking rate, passengers or revenue.
2) Type a number where the route and departure month meet. It is saved right away.
If a flight has no target of its own, the route target is used. To see progress on passengers and revenue, group the overview table 「By departure month」.

## qa | Questions
?? The 7-day change is empty.
The same flight needs entries on at least two different dates. Update bookings on the same weekday every week.
?? There is no comparison with last year.
There is no record of the same flights last year. If you paste a 「Prior year」 column from Excel, you can compare right away.
?? How is this different from Sales Analysis?
This screen covers bookings on flights still to depart. Sales Analysis covers months that are already over.
?? Route profitability is empty.
Only people with permission to see revenue can view it. Ask an administrator.
