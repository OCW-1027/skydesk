# Booking Entry
page: entry
lead: Enter how many bookings each flight has. The bar chart, Sales Dashboard and reports all use these numbers.
who: Route managers, sales, group desk
before: Bookings by flight from your reservation system | The routes and period to enter
goal: Choose flights and dates, and enter bookings quickly. | Paste straight from an Excel table. | Manage seat blocks and name lists given to agencies. | Find missing flights and restore wrong values.

## home | Loading flights and typing numbers | 4
### Preparing the table
1. Choose the airport and period. Only matching flights appear.
@fig home
1) **Airport**, **aircraft type** and **Find flight**. Type a sector such as ICN-NRT to see both directions.
2) **Period**. 「Quick period」 lets you choose 4 weeks, 3 months or the rest of the season at once.
3) **Item**. Besides bookings, enter average fare, boarded passengers, targets and more in the same table.
4) **Booking unit**. Booking rate (%) or number of passengers, whichever is easier.
5) Type a number where the flight and date meet. A dot means no flight that day.
### Typing numbers
2. Select a cell and type a number. Enter moves down and Tab moves right. There is no need to save.
@fig cell
1) Dark numbers are values you entered. Faint numbers are samples and are not saved.
2) Type in the **All** cell to give every date of that flight the same value.
@tip To add to or subtract from the current value, type +5 or -3. Typing +5 in a cell with 80 makes it 85.
@warn The date is the local date at the departure airport. A flight leaving Paris at 19:30 goes under the date in Paris.

## bulk | Entering many at once | 3
### One value, or one per weekday
Handy for dates that are far away.
@fig bulk
1) Fill every flight shown with one value. Type +5 to add to them all.
2) Enter a value for each weekday and select 「Fill by weekday」. Weekdays left empty do not change.
3) If you made a mistake, clear this item here. You are asked to confirm first.
### Pasting from Excel
1. Select 「Copy table (for Excel)」, paste it into Excel, and edit the numbers.
2. In Excel, copy just the numbers.
3. Select the first cell in the table and press Ctrl+V. It fills in to the right and downward.
Empty cells and days without a flight are skipped.
### Which items to enter
@tbl
Item|When
Bookings|The same weekday every week
Average fare (KRW thousand)|When fares change. Revenue is bookings × average fare
Passenger revenue (KRW 10,000)|When the final figure is known. It is used instead of the calculated one
Seats on sale|When you decide to sell more than the seat count
Boarded passengers, go-shows|After departure. Used for load factor and no-show rate
Target booking rate (%)|Only for flights with a target different from the route

## hist | Checking and restoring values | 2
1. Select a cell that looks wrong.
2. Select 「Change history of this cell」.
@fig hist
1) Who changed what, when, and to which value.
2) 「Restore previous value」 brings back that value. This is recorded too.
Set your name with 「Set name」 at the top. Otherwise the history shows no name.
For changes made on the same day, the last 10 are kept. Each day's value is kept separately, and together they form the booking trend.

## led | Seat blocks and name lists | 4
Seats set aside for an agency or group are called a **block**. Seats still without passenger names are marked **Passenger names pending**.
### Registering a block
1. Open 「Seat block register」.
@fig led
1) Flight, type, name and number of seats.
2) **Period** and **days**. It applies to all flights on those days in the period.
3) **Passenger names pending**. Leave it on until you have the names. The **name deadline** is how many days before departure they are due.
4) Select 「Save to register」.
### When the names arrive
@fig ledl
1) A registered block.
2) Flights with names, and flights still waiting.
3) 「All OK」 marks the names as received for every date.
To change just one date, switch the item in 「Booking Entry」 to 「Blocks & Incentives」 and select the cell.
@tip On the bar chart, a red N marks flights with no-name seats, and a green G marks flights with every name received.
@warn For groups that go through stages from inquiry to ticketing, use 「Groups & Incentives」. Both screens share the same data.

## st | Finding missing flights | 2
「Entry status」 shows how much has been entered for each route and week.
@fig st
1) Period and airport. Turn on 「Only routes with weeks not entered」 to see just what is left to do.
2) **Not updated for 7 days**. Flights entered more than a week ago.
3) Red means nothing entered, yellow means some, and green means more than half. Select one to open that week's table.
Below, you can see how many entries each person made.

## file | Excel files and sharing | 3
### Several items in one table
1. Open 「Excel · File · Totals」.
2. Select 「Copy blank template for this period」, paste it into Excel and fill it in.
@fig csv
1) Paste the whole table here. Items are recognized from the headings in the first row. Flight number and departure date are required.
2) **Data as-of date**. The day the bookings were taken. Keep adding new dates to build up the booking trend.
3) Select 「Apply」 to see how many flights were updated.
### Sharing with your team
「Saving on this computer only」 at the top means your entries are only on your computer. Connect a shared folder under 「Team sharing」 at the upper right to work together. If you cannot use a folder, make a file with 「Export my entries」 and send it. The receiver chooses the file and selects 「Merge received files」.

## qa | Questions
?? The cells are locked.
If your team uses permissions, you can edit only flights at your airports. Ask an administrator which airports are yours.
?? The booking rate is over 100%.
There are more bookings than seats. If you oversold on purpose to allow for no-shows, leave it. If not, check the bookings and the aircraft.
?? I entered percentages. What happens if the aircraft changes?
The number of passengers is worked out from the seats at the time and saved. If the aircraft changes, the passengers stay the same and the rate is recalculated.
?? How often should I enter bookings?
Once or twice a week, on the same weekday, for the next two or three months. This keeps the trend and forecast accurate.
