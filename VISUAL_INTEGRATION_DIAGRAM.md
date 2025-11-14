# CTF Platform - Visual Integration Diagram

## System Architecture Overview

```
╔═══════════════════════════════════════════════════════════════════════════════╗
║                      CTF CHALLENGE PLATFORM - INTEGRATED SYSTEM               ║
║                              http://localhost:8080                            ║
╚═══════════════════════════════════════════════════════════════════════════════╝
                                        │
                     ┌──────────────────┴──────────────────┐
                     │      Boot Sequence (boot.txt)       │
                     │   "Some instructions" → Main UI     │
                     └──────────────────┬──────────────────┘
                                        │
        ╔═══════════════════════════════╧═══════════════════════════════╗
        ║                         MAIN INTERFACE                        ║
        ╠═══════════════════════════════════════════════════════════════╣
        ║                                                               ║
        ║  ┌──────────────────────────────────────────────────────┐   ║
        ║  │              FILESYSTEM SECTION                       │   ║
        ║  │  ┌─────────┬──────────────┬─────────────────────┐    │   ║
        ║  │  │  FILES  │  EMPLOYEE    │     AI CHAT         │    │   ║
        ║  │  │  (Tab)  │  PORTAL      │     (Tab)           │    │   ║
        ║  │  │         │  (Tab)       │                     │    │   ║
        ║  │  └─────────┴──────────────┴─────────────────────┘    │   ║
        ║  └──────────────────────────────────────────────────────┘   ║
        ║                                                               ║
        ║  ┌──────────────────────────────────────────────────────┐   ║
        ║  │  FILES TAB CONTENT                                   │   ║
        ║  │  ┌────────────────────────────────────────────────┐  │   ║
        ║  │  │ ⚙️  Noodles.exe  ◄─── CLICKABLE ────┐          │  │   ║
        ║  │  │ 🖼️  email.jpg                       │          │  │   ║
        ║  │  │ 🖼️  TBO.jpg                         │          │  │   ║
        ║  │  │                                     │          │  │   ║
        ║  │  │ [ Backend files appear here ]       │          │  │   ║
        ║  │  │   after successful flag submission  │          │  │   ║
        ║  │  └────────────────────────────────────┼──────────┘  │   ║
        ║  └───────────────────────────────────────┼─────────────┘   ║
        ║                                          │                  ║
        ║                                          │ Opens            ║
        ║                                          ↓                  ║
        ║  ┌──────────────────────────────────────────────────────┐   ║
        ║  │  AI CHAT TAB (when clicked)                         │   ║
        ║  │  ┌────────────────────────────────────────────────┐  │   ║
        ║  │  │ 🍜 Noodles AI Assistant                        │  │   ║
        ║  │  │ ─────────────────────────────────────────────  │  │   ║
        ║  │  │ Noodles: Hello! I can help with CTF...        │  │   ║
        ║  │  │                                                │  │   ║
        ║  │  │ You: decode base64: SGVsbG8=                  │  │   ║
        ║  │  │ Noodles: That decodes to "Hello"              │  │   ║
        ║  │  │                                                │  │   ║
        ║  │  │ [Type message...] [SEND]                       │  │   ║
        ║  │  └────────────────────────────────────────────────┘  │   ║
        ║  └──────────────────────────────────────────────────────┘   ║
        ║                                          ↕                   ║
        ║                                     AgentBackend             ║
        ║                                   POST /chat (7000)          ║
        ║                                                               ║
        ║  ┌──────────────────────────────────────────────────────┐   ║
        ║  │  RIGHT PANEL                                         │   ║
        ║  │  ┌────────────────────────────────────────────────┐  │   ║
        ║  │  │ ╔═══════════════════════════════════════════╗  │  │   ║
        ║  │  │ ║     FLAG SUBMISSION                       ║  │  │   ║
        ║  │  │ ╠═══════════════════════════════════════════╣  │  │   ║
        ║  │  │ ║ Attempts: 0/3                             ║  │  │   ║
        ║  │  │ ║ ┌───────────────────────────────────────┐ ║  │  │   ║
        ║  │  │ ║ │ flag{...}                             │ ║  │  │   ║
        ║  │  │ ║ └───────────────────────────────────────┘ ║  │  │   ║
        ║  │  │ ║ ┌───────────────────────────────────────┐ ║  │  │   ║
        ║  │  │ ║ │       SUBMIT FLAG                     │ ║  │  │   ║
        ║  │  │ ║ └───────────────────────────────────────┘ ║  │  │   ║
        ║  │  │ ║                                           ║  │  │   ║
        ║  │  │ ║ [ Result message displays here ]          ║  │  │   ║
        ║  │  │ ╚═══════════════════════════════════════════╝  │  │   ║
        ║  │  └────────────────────────────────────────────────┘  │   ║
        ║  │  ┌────────────────────────────────────────────────┐  │   ║
        ║  │  │ NETWORK TOOLS                                  │  │   ║
        ║  │  │ • Port Scanner                                 │  │   ║
        ║  │  │ • Hash Cracker                                 │  │   ║
        ║  │  │ • File Analyzer                                │  │   ║
        ║  │  │ • Reverse Shell                                │  │   ║
        ║  │  └────────────────────────────────────────────────┘  │   ║
        ║  └──────────────────────────────────────────────────────┘   ║
        ║                                                               ║
        ╚═══════════════════════════════════════════════════════════════╝
                              │                    │
                              │ Submit Flag        │ Success
                              ↓                    ↓
                   ┌──────────────────┐   ┌──────────────────┐
                   │ CTF Submission   │   │   Backend API    │
                   │   (Port 3000)    │   │   (Port 6969)    │
                   │                  │   │                  │
                   │ POST /api/       │   │ GET /api/files   │
                   │   submit-flag    │   │                  │
                   │                  │   │ Returns files:   │
                   │ Validates flag   │   │ • secret.txt     │
                   │ Tracks attempts  │   │ • data.json      │
                   │ 3-strike limit   │   │ • image.png      │
                   └──────────────────┘   └──────────────────┘
                              │                    │
                              └────────┬───────────┘
                                       │
                                Files appear in
                                  FILES tab
```

