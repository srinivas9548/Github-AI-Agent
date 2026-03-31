#!/usr/bin/env node

// AI GitHub Agent — manage local git repos using natural language
// Powered by Groq (Llama 3.3 70B) with native function calling
// what is meant by native function calling: Native function calling is when the AI model itself decides when to call a function, without needing explicit prompts from the user.

require("dotenv").config();

var CONFIG = require("./config/config");
var { colors, paint, log } = require("./src/helpers");
var { allRepos } = require("./src/git");
var { definitions } = require("./src/tool-registry");
var { agentLoop, clearHistory, getHistory } = require("./src/loop");
var { voiceInput } = require("./src/voice");
var { askQuestion } = require("./src/prompt");

function checkApiKey() {
  if (CONFIG.apiKey) return true;

  console.log();
  log(paint("ERROR: GROQ_API_KEY is not set.", colors.red + colors.bold));
  log(paint("1. Get your free key: https://console.groq.com/keys", colors.yellow));
  log(paint("2. Add to .env file:  GROQ_API_KEY=your-key-here", colors.yellow));
  console.log();
  process.exit(1);
}

function showBanner() {
  var repoCount = allRepos().length;
  console.log();
  log(paint("========================================", colors.bold + colors.purple));
  log(paint("  AI GitHub Agent", colors.bold + colors.purple));
  log(paint("  Model: " + CONFIG.model + " (Groq)", colors.bold + colors.purple));
  log(paint("  Repos: " + repoCount + " found", colors.bold + colors.purple));
  log(paint("  Tools: " + definitions.length + " available", colors.bold + colors.purple));
  log(paint("  Mode:  Native Function Calling", colors.bold + colors.purple));
  log(paint("========================================", colors.bold + colors.purple));
  console.log();
}

// handles slash commands, returns true if it was a command
async function handleCommand(text) {
  if (/^\/?(exit|quit|bye|stop)$/i.test(text)) {
    console.log("\n  " + paint("Agent:", colors.purple + colors.bold) + " Goodbye!\n");
    process.exit(0);
  }

  if (/^\/?(clear)$/i.test(text)) {
    clearHistory();
    log(paint("Memory cleared.", colors.faded));
    console.log();
    return true;
  }

  if (/^\/?(help)$/i.test(text)) {
    console.log();
    log(paint("Available commands:", colors.bold));
    log("  " + paint("/exit", colors.green) + "    — quit the agent");
    log("  " + paint("/quit", colors.green) + "    — quit the agent");
    log("  " + paint("/clear", colors.green) + "   — reset conversation memory");
    log("  " + paint("/history", colors.green) + " — view chat history");
    log("  " + paint("/voice", colors.green) + "   — speak instead of typing");
    log("  " + paint("/help", colors.green) + "    — show this help");
    console.log();
    log(paint("Or just type naturally: \"pull all repos\", \"show status of my-app\"", colors.faded));
    console.log();
    return true;
  }

  if (/^\/?(history)$/i.test(text)) {
    var history = getHistory();
    if (history.length === 0) {
      log(paint("No chat history yet.", colors.faded));
    } else {
      console.log();
      log(paint("Chat History (" + history.length + " messages):", colors.bold));
      for (var i = 0; i < history.length; i++) {
        var msg = history[i];
        if (msg.role === "user") {
          log("  " + paint("You:", colors.bold + colors.green) + " " + msg.content);
        } else if (msg.role === "assistant" && msg.content) {
          log("  " + paint("Agent:", colors.bold + colors.purple) + " " + msg.content);
        } else if (msg.role === "assistant" && msg.tool_calls) {
          var toolNames = msg.tool_calls.map(function (t) { return t.function.name; }).join(", ");
          log("  " + paint("Agent called:", colors.bold + colors.yellow) + " " + toolNames);
        } else if (msg.role === "tool") {
          log("  " + paint("Tool result:", colors.faded) + " " + msg.content.substring(0, 100) + (msg.content.length > 100 ? "..." : ""));
        }
      }
    }
    console.log();
    return true;
  }

  if (/^\/?(voice)$/i.test(text)) {
    try {
      var spoken = await voiceInput();
      if (spoken) {
        log(paint("You said:", colors.bold + colors.green) + " " + spoken);
        console.log();
        await agentLoop(spoken);
      } else {
        log(paint("Could not understand. Try again.", colors.yellow));
      }
    } catch (err) {
      log(paint("Voice error: " + err.message, colors.red));
    }
    console.log();
    return true;
  }

  return false;
}

function startInteractiveMode() {
  log(paint("Type / to see available commands", colors.faded));
  console.log();

  function ask() {
    askQuestion(async function (text) {
      if (!text) { ask(); return; }

      // check if it's a slash command
      var wasCommand = await handleCommand(text);
      if (wasCommand) { ask(); return; }

      // otherwise send to AI
      console.log();
      await agentLoop(text);
      ask();
    });
  }

  ask();
}

async function main() {
  checkApiKey();
  showBanner();

  // single command mode: node agent.js "pull all repos"
  var command = process.argv.slice(2).join(" ").trim();
  if (command) {
    await agentLoop(command);
    return;
  }

  // interactive chat mode
  startInteractiveMode();
}

main();
