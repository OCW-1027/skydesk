# Integrations
page: itg
lead: One table shows which company system each set of Liberaura Works data comes from, and what links them. Use it when preparing to roll out, or when numbers do not match.
who: Administrators, IT
before: Nothing to prepare
goal: See where the data on each screen comes from. | Check the status and when data last arrived. | List what must be matched before rolling out.

## home | Reading the table | 2
@fig home
1) **Source system**. The company system that provides the data.
2) **Data**. The small text below shows the screens that use it.
3) **Link key**. How the two systems recognize the same item, such as a flight number and date.
4) **Last received**. When data last arrived on this device.
5) The status.
@tbl
Status|Meaning
OK|Data has been received
Demo|No real data yet, so samples are shown
Waiting|Data from outside has not arrived yet

## intro | What to match when rolling out | 3
Work through this table in order when connecting to your company systems.
1. For each source, write down the system your company uses and who looks after it.
2. Check that your data contains the link key. If not, decide what to use instead.
3. Ask how often data can be sent.
4. Take a few days of data and compare the numbers.
@tbl
System|What it does
PSS|Reservations and ticketing
DCS|Check-in at the airport
Slots and schedule|Season schedules and airport times
HR|The basis for employees, departments and permissions
@warn You do not have to connect everything at once. Start with the schedule and bookings, enter the rest with Excel, and connect it step by step.

## qa | Questions
?? Everything says demo.
Your company systems are not connected yet. The status changes to normal when you enter or receive data.
?? What if the link keys differ?
The same flight may be treated as two. First check that the number of digits in the flight number and the date basis (local or UTC) match.
?? Can I connect systems from this screen?
No, it only shows the status. Connections are set up with your IT team during rollout.
