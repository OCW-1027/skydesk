# Access Control
page: acl
lead: This screen decides what each employee can see and do. You can also check who did what and when, post maintenance notices, and download all company data at once.
who: Administrators
before: Who handles each area of work, and for which departments | To change payroll access: another payroll manager who can approve it
goal: Give departments and employees the right permissions. | Check what access an employee has, and why. | Show each department only the menus it needs. | Find out who carried out an important action.

## rule | How permissions work | 3
Permissions are set separately for each system. Someone who can see payroll cannot automatically see contracts.
### What a person can do: the level
@tbl
Level|What it allows
None|No data is shown, even if the menu is there
Self|Only the person's own data
View|Data within the chosen scope
Edit|Add and change data
Manage|Finalize and change settings
### Whose data it covers: the scope
@tbl
Scope|Data shown
Own department|The same department
Own division|Every department in the same division
Selected departments|Only the departments you choose
Company-wide|The whole company
### When permissions overlap
The default for all employees and anything given to a division, department or person are added together, and the **widest one** applies. For example, if a department has 「View」 and one member has 「Edit」, that person can edit.
Two things never need to be granted.
1. In HR, attendance, payroll, training and crew schedule, all employees can see their own data.
2. Department heads can see their department's HR records, attendance, training and crew schedule.
@tip When a department head changes, just update the head in the org chart. The new head gets the access and the previous head loses it automatically.

## give | Giving permission | 4
1. Choose a system on the left.
@fig sys
1) The system name. The number shows how many permissions have been added.
2) **Default for all employees**. Applies equally to everyone. You can go up to View.
3) **Additional permissions**. Given to divisions, departments or individuals.
4) Use these buttons to add a new permission.
5) **Preview**. How many people in each division have which level under the current settings.
2. Select 「Add division」, 「Add department」 or 「Add person」. The picture below shows a division.
@fig dlg
1) **Target**. You can choose several at once.
2) **Level**.
3) **Scope**. If you choose 「Selected departments」, a list of departments appears below.
4) Select **Add** and it takes effect at once.
@ok A new row appears in the additional permissions table and the preview bars change.
@tip Give permission to departments rather than people wherever you can. When someone moves, their access changes with them, and nobody keeps access they no longer need.
### Payroll access takes two people
Payroll permission can only be given to individuals, not departments. It does not take effect straight away. A request goes to another payroll manager, who must approve it under 「Payroll permissions awaiting approval」.
@warn With only one payroll manager, nobody can approve while that person is away. Appoint at least two.

## user | Checking one employee's access | 2
Use this when someone says a screen is missing, or when you want to know why a person can see certain data.
@fig user
1) Find an employee by name or department.
2) **Effective permission**. The result once every permission is taken into account.
3) **Basis**. Where it comes from, such as being a department head or a permission given to that person.
4) **Add person**. Give a permission right here.

## menu | Choosing menus for each department | 3
Too many unused menus make things hard to find. You can show each department only what it needs.
@fig mods
1) Choose the whole company, a division or a department.
2) Turn on **Set separately for this department** to make changes. When it is off, the division or company setting applies.
3) Select a menu to turn it on or off. Blue menus are shown.
4) Turn a whole group on or off.
5) **Save**. Employees' screens change within two minutes.
@warn Hiding a menu keeps the screen simple. It does not protect data. To stop someone from seeing data, change the permissions described above.
Home, Garrula and My Profile are always shown, and administrators see every menu. Employees still receive approval requests and alerts for hidden menus.

## log | Searching the audit log | 2
Important actions such as sign-ins, permission changes, payroll finalization, downloads and approvals are all recorded. Nobody can edit or delete these records, not even an administrator.
@fig aud
1) Narrow the list by type of work.
2) Search by period, name or target, then select **View**.
3) Each row shows when, who, what and to whom.
4) Download the records shown as a file that opens in Excel.
Payroll records appear only for people who can see payroll for the whole company.

## ops | Maintenance notices and data export | 3
### Announcing maintenance or an outage
@fig ntc
1) Choose the **kind**. The color changes with it.
2) Always put the date and time in the **title**.
3) Say what will be unavailable.
4) **Period**. The notice comes down by itself after the end time.
5) Select **Post** to show a band at the top of everyone's screen, including the sign-in screen.
@fig band
1) This is what employees see.
### Issue an access code to a prospect
This site opens only for signed-in staff and for people who enter an access code. To show the screens to a prospect, issue a code under **Access codes** in Operations. The code goes in the 「Access code」 field at the bottom of the sign-in screen and opens a demo with a fictional airline. Nothing entered in the demo is saved.
- Enter the company, the system and how long the code is valid (1 to 90 days), then select **Issue**. The code and a notice appear.
- Copy the notice in Korean, Japanese or English. The code is shown only on that screen.
- **Turn off** closes the site within a minute, including on devices that already entered. The list shows how often and when each code was used.
- Access ends when the visitor ends the demo or closes the browser, and after 12 hours even if it stays open. The same code can be entered again while it is valid.
@tip Issue a separate code for each company, so you can turn off only the one you no longer need.
### Downloading all company data
Use this to keep a separate copy or to move to another system.
@fig exp
1) **Download CSV**. Everything in a single file.
2) Download each table separately.
Passwords, one-to-one messages, posts in private channels and the contents of attachments are not included. The audit log records who downloaded the data.
@warn The file contains employees' personal information. Keep it somewhere secure and delete it when you have finished.

## qa | Questions
?? I gave someone permission, but the menu is still missing.
Check under 「Menus by department」 that the menu is not turned off. Both the permission and the menu are needed. The screen updates within two minutes, or at once if the page is refreshed.
?? I want to remove access for just one person.
A permission given to a department cannot be removed for one member. Delete the department permission and give it to the individuals who need it.
?? What happens to the permissions of someone who has left?
When you register a leaving record in HR Management, the account closes automatically on the leaving date. Department permissions need no action. Delete only what was given to that person individually.
?? A message says that no payroll manager would be left.
Changes that would leave nobody in charge of payroll are blocked. Appoint another payroll manager first.
