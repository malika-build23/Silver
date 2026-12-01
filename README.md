# Silver – AI Development Prompts & Debugging Log

This document contains the AI prompts used or prepared during the development of **Silver – Meeting Notes to Action Items** with Antigravity AI.

It documents the AI-assisted development workflow, including project planning, backend implementation, AI-based task extraction, deadline intelligence, frontend integration, debugging, and testing.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Development Workflow](#2-development-workflow)
3. [AI Development Prompts](#3-ai-development-prompts)
   - [Prompt 1: Project Planning & System Architecture](#prompt-1-project-planning--system-architecture)
   - [Prompt 2: Backend Development & AI Extraction](#prompt-2-backend-development--ai-extraction)
   - [Prompt 3: Deadline Intelligence & Date Resolver](#prompt-3-deadline-intelligence--date-resolver)
   - [Prompt 4: Frontend Development & Integration](#prompt-4-frontend-development-integration--testing)
   - [Prompt 5: Vite Dependency Error](#prompt-5-frontend-dependency-error--vite-react-plugin)
   - [Prompt 6: Complete Project Audit](#prompt-6-complete-project-audit--evaluation-preparation)
   - [Prompt 7: Date Resolver Test Verification](#prompt-7-date-resolver-test-verification)
4. [Development Phase Summary](#4-development-phase-summary)
5. [Debugging Log](#5-debugging-log)
6. [Testing Strategy](#6-testing-strategy)

---

## 1. Project Overview

**Silver** is an AI-powered application that converts unstructured meeting notes into structured action items.

The application extracts:

- **Task:** The action that needs to be completed.
- **Owner:** The person responsible for the task.
- **Deadline:** The date by which the task should be completed.
- **Original Sentence:** The exact sentence from which the task was extracted.

### Key Challenges

- Extracting multiple tasks from unstructured notes.
- Identifying task owners when explicitly mentioned.
- Handling missing owners and deadlines.
- Resolving relative dates such as `tomorrow`, `by Friday`, and `next Monday`.
- Handling multiple dates in a single sentence.
- Identifying ambiguous or unresolvable deadline expressions.
- Preserving the original context of each action item.

### Core Technical Approach

The system separates two major responsibilities:

1. **LLM-based semantic extraction:** Understands meeting notes and identifies tasks, owners, and deadline expressions.
2. **Deterministic date resolution:** Processes deadline expressions using the meeting date as the reference point.

This separation makes date calculations more predictable and independently testable.

---

## 2. Development Workflow

The development process was organized into four major phases.

| Phase | Development Area | Main Objective |
|---|---|---|
| Phase 1 | Planning & Architecture | Define requirements and system design |
| Phase 2 | Backend & AI Extraction | Extract structured action items |
| Phase 3 | Deadline Intelligence | Resolve and validate deadlines |
| Phase 4 | Frontend & Integration | Build the interface and connect the system |

The prompts below represent the development instructions and debugging workflow prepared for Antigravity AI.

---

## 3. AI Development Prompts

### Prompt 1: Project Planning & System Architecture

**Purpose:** Analyse the requirements and design the complete application before implementation.

```text
I want to build a project called Silver – Meeting Notes to Action Items.

The application should accept unstructured meeting notes and extract every actionable task with:

1. Task description
2. Assigned owner
3. Deadline
4. Exact original sentence from which the task was extracted

The system must handle:
- Multiple tasks in the same paragraph.
- Tasks with no specified owner.
- Tasks with no specified deadline.
- Multiple dates in one sentence.
- Relative deadlines such as tomorrow, by Friday, and next Monday.
- Ambiguous or uncertain date expressions.

Use an architecture that separates LLM-based semantic extraction from deterministic date resolution.

Before writing any code, analyse the complete requirements and provide:

1. System architecture.
2. Technology stack.
3. Frontend and backend structure.
4. Data flow.
5. API endpoints and contracts.
6. Data schemas.
7. AI extraction strategy.
8. Date-resolution strategy.
9. Edge cases and validation.
10. Testing strategy.
11. A development roadmap divided into four phases.

Do not write or modify any code in this phase.

Wait for my approval before starting implementation.
```

### Prompt 2: Backend Development & AI Extraction

**Purpose:** Implement backend functionality and LLM-based information extraction.

```text
Implement Phase 2 of Silver: Backend Development and AI-Based Extraction.

First inspect the existing project structure and understand the architecture approved in Phase 1.

Requirements:

1. Set up the backend using the selected Node.js and Express.js architecture.
2. Create the required REST API endpoints.
3. Accept meeting notes and the meeting date as input.
4. Integrate the selected LLM for natural-language understanding.
5. Extract every actionable task from the meeting notes.
6. Identify the task owner whenever explicitly mentioned.
7. Extract the original deadline expression.
8. Preserve the exact original sentence associated with each task.
9. Handle missing owners and missing deadlines without inventing information.
10. Return structured JSON.

Ensure that the implementation is modular, maintainable, and consistent with the approved architecture.

Do not unnecessarily rewrite existing files or introduce unrelated features.

Test the backend endpoints and report what has been implemented and verified.
```

### Prompt 3: Deadline Intelligence & Date Resolver

**Purpose:** Implement reliable deadline resolution using the meeting date as the reference.

```text
Implement Phase 3 of Silver: Deadline Intelligence and Validation.

The date resolver must interpret deadline expressions using the meeting date provided by the user, not the computer's current system date.

It must handle:

1. Explicit dates.
2. Today and tomorrow.
3. By Friday and by Monday.
4. Next Monday and next Friday.
5. In three days and in two weeks.
6. Day after tomorrow.
7. End of day.
8. Business-day expressions.
9. Month and year boundaries.
10. Leap years.
11. End of month and end of year.
12. Ordinal dates such as the 20th and 2nd.

Important requirements:

- Never silently guess an ambiguous date.
- Preserve the original deadline expression.
- Identify deadlines that are not specified.
- Flag ambiguous or unresolvable expressions for review.
- Identify deadlines that are already in the past relative to the meeting date.
- Do not fall back to the system date when the meeting date is missing or invalid for relative expressions.
- Explicit absolute dates should still be resolvable when possible.

Create a separate, reusable date resolver module.

Add comprehensive automated unit tests covering valid dates, invalid dates, missing deadlines, ambiguous expressions, leap years, year transitions, and relative dates.

Preserve the existing project architecture and avoid unnecessary code changes.
```

### Prompt 4: Frontend Development, Integration & Testing

**Purpose:** Develop the React interface and integrate it with the backend.

```text
Implement Phase 4 of Silver: Frontend Development, Integration and Testing.

First inspect the existing frontend and backend code.

Requirements:

1. Build the frontend using React.
2. Create an interface where users can enter unstructured meeting notes.
3. Provide a meeting-date selection field.
4. Connect the frontend to the existing backend REST APIs.
5. Display the extracted action items in a structured format.
6. Show the task description, owner, deadline, and original sentence.
7. Clearly distinguish missing and ambiguous deadlines.
8. Add appropriate loading states.
9. Handle API errors and invalid inputs.
10. Ensure the frontend and backend communicate correctly.

Testing requirements:

- Test the complete user workflow.
- Verify API integration.
- Verify that multiple tasks are displayed correctly.
- Verify missing-owner and missing-deadline cases.
- Verify ambiguous date handling.
- Check the browser console for errors.
- Check the backend logs for errors.

Do not introduce unnecessary features or rewrite working components.

At the end, provide a summary of implemented features, files changed, test results, and remaining issues.
```

### Prompt 5: Frontend Dependency Error – Vite React Plugin

**Purpose:** Diagnose and resolve the missing Vite React plugin encountered while starting the frontend.

#### Error Encountered

Command executed:

```powershell
cd frontend
npm run dev
```

Terminal output:

```text
[UNRESOLVED_IMPORT]
Could not resolve '@vitejs/plugin-react' in vite.config.js

Error [ERR_MODULE_NOT_FOUND]:
Cannot find package '@vitejs/plugin-react'
```

#### Debugging Prompt

```text
I encountered an error while starting the Silver frontend.

I ran:

cd frontend
npm run dev

The terminal returned:

[UNRESOLVED_IMPORT]
Could not resolve '@vitejs/plugin-react' in vite.config.js

Error [ERR_MODULE_NOT_FOUND]:
Cannot find package '@vitejs/plugin-react'

Please investigate and fix this issue.

Requirements:

1. Inspect the frontend package.json.
2. Inspect vite.config.js.
3. Check whether @vitejs/plugin-react is missing from the frontend dependencies.
4. Install the correct compatible development dependency if required.
5. Verify that the Vite configuration imports and registers the React plugin correctly.
6. Preserve all existing Vite configuration and other plugins.
7. Check for dependency or version conflicts.
8. Verify that npm install completes successfully.
9. Run npm ls @vitejs/plugin-react.
10. Run npm run dev and verify that the frontend starts.

Do not blindly upgrade all dependencies.
Do not use npm audit fix --force without investigating the consequences.
Do not rewrite the entire frontend configuration.

Explain the root cause, the changes made, and how the issue was resolved.
```

#### Suggested Troubleshooting Commands

Run these commands inside the frontend directory:

```powershell
cd frontend

npm install

npm install -D @vitejs/plugin-react

npm ls @vitejs/plugin-react

npm run dev
```

#### Expected Vite Configuration

```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
```

**Important:** Preserve any additional existing Vite configuration and plugins. The configuration above is a basic example, not a replacement for project-specific settings.

**Verification:** The dependency installation and development server startup must be checked after applying the fix. Do not mark the issue as resolved until the frontend starts successfully.

### Prompt 6: Complete Project Audit & Evaluation Preparation

**Purpose:** Inspect the complete codebase and prepare accurate technical documentation for project evaluation.

```text
Perform a complete audit of my Silver – Meeting Notes to Action Items project.

Do not modify any files.

Inspect:

1. Complete frontend structure.
2. Complete backend structure.
3. API endpoints and communication.
4. LLM integration and prompt engineering.
5. Task, owner, and deadline extraction.
6. Date resolver implementation.
7. Unit tests and their coverage.
8. Frontend components and state management.
9. Backend validation and error handling.
10. Frontend-backend integration.
11. Package dependencies and configuration.
12. Git commit history and available contribution information.

Prepare documentation divided into four development phases:

Phase 1: Requirement Analysis and System Architecture.
Phase 2: Backend Development and AI-Based Extraction.
Phase 3: Deadline Intelligence and Validation.
Phase 4: Frontend Development, Integration and Testing.

For every phase, identify:

- Objective.
- Technical implementation.
- Technologies used.
- Important modules and files.
- Actual implementation status.
- Testing performed.
- Challenges encountered.

Use only evidence from the actual codebase.

Classify each feature as:
- Completed
- Partially Implemented
- Not Implemented
- Implemented but Not Verified

Do not describe planned features as completed.

Also prepare:

1. A two-minute project explanation.
2. A five-minute technical project explanation.
3. A two-member team contribution explanation based on available evidence.
4. Important architectural decisions.
5. Technical challenges and solutions.
6. Twenty technical viva questions with answers.
7. A list of remaining bugs and improvements.

Do not assume that Git commit authorship alone proves individual feature ownership.

Do not modify any project files.
```

### Prompt 7: Date Resolver Test Verification

**Purpose:** Validate the date resolver against comprehensive automated test cases.

```text
Inspect the existing date resolver implementation and its test suite.

Verify that the implementation correctly handles:

1. ISO dates and explicit full-year dates.
2. Invalid calendar dates.
3. Relative dates using the meeting date.
4. Today, tomorrow, and day after tomorrow.
5. By Friday, by Monday, next Monday, and next Friday.
6. Relative day and week calculations.
7. Business-day expressions.
8. Month addition and month-end calculations.
9. Leap years and year transitions.
10. End-of-week, end-of-month, and end-of-year expressions.
11. Ordinal dates.
12. Missing deadlines.
13. Past deadlines.
14. Ambiguous and unresolvable expressions.
15. Missing or invalid meeting dates.

Expected behaviour:

- Return a resolved deadline when the date is unambiguous.
- Return "Not specified" when no deadline exists.
- Return "Needs review" when the expression is ambiguous.
- Flag past deadlines appropriately.
- Never use the system date as a fallback for relative expressions when the meeting date is unavailable.

Run the complete automated test suite.

If a test fails, identify the root cause and make the smallest necessary correction.

Do not remove, weaken, or skip test cases just to make the test suite pass.

Report the final test results and any remaining limitations.
```

---

## 4. Development Phase Summary

| Phase | Name | Main Technical Focus |
|---|---|---|
| 1 | Planning & Architecture | Requirement analysis, system design, API contracts |
| 2 | Backend & AI Extraction | Node.js, Express.js, LLM integration, NLP |
| 3 | Deadline Intelligence | Date parsing, normalization, validation, unit tests |
| 4 | Frontend & Integration | React, REST API integration, error handling, testing |

### Overall Prompt Summary

| Prompt | Title | Category |
|---|---|---|
| 1 | Project Planning & System Architecture | Planning |
| 2 | Backend Development & AI Extraction | Implementation |
| 3 | Deadline Intelligence & Date Resolver | Implementation |
| 4 | Frontend Development & Integration | Implementation |
| 5 | Vite React Plugin Dependency Error | Debugging |
| 6 | Complete Project Audit | Documentation |
| 7 | Date Resolver Test Verification | Testing |

---

## 5. Debugging Log

### Issue: Missing `@vitejs/plugin-react`

**Environment:** Frontend development using Vite.

**Command:**

```powershell
npm run dev
```

**Error:** Vite could not resolve the `@vitejs/plugin-react` package imported in `vite.config.js`.

**Likely cause:** The required React plugin was missing from the frontend's installed dependencies or was not installed correctly.

**Proposed resolution:**

```powershell
cd frontend
npm install -D @vitejs/plugin-react
npm ls @vitejs/plugin-react
npm run dev
```

**Verification criteria:**

- The plugin appears in the dependency tree.
- Vite successfully loads its configuration.
- The development server starts.
- The application loads in the browser.

**Status:** Verify against the actual terminal output before marking this issue resolved.

---

## 6. Testing Strategy

Silver requires testing at multiple levels.

### A. Backend Testing

- Verify API input validation.
- Verify task extraction.
- Verify owner extraction.
- Verify original sentence preservation.
- Verify structured JSON responses.

### B. Date Resolver Unit Testing

Test cases should cover:

- Explicit and relative dates.
- Missing deadlines.
- Ambiguous expressions.
- Invalid calendar dates.
- Leap years.
- Month-end calculations.
- Year transitions.
- Past deadlines.
- Missing or invalid meeting dates.

### C. Frontend Testing

- Meeting-notes input.
- Meeting-date selection.
- API communication.
- Structured task display.
- Missing and ambiguous deadline display.
- Loading and error states.

### D. Integration Testing

Verify the complete workflow:

```text
Meeting Notes
     |
     v
React Frontend
     |
     v
Backend REST API
     |
     v
LLM-Based Extraction
     |
     v
Deterministic Date Resolver
     |
     v
Structured JSON Response
     |
     v
Frontend Action Items Display
```

---

## Final Note

This README documents the prompts and debugging instructions associated with the Silver development workflow.

The presence of a prompt in this document does not independently establish that its requested changes were implemented or tested successfully. Actual implementation status, test results, and issue resolution should be verified against the repository and terminal output.

**Project:** Silver – Meeting Notes to Action Items  
**Development Assistant:** Antigravity AI  
**Documentation:** AI Development Prompts & Debugging Log
