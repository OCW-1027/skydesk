# Market Analysis
page: mkt
lead: Results by route for every airline flying to and from Korea. See which routes are growing and who is filling their seats, and decide on new routes or extra flights.
who: Network planning, sales planning, executives
before: The period and region you want to see
goal: Find each airline's load factor by route. | Tell growing markets from overcrowded routes. | See the competition on one route in detail. | Produce a route review.

## home | Setting conditions and reading the summary | 3
@fig home
1) **Period**. Quickly choose the last 12 months or this year to date.
2) **Compare**. With last year, or with 2019, before the pandemic.
3) **Region and airline**. Narrow by country, city and type of airline.
4) **Data basis**. 「Results file」 is normally the right choice.
5) Flights, seats, passengers and load factor. The small text shows the change from the comparison period.
@tbl
Term|Meaning
Seats|All seats the airlines offered
Load factor|Passengers ÷ seats
Korean FSC, LCC|Korean full-service airlines, low-cost airlines
Concentration (HHI)|How the passengers are shared. Below 1,500 means strong competition, and above 2,500 means a few airlines have most of them
@tip Turn on 「Group by city」 to treat Narita and Haneda as Tokyo. Routes whose airport code changed are joined too.

## lf | Load factor by route | 2
The table people use most. You can look up any route, not only yours.
@fig lf
1) Enter a route, city or airline. Words separated by spaces must all match, such as ICN KIX.
2) **Route load factor**. Green above 85%, red below 60%.
3) Load factor by airline, most passengers first.
4) Routes you fly are marked 「Own airline」.

## detail | One route in detail | 3
1. Select a route in the table.
@fig detail
1) Monthly passengers and seats since 2013.
2) Share, load factor and growth for each airline.
@tbl
Compare|How to read it
Passenger share and seat share|If passenger share is higher, the airline sells better than its capacity suggests
Sales efficiency|Passenger share ÷ seat share. Above 1 is good
2. When you are done, select 「Clear route selection」 or 「Reset filters」 at the top.

## trend | Reading the market | 4
### Where is it growing?
@fig region
1) Passengers by year. Colors show the type of airline.
2) Passengers, share, load factor and growth by region. Select one to see only that region.
### Who came and who left?
@fig newx
1) **New routes**. Routes that did not exist in the previous 12 months, and routes that have gone.
2) **Routes with big changes**. Routes with a large rise or fall in passengers.
### Routes to be careful with
@fig over
1) **Overcapacity watch**. Seats grew much faster than passengers and the load factor fell. Fares may drop.
### When is it busy?
@fig season
1) Switch between 「Load factor」 and 「Demand index」. The index sets the yearly average at 100. Above 100 is high season.
2) Region by month. For the demand index, orange is high season and blue is low season. The darker the color, the bigger the difference.
@tip Under **demand indicators** below, see visitor numbers for Japan and Singapore together with exchange rates.

## report | Producing a route review | 3
Use this when proposing a new route or extra flights. It brings market data, fares and costs together in a few pages.
1. Choose a route in the 「Results by route」 table and select 「Review」.
@fig rr
1) **Assumptions**. Flights per week, aircraft type, expected load factor and average fare. After changing them, select 「Recalculate」.
2) The conclusion.
3) Key figures and profit per flight.
2. Scroll down to check the competition, seasonality and profit estimate.
3. Print it or save it as a PDF.
@warn The conclusion comes from fixed rules and is for reference. Profit depends heavily on your assumptions, so check the fares and costs first.

## data | About the data | 2
@tbl
Data|Contents
Results file|Monthly flights, actual seats and passengers since 2013. Normally used
Air portal|Flights and passengers from public statistics. Seats are estimated
Months after the results file|Continued with air portal results and estimated seats
Figures add departures and arrivals together. A domestic flight is recorded at two airports, so only one side is counted.
「Compare with air portal」 shows how much the two sources differ. To edit seats per flight, open 「Capacity estimate」.
For movements this week or yesterday, see 「Capacity Trends」.

## qa | Questions
?? The load factor is gray.
The estimated seats are fewer than the real ones. The true load factor may be lower, so treat it as a rough guide.
?? Is there no revenue or fare data?
Airlines do not publish revenue by route. For fares, the values you recorded in 「Fare Comparison」 are used.
?? Can I take it to Excel?
Select 「Copy CSV」 on the 「Results by route」 table and paste it into Excel.
?? Why is Asiana Airlines not shown separately?
It has flown under Korean Air flight numbers since 17 December 2026, so they are combined. To see them separately, turn off 「Combine Asiana → Korean Air」.