## Data Flow Diagram

```
┌─────────────┐
│    USER     │
└──────┬──────┘
       │
       ↓
1. Opens Platform (Port 8080)
       │
       ↓
┌──────────────────────────────────────────┐
│  Boot Sequence                           │
│  - Reads boot.txt                        │
│  - Displays messages                     │
│  - Transitions to main UI (3 seconds)    │
└──────────────────┬───────────────────────┘
                   │
                   ↓
2. Main UI Loads - Initial State
       │
       ├─→ FILES Tab shows:
       │   • Noodles.exe (clickable)
       │   • email.jpg
       │   • TBO.jpg
       │
       ├─→ Flag Submission Panel:
       │   • Attempts: 0/3
       │   • Input field ready
       │
       └─→ Global state initialized:
           • username: player_xxxxx
           • sessionId: session_xxxxx
           • failedAttempts: 0

       ┌──────────────────────────────┐
       │  USER CLICKS NOODLES.EXE     │
       └──────────────┬───────────────┘
                      │
                      ↓
3. AI Chat Tab Opens
       │
       ┌─────────────────────────────────────────┐
       │  FilesystemModule.openAIChatTab()       │
       │  - Switches to 'chat' tab               │
       │  - Loads AI chat interface              │
       │  - Displays welcome message             │
       └─────────────────┬───────────────────────┘
                         │
                         ↓
4. User Types Message
       │
       ↓
   ┌──────────────────────────────────────────┐
   │  FilesystemModule.sendToAIBackend()      │
   │  POST http://localhost:7000/chat         │
   │  Body: {                                 │
   │    message: "decode base64: SGVsbG8=",   │
   │    session_id: "session_xxxxx"           │
   │  }                                       │
   └──────────────────┬───────────────────────┘
                      │
                      ↓
   ┌──────────────────────────────────────────┐
   │  AgentBackend (Port 7000)                │
   │  - LangGraph orchestration               │
   │  - Ollama (llama3.2:3b) or               │
   │    Gemini (2.0-flash-exp)                │
   │  - Processes with 14 CTF tools           │
   │  Returns: { response: "Hello" }          │
   └──────────────────┬───────────────────────┘
                      │
                      ↓
5. Response Displayed in Chat
       │
       └─→ User continues conversation...

       ┌──────────────────────────────┐
       │  USER SUBMITS FLAG           │
       └──────────────┬───────────────┘
                      │
                      ↓
6. Flag Submission Process
       │
   ┌──────────────────────────────────────────┐
   │  FlagSubmissionModule.submitFlag()       │
   │  POST http://localhost:3000/api/submit-  │
   │       flag                                │
   │  Body: {                                 │
   │    username: "player_xxxxx",             │
   │    flag: "flag{user_input}"              │
   │  }                                       │
   └──────────────────┬───────────────────────┘
                      │
           ┌──────────┴──────────┐
           │                     │
    Wrong Flag            Correct Flag
           │                     │
           ↓                     ↓
   ┌───────────────┐   ┌─────────────────────┐
   │ Response:     │   │ Response:           │
   │ {             │   │ {                   │
   │  success:     │   │  success: true,     │
   │    false,     │   │  message: "Well     │
   │  failed_      │   │    done!"           │
   │    attempts:  │   │ }                   │
   │    1,         │   │                     │
   │  attempts_    │   └──────┬──────────────┘
   │    remaining: │          │
   │    2          │          ↓
   │ }             │   7. Fetch Backend Files
   └───────┬───────┘          │
           │           ┌──────────────────────┐
           ↓           │ FilesystemModule.    │
   Update Display      │   fetchFilesFrom     │
   • Attempts: 1/3     │   Backend()          │
   • Warning: 2        │                      │
     remaining         │ GET http://          │
                       │   localhost:6969/    │
   ┌──────────────┐   │   api/files          │
   │ 3rd Wrong    │   └──────┬───────────────┘
   │ Flag         │          │
   └──────┬───────┘          ↓
          │           ┌──────────────────────┐
          ↓           │ Backend API Response │
   ┌──────────────┐  │ {                    │
   │ Disqualified │  │   success: true,     │
   │ - Button     │  │   files: [           │
   │   locked     │  │     {                │
   │ - Attempts:  │  │       name: "secret  │
   │   3/3        │  │         .txt",       │
   │ - No more    │  │       size_readable: │
   │   tries      │  │         "1.2 KB",    │
   └──────────────┘  │       download_url:  │
                     │         "...",       │
                     │       content: "..." │
                     │     },               │
                     │     ...              │
                     │   ]                  │
                     │ }                    │
                     └──────┬───────────────┘
                            │
                            ↓
                     8. Update FILES Tab
                            │
                     ┌──────────────────────┐
                     │ state.files =        │
                     │ [                    │
                     │   Noodles.exe,       │
                     │   email.jpg,         │
                     │   TBO.jpg,           │
                     │   secret.txt,  ◄─NEW │
                     │   data.json,   ◄─NEW │
                     │   image.png    ◄─NEW │
                     │ ]                    │
                     │                      │
                     │ Re-render FILES tab  │
                     └──────────────────────┘
                            │
                            ↓
                     User sees all files!
```

