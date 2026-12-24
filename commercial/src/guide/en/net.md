# Network & Airports
page: net
lead: See your routes on a globe and look up airports around the world. When you consider a new route, check the distance, block time and whether your aircraft can reach it.
who: Network planning, sales planning, operations support
before: The season you want to see | The range of each aircraft type, from your performance data
goal: See each season's network on a globe. | Look up runways, slot levels and where to apply. | Check how far your aircraft can fly. | Review a new route and share it with your team.

## home | Using the globe | 2
Drag to turn the globe, and use the wheel to zoom. On a phone, use two fingers.
@fig home
1) **Season**. Routes are drawn from that season's schedule.
2) **Map**. Choose routes, range or slot levels.
3) **Airport search**. Enter a code, city or airport name.
4) 「All routes」 fits every destination on screen, and 「Base airport」 returns to your base.
5) Destinations, routes and flights per week, with a key to the symbols.
@tbl
Symbol|Meaning
Thick line|A route with many flights per week
Dark dot|A base for your aircraft
Blue dot|A destination
Small gray dot|Other airports. More appear as you zoom in
Orange dotted line|A route under review

## apt | Looking up an airport | 3
1. Select a dot on the globe, or search at the top. About 3,200 airports with scheduled flights are included.
@fig apt
1) Airport name and slot level. If you fly there, it is marked as a destination.
2) **Basic info**. Local time and daylight saving, elevation, distance from base, and longest runway.
3) **Slot coordination**. Level by season, and the email address for requests.
4) Runway direction, length and surface.
Scroll down for your own flights there, and links to outside sites for weather and charts.
### Adding what you know
2. Select 「Edit」 under **Operating information**.
@fig edit
1) Enter what your company has confirmed, such as opening hours, handler and contacts.
2) Note where and when it was confirmed.
3) Select 「Save」. The person and date are kept for each item.
@warn Leave anything unconfirmed empty. Once guesses are mixed in, the rest becomes hard to trust. For actual operations, use official sources such as the AIP and NOTAMs.

## range | How far you can fly | 3
1. Open 「Range」 and enter the distance for each type. Use your own performance data.
@fig range
1) The **Map reference airport** and unit.
2) **Route margin**. Shortens the range to allow for wind and detours. Enter 10 to add a dotted circle 10% shorter.
3) Enter different conditions, such as a full cabin or full fuel.
4) Select 「Show on map」 to draw the circle.
2. Check it on the globe.
@fig circle
1) Everything inside the circle is within reach. Green dots are airports in range, and red dots are destinations out of range.
@tip The circle assumes no wind and the shortest path. Use it only as a rough guide.

## route | Reviewing a new route | 3
1. Open 「Route review」 and enter the two airports. You can also select a dot on the globe as the destination.
@fig route
1) Origin and destination. The arrow in the middle swaps them.
2) **Distance, estimated block time** and time difference.
3) **Reach by aircraft type**. Whether each type with a range entered can fly it.
4) Slot level, opening hours and runways of both airports side by side.
5) Add a status and notes, and select 「Save candidate route」.
2. Saved routes are listed below and drawn on the globe as orange dotted lines.
Block time is the distance divided by an average speed, plus time for takeoff and landing. You can set your own values under 「Edit calculation basis」.
@tip For demand, competition and profit, use the route review in 「Market Analysis」 as well.

## slotmap | Slot level map | 1
Under **Map**, select 「Slot level」 to see how busy airports are, by color.
@fig slotmap
1) Red is level 3, orange is level 2 and green is level 1.
@tbl
Level|Meaning
Level 3|You cannot operate without an assigned slot
Level 2|Times are agreed with a facilitator
Level 1|No request needed
It uses the list published by IATA. A level you entered in the airport information is used first.

## qa | Questions
?? I cannot find an airport.
It may be a small one with hardly any scheduled flights. Add it as a destination in Schedule under Master Data, then enter its latitude and longitude in the airport information.
?? I cannot edit the operating information.
Only administrators and people with edit permission can. If you are assigned to certain airports, you can edit only those.
?? No reach result is shown.
The range of that type has not been entered. Add it under 「Range」.
