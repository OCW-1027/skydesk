# Admin
page: adm
lead: This is where administrators look after accounts and sign-ins. Issue IDs to new employees, help people who have forgotten their password, and spot suspicious sign-ins.
who: Administrators
before: An account with the administrator role
goal: See the state of all accounts at a glance. | Issue IDs and reset passwords. | Find failed sign-ins and account changes.

## home | Checking the situation | 1
@fig home
1) Accounts, and how many people signed in today. **Not issued** means the person is on the staff list but has no ID yet.
2) Failed sign-ins in the last day. The color changes after five.
3) Shortcuts to common tasks.

## user | Issuing IDs and helping people | 3
1. Select 「Issue or edit accounts」.
@fig issue
1) Choose the name, department and job group.
2) The role. Most employees need **Input**. Give **View** to people who only read.
3) If you enter an airport, the person can edit only that airport's data. Leave it empty for all airports.
4) Select 「Issue ID」 to get the ID and a temporary password.
@warn The temporary password cannot be shown again once you close the window. Copy it and give it only to that person.
@tbl
Role|What it allows
Admin|All screens, settings and accounts
Input|Add and change data for the person's own work
View|Read only
### Someone forgot their password
Find the person in the list and select 「Reset password」. You get a new temporary password, and every device they were signed in on is signed out.
### Adding many people
You do not have to add them one by one. Register them from an Excel table in 「HR Management」 and their accounts are prepared at the same time.

## log | Reading the security log | 2
1. Select 「Security log」.
@fig log
1) Sign-ins, failures and account changes, newest first. Failures are red.
2) Which account was involved, and who acted.
3) To search by period or name, go to the full log here.
@tbl
If you see this|Do this
Repeated failures on one account|Ask the person whether it was them. If not, reset the password
A sign-in at an odd time|Check with the person and reset the password. Other devices are signed out too
Someone who has left trying to sign in|Make sure the account is closed

## etc | System and language | 1
**System** shows how much data is stored on this device, and the error log. Include the error log when you contact support so the cause can be found faster.
**Language** lets you add a language besides Korean and English. Download the text as a table, translate it, and upload it again.

## qa | Questions
?? I cannot see the Admin menu.
You need to sign in with an account that has the administrator role.
?? Can we have more than one administrator?
We recommend at least two. If one forgets their password, the other can help.
?? Can administrators see payroll?
No. Even administrators need separate permission for payroll. It is set in 「Access Control」.
?? Where do I post a maintenance notice?
Select 「Post a maintenance notice」 on the overview to go to the notice screen in 「Access Control」.