## Component Interaction Matrix

```
┌─────────────────┬──────────┬──────────┬──────────┬──────────┐
│  Component      │ Platform │ Agent    │ Backend  │ CTF Sub  │
│                 │ (8080)   │ (7000)   │ (6969)   │ (3000)   │
├─────────────────┼──────────┼──────────┼──────────┼──────────┤
│ Platform (8080) │    -     │ AI Chat  │ Files    │ Flag     │
│                 │          │ /chat    │ /api/    │ /api/    │
│                 │          │          │ files    │ submit   │
├─────────────────┼──────────┼──────────┼──────────┼──────────┤
│ Agent (7000)    │  ←       │    -     │    -     │    -     │
│                 │ Returns  │          │          │          │
│                 │ response │          │          │          │
├─────────────────┼──────────┼──────────┼──────────┼──────────┤
│ Backend (6969)  │  ←       │    -     │    -     │    -     │
│                 │ Returns  │          │          │          │
│                 │ files    │          │          │          │
├─────────────────┼──────────┼──────────┼──────────┼──────────┤
│ CTF Sub (3000)  │  ←       │    -     │    -     │    -     │
│                 │ Validates│          │          │          │
│                 │ flag     │          │          │          │
└─────────────────┴──────────┴──────────┴──────────┴──────────┘

Legend:
  →  Outgoing request
  ←  Incoming response
  -  No direct interaction
```

