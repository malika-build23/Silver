# Meeting Notes to Action Items

## Two-Member Team Implementation Plan (60 Minutes)

**Goal:** Build a working MVP that converts messy meeting notes into a
structured action-item table containing the task, owner, deadline, and
exact original sentence.

**Recommended stack:** Python, Streamlit, Gemini API (or another
available LLM API), `dateparser`, and Pandas.

------------------------------------------------------------------------

## 1. Task division at a glance

  -----------------------------------------------------------------------
  Area                    Member 1 --- AI &       Member 2 --- UI &
                          Backend                 Integration
  ----------------------- ----------------------- -----------------------
  Main responsibility     Extraction logic,       Streamlit interface,
                          prompt, date            results table, CSV
                          resolution, data        export, end-to-end
                          validation              testing

  Primary files           `extractor.py`,         `app.py`
                          `date_handler.py`       

  Shared file             Agree on the JSON/data  Use the agreed
                          contract before coding  contract; avoid
                                                  changing backend field
                                                  names

  Deliverable             Reliable structured     Usable app that accepts
                          task data               notes and
                                                  displays/downloads
                                                  results
  -----------------------------------------------------------------------

**Important:** Both members should agree on the data contract in the
first 3 minutes. Work in parallel after that.

------------------------------------------------------------------------

## 2. Member 1 --- AI extraction and backend

**Ownership:** Extract every actionable task from the notes and resolve
deadlines relative to the meeting date.

### Assigned tasks and time plan

  -----------------------------------------------------------------------
  Time                    Task                    Expected result
  ----------------------- ----------------------- -----------------------
  0--3 min                Agree on data contract  Shared field names and
                          with Member 2           function signature

  3--8 min                Create `extractor.py`;  Backend can call the
                          configure LLM client    model
                          and API key             

  8--18 min               Write extraction prompt Tasks, owners, deadline
                          and parse structured    text, original sentence
                          JSON                    

  18--28 min              Implement               Relative dates
                          `date_handler.py`       converted using meeting
                                                  date

  28--38 min              Handle edge cases and   Missing owner/deadline,
                          validate output         multiple tasks and
                                                  dates

  38--45 min              Test backend with       Stable backend ready
                          sample notes; give      for integration
                          Member 2 a working      
                          function                

  45--55 min              Pair with Member 2 to   End-to-end flow works
                          fix integration and     
                          extraction bugs         

  55--60 min              Final verification      Confirm expected tasks
                                                  and dates
  -----------------------------------------------------------------------

### Files to create

``` text
extractor.py
date_handler.py
```

### Required extraction fields

Each extracted task must have:

``` python
{
    "task": "Complete the landing page",
    "owner": "Rahul",
    "deadline_text": "Friday",
    "original_sentence": "Rahul will complete the landing page by Friday."
}
```

Use `None` when the owner or deadline is not explicitly stated.

### Extraction rules

1.  Extract every actionable task; do not include general discussion as
    a task.
2.  Never invent an owner. Use `None` if the owner is not explicitly
    identifiable.
3.  Split a sentence into separate tasks when it contains multiple
    actions.
4.  Match each deadline to the correct task when a sentence contains
    multiple dates.
5.  Preserve the exact source sentence for every extracted task.
6.  Do not invent deadlines. Use `None` when no deadline is stated.
7.  Ask the model for JSON and validate the response before passing it
    to the UI.

### Date-resolution rules

-   Use the meeting date supplied by the user as the reference date, not
    the computer's current date.
-   Resolve terms such as `tomorrow`, `today`, `Friday`, and
    `next Monday`.
-   Keep an explicit date as that date.
-   Return `Not specified` when no deadline was provided.
-   If a date cannot be confidently resolved, return `Could not resolve`
    rather than guessing.
-   Agree on weekday convention and document/test it. A bare weekday
    should resolve to the intended upcoming occurrence, not an arbitrary
    past date.

### Suggested function contract

Member 1 should expose this function for Member 2:

``` python
def extract_action_items(notes: str, meeting_date):
    # Return a list of dictionaries with:
    # task, owner, deadline, original_sentence
    pass
```

The function should return deadlines already resolved and formatted, for
example `04 Dec 2026`. If the team instead chooses to return raw
deadline text, tell Member 2 before integration and keep the contract
consistent.

### Member 1 acceptance checks

-   [ ] One task is extracted from a simple action sentence.
-   [ ] Missing owner becomes `None`.
-   [ ] Missing deadline becomes `None` / `Not specified`.
-   [ ] Two actions in one sentence become two task rows.
-   [ ] Two dates in one sentence are matched to the correct actions.
-   [ ] `tomorrow` and weekday deadlines use the meeting date.
-   [ ] Original sentence is preserved exactly.
-   [ ] Invalid or incomplete model output is handled without crashing.

------------------------------------------------------------------------

## 3. Member 2 --- Frontend, integration and output

**Ownership:** Build the Streamlit app, connect the backend, display
results, and make the demo usable.

### Assigned tasks and time plan

  -----------------------------------------------------------------------
  Time                    Task                    Expected result
  ----------------------- ----------------------- -----------------------
  0--3 min                Agree on data contract  Know the backend
                          with Member 1           function and returned
                                                  fields

  3--10 min               Create `app.py` and     App starts and accepts
                          basic Streamlit layout  input

  10--18 min              Add meeting-date picker User can enter both
                          and notes text area     inputs

  18--25 min              Add Extract button and  Button calls backend
                          connect Member 1's      
                          function                

  25--32 min              Display extracted       Required columns appear
                          results in a Pandas     
                          table                   

  32--38 min              Add CSV download and    User can export results
                          basic error messages    

  38--45 min              Prepare sample test     UI behavior verified
                          notes and test the UI   

  45--55 min              Integrate with Member   Full application works
                          1; jointly fix bugs     

  55--60 min              Polish and rehearse the Ready to present
                          demo                    
  -----------------------------------------------------------------------

