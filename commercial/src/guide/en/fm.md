# Form Management
page: fm
lead: Create and edit the approval forms employees choose from. For each form, set the fields, the order of approval, and rules based on the amount.
who: Administrators, and form managers they appoint
before: Your current paper forms or files | Your company's rules on delegated authority | Departments that must give consent
goal: Create a new approval form. | Set the approval line and consent departments. | Change the approval level by amount. | Safely put away forms you no longer use.

## list | The list of forms | 2
@fig list
1) Create a **new form**.
2) View by category. The same categories appear on the New Request screen.
3) Change the order. Put the most used forms at the top.
4) One form, with its number of fields, approval levels, consent departments, amount rules and times used.
5) **Edit**, **Duplicate**, **Hidden** and **Delete**.
@tip If a similar form exists, 「Duplicate」 it and edit the copy. The original stays as it is.

## new | Creating a form | 5
As an example, let's make a travel expense claim.
### Basic details
1. Select 「New form」, then set the name and category.
@fig base
1) **Form name**. Choose one people will recognize at once.
2) **Category**. To add a new one, type it in the box on the right.
3) **Document layout**. Drafts, proposals and official notices have a fixed printed layout. For a simple request, choose 「None」.
4) **Security level**. With 「Approval line only」, only the people involved in the approval can see it.
5) **Default retention period**. Follow your company's rules for keeping documents.
### Fields
2. Use 「Add field」 to create what employees fill in. You can have up to 20.
@fig fields
1) **Field name**.
2) **Required**. The form cannot be submitted while it is empty.
3) Change the order or delete.
4) Choose the **type of field**.
5) For a **table**, set the columns. Number columns can show a **total**.
@tbl
Type|Use it for
Single line|Title, partner, place
Several lines|Reasons, explanations
Date|Travel date, payment date
Number|Amounts, headcount. Can be used for amount rules
Choice|Picking from set values
Editor|Text that needs headings, tables or pictures
Table|Several rows of details. The total can be used for amount rules
@warn Too many fields put people off. Ask only for what the approver really needs to see.

## line | Setting the approval line | 3
Approvers are chosen automatically when a request is made. The form follows the org chart instead of names, so there is nothing to fix when a department head changes.
@fig line
1) **Number of approval steps**. How many levels up, starting with the requester's department head.
2) **Default recipients** and **default CC**. Those who act on it, or need to know, once it is approved.
3) **Agreeing department**. Their heads check it before the final approval.
4) Whether a rejection at the consent stage rejects the whole document.
5) Whether the requester may change the approval line.
@tbl
Levels|Order
1|Department head
2|Department head → division head
3|Department head → division head → final approver (CEO)

## tier | Different levels by amount | 3
With an authority table, small amounts stop at the department head and large ones go up to the CEO.
1. Under **Amount field**, choose which amount to use. It appears only if there is a number field or a table with a total.
2. Use 「Add leg」 to create the ranges.
@fig tier
1) The **amount field**.
2) **Upper limit**. This row applies up to this amount. The last row covers everything above.
3) **Approval step** for this range.
4) **Additional agreeing department**. For example, ask Finance only when the amount is large.
@ok After saving, open the New Request screen and try different amounts. If the approval line changes, it works.
@warn When your authority rules change, every related form must be updated. Keep them in one category, such as 「Expense」, so that you do not miss any.

## def | Filling things in ahead | 2
@fig def
1) **Body template**. Sentences or tables placed here appear in every new request.
2) **Default approval line**. Set it only if the same people must always approve. Otherwise the org chart is used.
3) **Default recipients** and **Default CC**.
4) When you are done, select **Register**.
Employees can change what is filled in here. For anything they must not change, use the approval line rules above.

## care | Editing and putting away | 2
### Editing
Changes apply to new requests. Documents already submitted keep their original layout.
### Hiding and deleting
If a form has ever been used, use 「Hidden」 instead of deleting it. It disappears from the list, but old documents can still be read. 「Show again」 brings it back.
### Attachment limits and managers
@fig set
1) The largest size for one file, up to 20 MB.
2) How many files can be attached to one document.
3) **Form managers**. People who can create and edit forms without being administrators. Someone in general affairs or HR is a good choice.
The attachment limits also apply to boards, contracts and company rules.

## qa | Questions
?? The new form is not on the New Request screen.
Check that it is not hidden. If the screen was already open, refresh it.
?? I cannot create an authority table.
It needs an amount to use. Add a number field, or turn on the total for a number column in a table.
?? Can I edit the leave request form?
You can add fields. It is linked to attendance, so do not delete the leave type and date fields.
?? What if a department has no head?
It goes to the next head up in the org chart. It is best to complete the org chart first.
?? Can I make a form for one department only?
At the moment, forms are visible to everyone. Put the department in the name and use a separate category.