## State Machine Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     PLATFORM STATE FLOW                     │
└─────────────────────────────────────────────────────────────┘

          ┌──────────────┐
          │   INITIAL    │
          │   LOADING    │
          └──────┬───────┘
                 │
                 ↓ Boot sequence complete
          ┌──────────────┐
          │  MAIN UI     │
          │  READY       │
          └──────┬───────┘
                 │
     ┌───────────┼───────────┐
     │           │           │
     ↓           ↓           ↓
┌─────────┐ ┌─────────┐ ┌─────────┐
│ FILES   │ │ EMPLOYEE│ │AI CHAT  │
│ TAB     │ │ PORTAL  │ │ TAB     │
└────┬────┘ └────┬────┘ └────┬────┘
     │           │           │
     │           │           ↓
     │           │      ┌──────────┐
     │           │      │ CHAT     │
     │           │      │ ACTIVE   │
     │           │      └──────────┘
     │           │           │
     │           │           ↓ Send message
     │           │      ┌──────────┐
     │           │      │ WAITING  │
     │           │      │ FOR AI   │
     │           │      └──────────┘
     │           │           │
     │           │           ↓ Response received
     │           │      ┌──────────┐
     │           │      │ MESSAGE  │
     │           │      │ RECEIVED │
     │           │      └──────────┘
     │           │
     │           ↓
     │      ┌──────────┐
     │      │ LOGIN    │
     │      │ ATTEMPT  │
     │      └──────────┘
     │
     ↓ Click Noodles.exe
┌──────────┐
│ SWITCH   │
│ TO CHAT  │
└──────────┘

FLAG SUBMISSION STATE:
┌──────────────┐
│ READY FOR    │
│ SUBMISSION   │
│ (0/3)        │
└──────┬───────┘
       │ Submit flag
       ↓
┌──────────────┐
│ VALIDATING   │
└──────┬───────┘
       │
   ┌───┴───┐
   │       │
Correct  Wrong
   │       │
   ↓       ↓
┌─────┐ ┌─────────┐
│FLAG │ │ FAILED  │
│ACCEP│ │ (1/3,   │
│TED! │ │  2/3)   │
└──┬──┘ └────┬────┘
   │         │
   │         ↓ 3rd failure
   │    ┌──────────┐
   │    │DISQUALI- │
   │    │FIED (3/3)│
   │    └──────────┘
   │
   ↓ Fetch files
┌──────────┐
│ FILES    │
│ LOADED   │
└──────────┘
```

---

## Integration Success Checklist

✅ Boot sequence reads from boot.txt
✅ Initial files display (3 files)
✅ Noodles.exe clickable
✅ AI Chat tab functional
✅ AgentBackend connection working
✅ Flag submission panel visible
✅ 3-strike system operational
✅ File fetching on success
✅ All 4 services integrated
✅ Error handling implemented
✅ State management in place

**System Integration: COMPLETE** ✓
