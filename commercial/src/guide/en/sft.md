# Duty Roster
page: sft
lead: Build a monthly roster for staff who work shifts. It takes days off, required staffing and labor rules into account and prepares a draft for you.
who: Stations, ground services rostering staff
before: Staff list and qualifications | Staffing needed at each time of day | Day-off requests
goal: Register staff and shift times. | Collect day-off requests. | Create a month's roster with the auto draft. | Fix what breaks a rule, and publish.

## home | Reading the screen | 3
It is empty at first. Select 「Load sample data」 to try it with 18 fictional employees.
@fig home
1) Month, station and department.
2) From the left: roster, requests, staff, shift patterns, staffing and rules. When you set up, work from right to left.
3) Shift codes. Choose a cell, then select a code.
4) Shortage on each date. 「−2」 means two people short.
5) What needs fixing. Select an item to go to its cell.
@tbl
Mark|Meaning
Red outline|Breaks a rule, so the roster cannot be published
Yellow underline|Needs checking
Red triangle|Must have this day off
Pale pink triangle|Would like this day off
Green, blue triangle|Annual leave, preferred shift

## ready | Setting up for the first time | 4
### Rules and shift patterns
1. Under 「Rules」, choose the Korean or Japanese standard. If your company differs, copy it and edit.
2. Enter shift times under 「Shift patterns」.
@fig pat
1) Code and name. The short code is shown on the roster.
2) Start, end and break. If you enter a **break start**, that time is not counted as staffed.
3) Qualifications needed for this shift.
### Staff and required staffing
3. Under 「Employee」, enter each person's department, qualifications and weekly hours.
@fig emp
1) Department and job.
2) Qualifications held. Shifts that need one go only to these people.
3) When a qualification or airport pass expires. You are reminded from 30 days before.
4) Whether they can work nights or early mornings.
4. Under 「Required crew」, enter the minimum number of people for each weekday and time. Times left empty are not checked.
@tip Employees with the **Flight dispatcher** qualification are also checked against the Korean rules (Aviation Safety Act Enforcement Rule, Article 128-2; Flight Safety Regulations 8.4.9.3): up to 10 hours on duty within any 24 hours with breaks excluded, 24 continuous hours of rest within 7 days, and 8 hours of rest right before duty. Change the limit, or choose block or warning, under 「Rules」.

## req | Entering day-off requests | 2
1. On the roster, select 「Enter requests」, choose a cell, then select the type.
@fig req
1) The deadline, and how many must-have days off each person may ask for.
2) Requests by person. You can also paste them from Excel.
**Mandatory day off** and annual leave are always respected. **Requested day off** are respected as far as possible.

## auto | Creating an auto draft | 3
1. Select 「Auto draft」.
@fig auto
1) Fill only empty cells, or plan everything again. For a new month, start with filling the empty cells.
2) What to put first, such as preferences or an even split.
2. Select 「Create draft」 and look at the result.
@fig result
1) Issues and shortages, before and after.
2) Requests that could not be met, and why.
3) If you are not happy with it, create another version or go back.
@tip Check **Fairness · Requests** to make sure night and weekend shifts are not falling on the same person.

## fix | Editing and publishing | 2
1. Choose a cell and select a code, or type it. Drag to choose several cells.
2. Keep editing until no red items are left in the checklist on the right.
@fig fix
1) Total, blocking and warning counts. You cannot publish while anything is **Blocked**.
2) Use 「Lock」 on cells that must not change.
3) When it is ready, publish it. You can then print it or send it to attendance.
@warn Labor rules can change, and your company's work rules come first. Before you start, check the numbers in the rules with your labor specialist.

## qa | Questions
?? A draft was created even though we are short of people.
It respects the rules and must-have days off, and leaves the gaps. Look at the numbers above each date, then add people or adjust requests.
?? I want to change it after publishing.
Select 「Unpublish」, make the change and publish again.
?? Can I use the extra pay figures for payroll?
They are estimates based on legal minimums and do not include company allowances. Use 「Payroll」 for real pay.
?? How do I choose several cells on a phone?
Turn on **range select by touch** and tap the cells one after another.
