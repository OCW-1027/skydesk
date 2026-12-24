# Live Operations
page: live
lead: Compare the flight information airports publish with your own plan. Find delayed and cancelled flights, aircraft changes, and flights that will be held up by an earlier one.
who: Operations control, stations, sales
before: Nothing to prepare. Data arrives by itself.
goal: Find delayed or cancelled flights right away. | Know in advance which flights a late arrival will hold up. | See where your aircraft are now. | Apply the aircraft actually used to the bar chart.

## home | The current situation | 3
@fig home
1) **Summary**. On-time departures, delays and cancellations. **Connection delay expected** are flights that will be late because of an earlier one.
2) When data last arrived. It updates every 15 minutes. Select 「Refresh now」 to get it at once.
### Showing only flights with problems
@fig list
1) Show delayed flights, cancellations or aircraft changes.
2) Planned and actual times. Before departure, this is the estimated time.
3) **Connection impact**. How many minutes the next flight will be late because this one arrived late.
4) Select 「Bar Chart」 to see the flight there.
@tbl
Term|Meaning
On-time departures (D15)|Share of flights that left within 15 minutes of plan
Aircraft change|The actual aircraft is not the one on the bar chart
Knock-on effect|Expected delay of the next flight when there is not enough time to turn around
Date unclear|Only a time was received, so the date cannot be decided. Not counted as on time or late

## pos | Aircraft positions | 2
@fig pos
1) Load your flights now in the air. For other airlines, enter flight numbers to look up to 10.
2) Switch between the world and the region you fly in.
3) A filled aircraft is a received position. An outlined one is estimated from the schedule.
@warn Over the sea or where there are no receivers, real positions are not available. Use positions for reference only.

## chart | On the bar chart as well | 2
1. In the **bar chart** section, choose how it should look.
@fig mode
1) How data is received, and how often. You can leave this as it is.
2) How it is shown on the bar chart.
@tbl
Option|On the bar chart
Live over plan|Bars stay as planned. A colored line and tags show the live status
Live view|Bars move to actual times. Overlaps and ground time are checked again with them
Hidden|Only the plan is shown
@tip When things go wrong, use 「Live view」. You can see at once how one delay spreads to later flights. Bars cannot be moved in this view.

## sync | Matching the actual aircraft | 3
Aircraft on the bar chart are assigned automatically from the schedule. If different ones were used, match them here.
@fig sync
1) The date to match.
2) 「Match remaining flights」 moves every flight whose actual registration has arrived.
3) How many flights differ from the plan, and overlaps that remain afterwards.
4) To match one flight, use the button at the end of its row.
Leave **swap overlapping flights** on to exchange flights between two aircraft and reduce overlaps. If you made a mistake, press Ctrl+Z.
### Writing actual times into the plan
「Apply to plan」 in the table writes the actual time or cancellation into the plan on the bar chart. Use it when deciding what to do with the next flight.

## qa | Questions
?? It says the figures are samples.
The source is set to 「Sample data」. Change it to the web address to receive real data.
?? How do you know the times at overseas airports?
They are worked out from the times at Korean airports. For a flight from overseas, the arrival time in Korea is used to estimate the delay.
?? One of our flights is not in the schedule.
It may be new or have a different time. Select 「Add to schedule」 to open the form with the known details filled in. Flight numbers in the 9000s are often non-scheduled.
?? No data is arriving.
The reason is shown under **Check received data** at the bottom. If it continues, tell your administrator.
