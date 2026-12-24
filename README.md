# CHOTU – AI Meeting Assistant

**From conversations to action.** · SatHAck 2026 · Team PRINGLES

## 1. Methodology

```mermaid
flowchart LR
    A["🎙️ Capture<br/>Record · Upload · Extension"] --> B["📝 Transcribe<br/>Deepgram: speakers + timestamps"]
    B --> C["🧠 Understand<br/>Gemini + 8 AI agents"]
    C --> D["✅ Approve<br/>Human review · unclear items flagged"]
    D --> E["🚀 Act<br/>Gmail · Calendar · Slack · Docs"]
    E -. "Track commitments across meetings" .-> A
    style D fill:#D7EDE1,stroke:#0F6E56,stroke-width:2px
```

## 2. Description

- **Input** = Meeting audio (live, upload, or Meet / Zoom / Teams via Chrome extension)
- **Output** = Summary, decisions, action items with owners & deadlines, follow-up emails, briefings
- **AI** = Deepgram (speech) + Google Gemini, run by **8 LangGraph agents**
- **Features** = **34**
- **USP** = Every task links to the moment it was said, and nothing runs without human approval

## 3. Features

```mermaid
mindmap
  root((CHOTU<br/>34 features))
    Web App · 13
      Upload & record
      Transcripts + speakers
      Summaries & topics
      Decisions & tasks
    Ask CHOTU · 2
      Ask about any meeting
      Answers from past talks
    Chrome Extension · 6
      Meet / Zoom / Teams
      Live side panel
      Chotu, note this
    Audio · 4
      Audio summaries
      Pre-meeting briefings
      Voice reminders
    Document Automation · 5
      Sheets & Docs
      Excel & Word
      Backup before edit
    Integrations · 4
      Gmail drafts via OAuth
      Calendar and Slack
      Only after approval
```

## 4. Input / Output

```mermaid
flowchart LR
    i1["'Harsh, email the demo link by 10 AM.'"] --> CH(("CHOTU"))
    i2["'Set up a feedback call on Monday.'"] --> CH
    i3["'Someone needs to share the deck.'"] --> CH
    i4["'We've decided to launch on Friday.'"] --> CH
    CH --> o1["TASK · Email demo link · Harsh · 10 AM"]
    CH --> o2["CALENDAR · Feedback call · Monday"]
    CH --> o3["⚠️ FLAGGED · Share the deck · no owner"]
    CH --> o4["DECISION · Launch on Friday · Confirmed"]
    style CH fill:#0F6E56,color:#fff,stroke:#0F6E56
    style o1 fill:#D7EDE1,stroke:#0F6E56
    style o2 fill:#D7EDE1,stroke:#0F6E56
    style o3 fill:#FCEBC7,stroke:#B7791F
    style o4 fill:#D7EDE1,stroke:#0F6E56
```

| Input | Expected | Result |
| --- | --- | :---: |
| "Harsh, email the demo link by 10 AM." | Task · Harsh · 10 AM | |
| "Set up a feedback call on Monday." | Calendar event | |
| "Someone needs to share the deck." | Flagged: no owner | |
| "We've decided to launch on Friday." | Decision: Confirmed | |

## 5. Architecture

```mermaid
flowchart TD
    W["Web App<br/>React · TypeScript · Vite"] --> API
    X["Chrome Extension<br/>Manifest V3"] --> API
    API["Backend API<br/>FastAPI · WebSockets · Celery + Redis"] --> AG["AI Agents<br/>LangGraph · 8 agents"]
    API --> DB["Supabase<br/>Postgres · pgvector · Auth"]
    AG --> EXT["Gemini · Deepgram · Gmail · Calendar · Slack"]
    style API fill:#0F6E56,color:#fff,stroke:#0F6E56
```

## 6. Live link

Link: [LIVE_APP_URL](LIVE_APP_URL)

## 7. Screenshot of the Interface

<!-- On GitHub, click Edit on this file, drag your dashboard screenshot onto this line, and GitHub uploads it and inserts the link for you. -->
