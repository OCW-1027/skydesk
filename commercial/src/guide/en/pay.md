# Payroll
page: pay
lead: Calculate monthly pay, have a second person finalize it, and release pay slips. Employees in Korea are paid in won and those in Japan in yen, each under that country's rules.
who: People with payroll permission. Finalizing and releasing needs manage permission. Your own pay slip is in 「My Profile」.
before: Attendance closed for the month | Pay settings for new employees | One-time additions and deductions for the month
goal: Register base pay and allowances. | Calculate a month and adjust individuals. | Finalize and release with a second person's check. | Make a correction if you find a mistake later.

## home | The order of work | 2
@fig home
1) **Payroll runs**. One calculation for each month.
2) **Pay settings**. Base pay and allowances for each employee.
3) The steps you follow every month.
4) **My payroll scope**. The employees you can see and what you can do.
5) One run, with the number of people, total pay, and who prepared and finalized it.
@tbl
Step|What|Who
1|Close attendance|Company-wide attendance manager
2|Create a new run|Payroll staff
3|Calculate and adjust|Payroll staff
4|Request finalization|Payroll staff
5|Finalize|A different payroll manager
6|Release pay slips|Payroll manager

## base | Registering pay settings | 4
Every employee needs settings before pay can be calculated. You only need to register new employees and those whose salary changed.
1. Find the employee under 「Pay settings」.
@fig base
1) **Effective month**. The new amounts apply from this month. You cannot choose a month that is already final.
2) **Base pay** per month.
3) **Work country**. Decides the rules and currency.
4) One **allowance**. Enter its name and amount.
5) **Ordinary wage**. When on, it counts toward overtime, night and holiday pay.
6) For an untaxed allowance, choose its type. Anything over the limit is taxed.
7) Common allowances you can add with one click.
2. Enter the number of dependents and children. This affects income tax.
3. Check the estimate below and save.
@fig prev
1) Expected net pay for a month without overtime. Make sure it matches what was agreed.
### Registering many people
Download the template under 「Bulk register」, fill it in and upload it. People are matched by name and department, so add the employee number if two share a name. Rows with errors show the reason.
@warn Choosing the wrong ordinary wage or untaxed setting changes both allowances and tax. If you are not sure, ask a labor or tax adviser first.

## mk | Closing attendance and creating a run | 2
### Checking that attendance is closed
@fig close
1) The month to calculate.
2) **Attendance close**. Only a company-wide attendance manager can do this. See each department's progress in 「Attendance」.
3) **Reopen**. Only before finalization is requested.
4) Months closed so far.
### Creating a run
@fig new
1) **Type**. Usually 「Regular payroll」.
2) **Pay month**. Only months with closed attendance.
3) **Remarks**.
4) Select **Create run**.
@tbl
Type|When to create it
Regular payroll|Every month
Correction|To add or deduct something for a month that is already final
Bonus|When paying a bonus. Create Korea and Japan separately
Year-end tax (Japan)|In December, to settle tax for employees in Japan

## calc | Calculating and checking | 4
1. Select 「Calculate」. Everyone employed with pay settings is included.
@fig run
1) The current stage.
2) Number of people, total pay and total net pay. Won and yen are added separately.
3) **Calculate**. Select it again if settings or attendance change. Individual adjustments are kept.
4) **Request finalization**. When you have finished checking.
5) Choose a division or department to check in parts.
6) Totals by division. Start with those that differ most from last month.
### Changing one person's amount
2. Select a name to open the details.
@fig slip
1) **Earnings**. Base pay, allowances and overtime.
2) **Deductions**. Insurance and tax.
3) **Net pay**. What the employee receives.
4) **Additional pay** for this month only, such as an award.
5) **Additional deduction** for this month only.
6) **Remarks**. The reason. It is shown on the pay slip.
3. Select 「Save and recalculate」 at the bottom.
@ok The name in the list is marked 「Adjustment」.
@tip Before you request finalization, check those who joined or left this month, are on leave, had a salary change, or worked a lot of overtime.

## ok | Finalizing and releasing | 3
If one person does everything, mistakes are easy to miss. That is why someone other than the requester must finalize.
1. Payroll staff select 「Request finalization」.
2. Another payroll manager opens the run and checks it.
@fig ok
1) Check the number of people and totals.
2) **Confirm** if it is correct. If not, send it back with 「Return to draft」.
3) **Cancel run**. To start again from the beginning.
3. Release the pay slips on payday.
@fig open
1) **Release payslips**. Employees can see them in 「My Profile」 right away.
@warn Once final, amounts cannot be changed and the run cannot be deleted. Create a correction run instead.
### If you find a mistake afterwards
Under 「New run」, choose 「Correction」 and the month. Use 「Add participants」 to choose employees, and enter only the difference. If tax changes, enter it in the tax adjustment field. Finalize and release it in the same way.

## cfg | Settings and overseas allowance | 3
### Company allowance rules
@fig cfg
1) Overtime rates, untaxed limits and flight allowance rates. The default and the legal minimum are shown below each field.
2) **Reset to default**.
3) **Save payroll settings**. Applies from the next calculation.
Social insurance rates and tax tables are set by law, so they are read only. The rules for employees in Japan are further down.
### Overseas stay allowance for crew (per diem)
@fig pd
1) Switch between monthly details, rates by city, and rules.
2) The month to calculate.
3) **Calculate**. Hours away are counted from the published crew schedule and actual flight times.
4) Number of people and total. If you see 「No rate」, add that city to the rates first.
Once final, it goes into payroll as 「Overseas stay allowance」. Finalize it before you calculate payroll.

## jp | Employees in Japan | 3
For employees working in Japan, set the country of work to 「Japan (JPY)」. Fields appear for commuting allowance, resident tax, dependents and nursing care insurance.
@tbl
Task|When|Where
Yearly standard pay review|After payroll for April to June is final. Applies from September|「Japan standard pay」
Update resident tax|When the notice arrives from the municipality|「Pay settings」
Bonus|When paying summer and winter bonuses|「New run」, then 「Japan bonus」
Year-end tax adjustment|With December payroll|「New run」, then 「Japan year-end tax」
Employees can submit their year-end declaration themselves in 「My Profile」. It then shows as submitted in the payroll list.
@warn This screen calculates the amounts. Filings to the pension office and tax office are separate. Have a labor and social security attorney and a tax accountant check before you pay.

## qa | Questions
?? Someone is missing from the calculation.
They have no pay settings, or were not employed that month. Add the settings and calculate again.
?? I cannot see the finalize button.
It is hidden from the person who made the request. Another person with manage permission for payroll must do it.
?? We want to change who handles payroll.
An administrator changes it under payroll in 「Access Control」. It must also be approved by a payroll manager.
?? I cannot save new pay settings for this month.
This month's payroll has already been sent for finalization or is final. Pay the difference with a correction, and apply the new settings from next month.
?? Can it create a bank transfer file?
Not at the moment. Check each employee's net pay and enter it in your bank's program.
