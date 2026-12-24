# Contracts
page: ct
lead: Write, sign and store contracts with business partners, employment contracts, and records of your company seals, all in one place. Nothing needs to be printed.
who: All employees can write and sign contracts, except view-only accounts. Employee documents and seals are shown only to people with permission.
before: The other party's company name and contact | The agreed amount and term, and the contract file or text
goal: Review and sign a contract sent to you. | Register a contract and set who reviews and signs it. | Collect signatures from partners who have no account. | Send employment contracts or pledges to many employees at once. | Keep a register of seal use.

## home | A look around | 2
Open **Groupware**, then **Contracts**. Choose a list on the left and a contract on the right. On a phone, the menu is at the top.
@fig home
1) **To process**. Contracts waiting for you. A number means someone is waiting.
2) **My contracts**. The ones you wrote, including drafts.
3) **Contract register**. Every company contract you have permission to see.
4) **Expiring soon**. Contracts that end within 90 days.
5) **Business partners**. Details of the companies you work with.
6) One contract, with its status, number, other party, amount and term.
「Shared with me」 lists contracts written by others where you are a reviewer, signer or on copy.
@tbl
Status|Meaning
Draft|Not sent yet. You can edit or delete it
In progress|Being reviewed and signed in order
Signed|Everyone has signed
Rejected|Someone returned it with a reason
Void|Stopped by the author or a contract manager

## sign | Signing a contract you received | 4
1. Open the contract under 「To process」.
@fig doc
1) What you can do. Depending on your turn, it is to sign, to mark as reviewed, or to confirm reading.
2) Other party, amount and term. First check that they match what was agreed.
3) **Processing order**. Who has acted, when, and whose turn it is now.
4) **Content fingerprint**. A value that proves the contents have not changed since sending.
5) The contract text. Any attachments are at the bottom.
2. Read the text and attachments to the end, then select the button to sign.
@fig pad
1) Sign with a mouse or finger.
2) **Apply** adds the signature.
Instead of drawing, you can use your typed name, a stamp or an image. You can also keep the signature for next time.
3. Check the signature and enter your password.
@fig pw
1) The signature that goes on the contract.
2) **Change signature** if you are not happy with it.
3) **Password**. Confirms that it is you. If you use a company account, you sign in with it once more.
4) **Finish**. The contract moves on to the next person at once.
@ok A message confirms your signature, and the contract leaves 「To process」.
### If something needs changing
Select 「Reject」 and say what to correct. A reason is required. When the author sends it again, it starts from the first person.
@warn You cannot cancel your own signature. If you signed by mistake, tell the author right away.

## new | Registering a contract | 5
1. Select 「Register contract」.
@fig new
1) **Contract name**. Up to 80 characters. Make the subject clear, such as "January route leaflet production".
2) **Type**. Sale, services, supply, lease, non-disclosure, partnership, agency or other.
3) 「Choose partner」. Picking a registered partner keeps their contract history together. You can also type a name.
4) **Amount**. In won, yen, US dollars, euros or yuan. Leave it empty if there is none.
5) **Start**.
6) **End**. Needed for expiry alerts.
7) **Notice period**. How many days before the end notice must be given. Expiry alerts come that much earlier.
8) **Auto-renew**. Turn it on if the contract continues unless someone gives notice.
2. Set the processing order, as explained below.
3. Enter the text or attach a contract file. You need at least one of them to send it.
4. Save it to 「Drafts」.
@tip For contracts you use often, start from 「Contract templates」 and the text is already filled in.
### Setting the processing order
@fig steps
1) The people involved. It goes from top to bottom.
2) What each person does. See the table below.
3) Move one step up.
4) **Add step**. Someone in your company.
5) **Add external signer**. Someone outside. The name is required, and company and email are helpful. You can add up to 4.
6) When this is on, signers in a row can sign at the same time without waiting.
@tbl
Task|Use it for
Review|People who check the contents, such as legal or finance
Sign|People whose name goes on the contract
Read|People who only need to confirm they have read it
External signature|People without an account, such as partners
There can be up to 12 steps, and each person can appear once. At least one step must be a signature.
### Collecting documents from the other party
When you add an external signer, 「Documents to collect」 appears. Choose what you need, such as a business registration or bank account copy, or type a name. You can ask for up to 8. The other party uploads them as PDF, JPG or PNG when signing. If a document marked 「Required」 is missing, they cannot sign.

## send | Sending and tracking | 3
@fig draft
1) **Edit**. Change anything before you send it.
2) **Send**. The first person is notified.
3) **Delete**. Only for contracts that were never sent.
1. Read it through once more and select 「Send」.
2. Confirm in the window.
@ok It gets a contract number (such as CT-2026-0001) and changes to 「In progress」.
@warn You cannot edit a contract after sending. To change it, use 「Void contract」 and then 「Rewrite」. It becomes version 2, version 3 and so on, and earlier records are kept.
### If it is stuck
Look for the person marked 「Processing」 in the 「Processing order」 and contact them. If they have left the company, void the contract and rewrite it with someone else.
The author and contract managers can see who opened and signed it, and when, in the 「Processing record」 below.