### File to create

``` text
app.py
```

### Required interface

The app should contain:

1.  Title: **Meeting Notes to Action Items**
2.  A meeting-date input.
3.  A large text area for pasted meeting notes.
4.  An **Extract Action Items** button.
5.  A results table with these exact columns:
    -   Task
    -   Owner
    -   Deadline
    -   Original Sentence
6.  A count of extracted tasks.
7.  A CSV download button.
8.  Clear validation and error messages.

### UI behavior

-   Do not call the backend if the notes box is empty.
-   Show a loading indicator while extraction is running.
-   Display `Unassigned` when owner is `None`.
-   Display `Not specified` when deadline is missing.
-   Keep the original sentence visible in the table.
-   Show a friendly error if the API call or extraction fails.
-   Do not display fabricated or placeholder results as if they were
    extracted.

### Member 2 acceptance checks

-   [ ] App launches with `streamlit run app.py`.
-   [ ] Meeting date can be selected.
-   [ ] Notes can be pasted into the text area.
-   [ ] Extract button calls the real backend.
-   [ ] Results show all four required columns.
-   [ ] Missing values display clearly.
-   [ ] CSV download contains the displayed results.
-   [ ] Empty input and API errors are handled.

------------------------------------------------------------------------

## 4. Shared project setup

Create this structure:

``` text
meeting-action-extractor/
├── app.py
├── extractor.py
├── date_handler.py
├── requirements.txt
├── .env
└── .gitignore
```

Suggested dependencies:

``` text
streamlit
pandas
python-dotenv
dateparser
google-genai
```

Install:

``` bash
pip install -r requirements.txt
```

Example `.env`:

``` env
GEMINI_API_KEY=your_api_key_here
```

Add this to `.gitignore`:

``` text
.env
.venv/
__pycache__/
```

**API key safety:** Member 1 can configure the API client. Do not commit
`.env`, paste the key into shared source code, or expose it in the UI.

------------------------------------------------------------------------

## 5. Shared data contract --- agree before coding

Use one consistent format between the backend and frontend.

Recommended final row:

``` python
{
    "Task": "Complete the landing page",
    "Owner": "Rahul",
    "Deadline": "04 Dec 2026",
    "Original Sentence": "Rahul will complete the landing page by Friday."
}
```

Recommended backend interface:

``` python
from extractor import extract_action_items

items = extract_action_items(
    notes=notes,
    meeting_date=meeting_date
)
```

`items` should be a list of dictionaries using the four agreed column
names. If Member 1 returns different internal keys, Member 2 should map
them in one place rather than changing keys throughout the UI.

------------------------------------------------------------------------

## 6. Shared test data

**Meeting date:** 1 December 2026

**Input notes:**

``` text
Rahul will complete the landing page by Friday.
Priya should submit the report tomorrow.
The team must finalize the database schema by December 10.
Amit will submit the UI design by December 5 and complete testing by December 12.
Someone should update the documentation by Monday.
Rahul should review the deployment plan.
```

**Expected behavior:**

  Task                           Owner        Deadline
  ------------------------------ ------------ ---------------
  Complete the landing page      Rahul        04 Dec 2026
  Submit the report              Priya        02 Dec 2026
  Finalize the database schema   Unassigned   10 Dec 2026
  Submit the UI design           Amit         05 Dec 2026
  Complete testing               Amit         12 Dec 2026
  Update the documentation       Unassigned   07 Dec 2026
  Review the deployment plan     Rahul        Not specified

The original sentence for both Amit tasks should be the complete
sentence containing both actions and dates. The documentation task has
no explicitly named owner, so it must be unassigned. The final task has
no deadline, so it must remain `Not specified`.

------------------------------------------------------------------------

## 7. Integration checkpoints

### At minute 3

Both members confirm: - Function name: `extract_action_items` - Input:
notes and meeting date - Output: list of dictionaries - Agreed output
keys

### At minute 25

-   Member 1 has a basic extraction function.
-   Member 2 has the Streamlit input screen.

### At minute 38

-   Member 1 has date handling and edge-case logic.
-   Member 2 has results table and CSV export.

### At minute 45

Connect the real backend to the UI. Stop adding optional features.

### At minute 55

Run the complete sample test and fix only critical issues.

------------------------------------------------------------------------

## 8. Final 60-minute priority list

  -----------------------------------------------------------------------
  Priority                Feature                 Owner
  ----------------------- ----------------------- -----------------------
  P0                      Extract every task      Member 1

  P0                      Identify owner or mark  Member 1
                          unassigned              

  P0                      Handle multiple actions Member 1
                          and dates               

  P0                      Resolve relative        Member 1
                          deadlines from meeting  
                          date                    

  P0                      Preserve original       Member 1
                          sentence                

  P0                      Meeting date and notes  Member 2
                          input                   

  P0                      Connect backend and     Member 2
                          display results         

  P1                      CSV download            Member 2

  P1                      Error handling and      Both
                          final test              

  P2                      Styling, animations,    Skip for this 60-minute
                          database, login         MVP
  -----------------------------------------------------------------------

**Definition of done:** A user can enter a meeting date and messy
meeting notes, click Extract, and receive a table containing every
identified task, its explicitly stated owner or `Unassigned`, its
resolved deadline or `Not specified`, and the exact original sentence.
The user can download the table as CSV.

**Time-boxing rule:** If LLM API setup takes too long, use a working API
key/provider already available to either member. Do not spend the entire
hour configuring accounts. Prioritize a real end-to-end extraction flow
over extra features.
