# Slot Management
page: slot
lead: Manage landing and take-off slots at busy airports, from request to assignment and return. It calculates usage in advance so that you do not lose slots, and finds differences from your schedule.
who: Slot coordinators, network planning
before: The season schedule | Replies from the slot coordinator
goal: Create a slot list straight from the schedule. | Draft messages to request and return slots. | Know in advance whether you can keep a slot next season. | Find flights without slots, and slots you do not need.

## home | What is a slot? | 2
At a busy airport, you need permission in advance to land or take off at a set time. This right is a **slot**. If you use it well for a season, you are first in line for it in the same season next year. That is called a **historic slot**.
@fig home
1) Choose the **season** and **airport**. It helps to select only your airports.
2) Five views for different tasks.
@tbl
View|What it does
Slot register|Add slots and change their status
Utilization|Whether you can keep them next season
Schedule check|Differences between schedule and slots
Coordination calendar|Deadlines for requests and returns
Airport level and contacts|Each airport's level and where to apply

## led | Building the slot register | 4
### From the schedule
1. Choose an airport at the top and select 「Draft from schedule」. Its flights are added with the status 「Preparing」.
@fig led
1) One row is one slot. Arrivals and departures are requested separately, so they have separate rows.
2) Times are local, with UTC beside them.
3) Actual operating dates and number of flights.
4) The **status**.
### By hand
@fig form
1) Airport, arrival or departure, flight number and the other airport.
2) Time and days. Monday is 1, so 135 means Monday, Wednesday and Friday.
3) Status. If the coordinator offers another time, choose 「Counter-proposal」 and enter it.
4) Turn this on for a **historic slot**.
5) **Justified non-operation dates**. Days the coordinator accepts, such as typhoons or airport closures, count as operated.
@tip If you already keep a list in Excel, bring it over with 「Paste from Excel」.

## scr | Requesting and recording results | 4
1. Choose the rows and select 「Request message draft」.
@fig scr
1) The message for those rows. It follows the IATA format, with times in UTC.
2) **Points to check**. Daylight saving or date changes are listed here.
2. Check the seats and aircraft codes, copy it, and email it to the coordinator.
3. Select the rows you sent and change their status to requested.
@fig bulk
1) Choose the new status.
2) 「Change status」 updates all selected rows.
4. When the reply arrives, change them to 「Assigned」, 「Counter-proposal」, waiting or refused.
@warn The program does not send messages or receive results. You do the sending, and you record the results.
Return slots you will not use in the same way, with 「Return message draft」.

## use | Can you keep it next season? | 3
You normally need to operate more than 80% to keep a slot for the same season next year. 「Utilization」 works this out by weekday for slots marked 「Assigned」.
@fig use
1) **Required utilization (%)**. Change it if an exception is announced.
2) Total slots, operated and cancelled.
3) **Season forecast**. The percentage if things continue as they are.
4) How many more flights you can cancel.
5) The **result**.
@tbl
Result|What to do
Met|Carry on
Caution|You can cancel once more at most. Check here before you cancel
Not met|You may lose it next season. See whether any cancellations can be accepted
Not a series|Too few flights on the same day and time to be a historic slot
@warn The coordinator makes the final decision. Cancellations are counted from the bar chart.

## chk | Checking against the schedule | 2
「Schedule check」 compares the schedule and slots date by date.
@fig chk
1) **Flights without slots**. Planned, but with no slot. Deal with these first.
2) Weekdays, dates and number of flights without a slot.
3) 「Add」 puts those dates in the register.
Below are **Flights with different times** and **slots not in the schedule**. Decide whether to return the latter before the deadline.

## cal | Deadlines and where to apply | 2
@fig cal
1) Deadlines for each season. They turn orange within 30 days and also appear on Home.
2) Edit a date here if it changes. The whole team sees it.
@tbl
Date|Meaning
Initial submission|Last day to request slots for next season
Initial allocation|When you receive the results
Slot conference|Airlines and coordinators meet to agree times
Series return deadline|Last day to give back slots you will not use
Historics baseline date|Usage is calculated from the slots you hold on this day
Email addresses for each airport are under 「Airport level · Contacts」.
@fig apt
1) Level and its source.
2) Where to send the request.

## qa | Questions
?? Utilization is empty.
Only slots marked 「Assigned」 are counted. Change the status in the register.
?? An airport's level is wrong.
Enter the slot level in the airport information under Network & Airports. That value is used first.
?? IATA has published a new list.
Paste it at the bottom of 「Airport level · Contacts」 and select 「Update list」. Administrators only.
?? One flight has several rows.
Rows are split when the time or status differs by weekday or period. Usage is calculated for each row.