## ext | Getting a partner's signature | 4
The other party needs no account, just a link and a verification code. It works on a phone too.
1. When it is the external signer's turn, open the contract and select 「Issue signing link」.
@fig issue
1) **Valid for**. From 1 to 30 days. It starts at 7.
2) **OK** creates the link.
2. Give the link and the code to the other party.
@fig link
1) **Signing link**. Send it by email.
2) **Verification code**. Tell them separately by phone or text message.
3) Choose Korean, English or Japanese for the message.
4) A message you can paste. The code is left out on purpose.
@warn Do not put the link and the code in the same email. If it goes to the wrong address, someone else could sign.
### If you closed the window
The code cannot be shown again. Select 「Reissue signing link」. The old link and code stop working.
### If they enter the wrong code
After five wrong tries, that link no longer works. Issue a new one. If you sent a link to the wrong person, select 「Revoke link」 to block it at once.

## done | Completed copies and expiry | 3
### Saving the completed copy
1. Open a signed contract and select the button for the completed copy.
@fig print
1) Choose the language of the signature certificate.
2) **Print / Save as PDF**. In the print window, choose to save as PDF.
The contract and the certificate come out as one document. Attachments are not included, so send them separately.
@tip 「Compare hash」 checks that the contents are exactly the same as when they were sent. It is useful evidence in an audit or dispute.
### Never missing an expiry date
@fig exp
1) Contracts ending soon, closest date first.
2) The end date.
The author is notified 30 days before, 7 days before and on the day notice must be given. If there is no notice period, the end date is used. If the author has left, a contract manager is notified instead.
If a contract ends early, use 「Close contract」 to record the date and reason. The alerts then stop.

## pt | Partners and templates | 3
### Partners
@fig pt
1) **Add partner**. Company name, registration number, representative, contact and phone.
2) One partner. Select it to see the details and past contracts.
3) **New contract**. Starts with the other party filled in.
### Contract templates
@fig otpl
1) **Add template**. Turn your own contracts into templates.
2) **Preview**. Read the text.
3) **Use**. Fill in the blanks and the contract is ready.
Anything in braces, such as {amount}, becomes a blank to fill in.
@warn The templates included are examples. Ask your legal team to check them before real use.

## emp | Sending documents to employees | 5
Send employment contracts, salary agreements, confidentiality pledges and privacy consents to many employees at once. The menu is shown only to people with manage permission for E-HR. Documents that include pay also need payroll permission.
1. Select 「Send a document」 and choose a template.
@fig emp1
1) Which of the four steps you are on.
2) The templates. A label such as 「Includes pay」 or 「Official seal」 means it needs some preparation.
2. Choose the employees.
@fig emp2
1) Search by name, department or employee number.
2) Select a department to narrow the list.
3) When this is on, people who already received this document are left out, so nobody gets it twice.
4) One employee. 「By link」 means they have no account and will sign with a link.
5) **Next**. Shows how many are selected. You can send to up to 300 at a time.
3. Check what goes into the document.
@fig emp3
1) Values in E-HR, such as name, department and joining date, are filled in. What you type here goes to everyone whose value is empty.
2) **Edit**. Use a different value for one person.
3) **Preview**. See exactly what that employee will receive.
4) You can send once everyone is 「Ready」.
4. Send, and keep the screen open until it says everything has been sent.
### Tracking signatures
@fig stat
1) Total, not signed, signed, declined and void. Select one to filter.
2) Select everyone who has not signed yet.
3) **Send reminder**. Sends another alert to the people selected. Anyone notified in the last 12 hours is skipped.
4) One document. Select it to see the contents and signature.
@tip Employees open the document from 「To process」 or the alert and sign it as described in "Signing a contract you received".

## seal | Managing company seals | 4
### Seal register
A list of the seals your company owns.
@fig seal
1) **Register seal**. Choose the type, then enter where it is kept and who is responsible.
2) The seal's impression. A seal marked 「For e-documents」 is added automatically to documents the company also signs, such as employment contracts.
3) Type, person responsible, where it is kept, and how often it has been used.
4) **Retire**. For seals no longer in use. Past records stay as they are.
### Seal use register
@fig use
1) Search by document, receiver, applicant or number.
2) **CSV**. Saves a file that opens in Excel. Print, next to it, prints the register.
3) **Add manually**. Record a document stamped urgently without approval. A reason is required.
4) One record. Numbers are given in order and records cannot be deleted. If one is wrong, use 「Cancel」 and give a reason.
@tbl
How it was stamped|How it is recorded
Electronic document|Automatically when it is sent
Paper document with approval|Select 「Record stamp」 under 「Requests to stamp」
Paper document without approval|Use 「Add manually」
Employees who need a seal on paper submit a 「Seal use request」 from **Groupware**, **New Request**. Once approved, it appears here under 「Requests to stamp」.

## qa | Questions
?? Is an electronic signature as valid as paper?
The signer, time, method of identification and content fingerprint are all kept so that they can be checked later. Some contracts may require paper or a notary by law, so ask your legal team first about important ones.
?? I cannot see another department's contracts in the register.
What you see depends on your permission. Ask an administrator for contract access if you need it.
?? I want to delete a contract I sent.
It has to stay on record, so it cannot be deleted. Stop it with 「Void contract」 and give a reason.
?? How many files can I attach?
Up to 20 per contract. You cannot add or remove files after sending.
?? Do I need a new contract after an automatic renewal?
Not if only the term is extended. If the amount or conditions change, register a new contract.
?? If we replace our company seal, do old documents change?
No. Documents already sent keep the seal used at the time.
