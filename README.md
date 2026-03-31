# AI GitHub Agent

A real AI agent that manages your local Git repositories using natural language. Built with **native function calling** — the model natively understands tools, picks which to call, receives results, and reasons over them.

Powered by **Groq** (Llama 3.3 70B) — free, fast, and no rate limit issues.

## What Makes This a Real Agent

| Component | How It Works |
|---|---|
| **Brain** | Llama 3.3 70B via Groq with native function calling |
| **Tools** | 8 tools the AI can choose from |
| **Voice** | Speak instead of type — powered by Groq Whisper (free) |
| **Agent Loop** | Think → Call tool → Observe result → Repeat (up to 10 steps) |
| **Memory** | Remembers full conversation within a session |
| **Autonomy** | AI decides: use a tool or respond with text — not hardcoded |

## Prerequisites

- **Node.js** (v18+)
- **Git** configured with credentials (SSH or HTTPS)
- **Groq API key** (free)
- **sox** (for voice input) — install with `brew install sox`

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Get your free API key
#    Go to https://console.groq.com/keys and create one

# 3. Add it to .env file
echo "GROQ_API_KEY=your-key-here" > .env
```

## Usage

```bash
# Interactive chat mode
node agent.js

# Single command mode
node agent.js "pull all my repos"
```

## What You Can Say

Talk to the agent in natural language:

```
"pull all my repos"
"update only bms repos"
"do a dry run for logistics repos"
"list all repos"
"show status of order service"
"show last 5 commits of auth-service"
"switch bms-web to master branch"
"show diff of bms-core-service"
"show branches of bms-web"
"voice"   ← speak instead of typing
"clear"   ← resets conversation memory
"exit"    ← quit the agent
```

## Available Tools

The AI has 8 tools and decides which to use on its own:

| Tool | What It Does |
|---|---|
| `list_repos` | Lists all repos with current branch names. Supports filtering. |
| `git_pull` | Fetches + pulls latest code. Supports dry run and filtering. |
| `git_status` | Shows branch, modified file count, and recent commits. |
| `get_commits` | Gets the last N commit messages of a specific repo. |
| `git_checkout` | Switches to a different branch in a repo. |
| `git_diff` | Shows staged, unstaged, and untracked changes. |
| `git_branches` | Lists all local and remote branches of a repo. |
| `git_commit` | Commits staged changes with a message. Auto-generates message from diff. |

## How It Works

```
  Start: node agent.js
         |
         v
  Load .env → Check API key → Scan repos → Show banner
         |
         v
  Show prompt: "You: "
         |
         v
  User types a message ──────────────────────────────┐
         |                                            |
         v                                            |
  Save message to chat history                        |
         |                                            |
         v                                            |
  Send to Groq API (message + tools + history)        |
         |                                            |
         v                                            |
  Groq decides ──────────────────────┐                |
         |                           |                |
    Tool call?                  Just text?            |
         |                           |                |
         v                           v                |
  Run the tool locally     Print AI's response        |
  (git commands etc.)            |                    |
         |                       v                    |
         v               Back to "You: " ─────────────┘
  Save tool result
  to chat history
         |
         v
  Send result back to Groq
         |
         v
  Groq summarizes the result
         |
         v
  Print AI's summary
         |
         v
  Back to "You: " ────────────────────────────────────┘
```

## Project Structure

| File | What It Does |
|---|---|
| `agent.js` | Entry point — starts the app, handles CLI input, banner, and interactive mode |
| `config/config.js` | All settings in one place — model name, paths, timeouts, limits |
| `src/git.js` | Low-level git operations — run git commands, list repos, get branches/commits |
| `src/api.js` | Groq API call — builds the system prompt and sends messages to the AI |
| `src/loop.js` | ReAct agent loop — Think → Call tool → Observe → Repeat until done |
| `src/voice.js` | Voice input — records mic audio via sox, transcribes via Groq Whisper |
| `src/tool-registry.js` | Loads all tools and maps tool names to their execute functions |
| `src/helpers.js` | Formatting and validation — colors, logging, repo/filter validation |
| `src/tools/*.js` | One file per tool (list-repos, git-pull, git-status, git-diff, etc.) |

## Configuration

Edit `config/config.js` to change settings:

| Setting | Default | Description |
|---|---|---|
| `gitReposFolder` | `~/Documents/github` | Folder containing your Git repos |
| `model` | `llama-3.3-70b-versatile` | Groq model for the AI brain |
| `apiKey` | from `.env` | Groq API key (loaded from `GROQ_API_KEY`) |
| `timeout` | `60000` (60s) | Timeout per git command |
| `maxToolCalls` | `10` | Max tool calls per message (safety limit) |
| `maxToolOutputLength` | `3000` | Max characters sent back to AI per tool result |

## Adding a New Tool

1. Create a file in `src/tools/` (e.g. `git-stash.js`)
2. Export `{ definition, execute }` — definition is the schema, execute is the function
3. Add it to `src/tool-registry.js`

The AI will automatically see and use the new tool.
