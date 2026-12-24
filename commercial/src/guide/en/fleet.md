# Aircraft
page: fleet
lead: Register your company's aircraft here. Enter the seats, base, and the dates each one joins or leaves, and the bar chart assigns flights to them.
who: Fleet planning, flight planning, maintenance
before: Registration, type and seats by class | Entry or return date
goal: Add and edit aircraft. | Bring in new aircraft and retire old ones on the right date. | Block maintenance periods so that no flights are assigned.

## list | The aircraft list | 1
@fig list
1) Number of aircraft by type.
2) Search by registration, type or base.
3) Seats in each class.
4) Edit, view on the bar chart, or delete.

## add | Adding an aircraft | 2
@fig add
1) Registration, type and base.
2) Seats in each class. Booking rates and capacity use these numbers, so be exact.
3) With a **delivery date**, the aircraft takes flights from that day. After the **return date**, it does not.
4) Save.
@tip To change an existing aircraft, select 「Edit」 in the list. You can also select its cell on the left of the bar chart.

## block | Maintenance and standby | 2
Block the times when an aircraft cannot be used on the bar chart.
@fig block
1) Choose the aircraft and type of block.
2) The label on the bar chart. Keep it short.
3) Start and length. Enter the time in UTC, which is Korean time minus 9 hours.
@tbl
Type|Meaning
Maintenance|Planned checks. No flights are assigned
AOG|Stopped suddenly by a fault. No flights are assigned
Standby|Kept free in case another aircraft stops
@ok After adding it, you can drag it on the bar chart, or select it to change the length.

## qa | Questions
?? What happens to its flights if I delete an aircraft?
They are assigned to other aircraft. If none is free, they go to the unassigned row. You can restore a deleted aircraft from the trash in Settings.
?? How do I add a leased aircraft?
Enter both the entry and return dates. It takes flights only in that period.
?? A flight overlaps with maintenance.
It appears as an error in the bar chart's check results. Move the flight to another aircraft or change the maintenance time.
?? It does not match the real assignment.
The bar chart is a plan. Match the aircraft actually used in 「Live Operations」.
