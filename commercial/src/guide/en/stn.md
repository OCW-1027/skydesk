# Station Status
page: stn
lead: See one airport's day. Check when aircraft arrive and leave, and enter delay causes, boarded passengers, sales and anything unusual.
who: Stations, ground services
before: The station and date | Boarded passengers for departed flights
goal: See today's flights in order. | Enter delay causes as codes. | Enter boarded passengers and no-shows. | Report daily sales and irregularities.

## home | Today at a glance | 3
@fig home
1) Station and date. All dates and times are local.
2) Today's summary. Red numbers mean something is left to do.
3) Passengers by hour. Dark bars are departures, light bars are arrivals. Use it to plan staff at counters and gates.
Current weather and the forecast are below the summary. If they are marked **Caution** or **Risk**, prepare for delays.
### Arrival and departure on one row
The inbound and outbound flights of the same aircraft are shown together.
@fig pair
1) The arrival. A crossed-out time means it has changed.
2) The aircraft and its time on the ground. It turns red if shorter than the **minimum**.
3) The departure that follows.
4) Passengers. For departed flights, boarded passengers and no-shows are shown.
@tip Select 「By time」 to list flights one per row in order of time.

## code | Entering delay causes | 3
A departure more than 15 minutes late needs a cause. The summary shows how many are missing.
1. Select 「Code」 on the departure.
@fig code
1) Actual departure time. Filled in automatically, but correct it if it is missing or wrong.
2) The main cause and minutes. If there are several, split them across the other fields.
3) A short note on what happened.
@tbl
Code|Cause
11 to 19|Passengers, baggage
31 to 39|Ramp handling
41 to 48|Maintenance
71 to 77|Weather
81 to 89|Airport, authorities
91 to 96|Knock-on from a late arrival
@warn The minutes must add up to the total delay. The station's own codes (11 to 19, 31 to 39) count toward 「Station Performance」, so be accurate.

## pax | Entering boarded passengers | 2
1. Select 「Headcount」.
@fig pax
1) Booked passengers. If filled in, leave it as it is.
2) Passengers boarded: adults, children and infants. A **go-show** is someone who traveled without a booking.
3) How many checked in online or at a kiosk.
2. Select 「Save」 and no-shows are calculated for you.
@tip The same numbers go into 「Booking Entry」. You do not need to enter them twice.

## dsr | Entering sales | 2
Record what you sold at the airport each day, such as tickets and excess baggage. This record is called the **DSR** (daily sales report).
@fig dsr
1) Number and amount for each item. Saved as you type.
2) Total since the 1st of the month.
3) Choose the currency. It is remembered for each station.
4) Add items such as seat selection or lounge under 「Item settings」.

## irr | Reporting something unusual | 3
For example, an injured passenger or a missing bag.
1. Select 「New report」.
@fig irr
1) Which flight, and when.
2) What happened. Write it so that anyone can understand.
3) What you did about it. If it is not finished, leave the status as **In progress**.
2. At the end of the day, open 「Daily report」 at the top to check and print. For email, use 「Copy daily report」.
@warn Do not enter passenger names or passport numbers. The whole team can see this record.

## qa | Questions
?? The actual time is exactly the planned time.
Airport data shows only changed times. If nothing changed, the planned time is used as the actual time.
?? I want to correct an earlier date.
Select the date in 「Station Reports」 to open Station Status for that day.
?? I cannot type in the number cells.
Only that station's staff and administrators can. Administrators decide who belongs to each station.
?? Our counter opens at a different time.
Change the minutes before departure under **counter opening and closing times** below the table.
