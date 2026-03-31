var fs = require("fs");
var path = require("path");
var CONFIG = require("../config/config");
var { colors, paint, log } = require("./helpers");
var { callAPI } = require("./api");
var { runTool } = require("./tool-registry");

var maxHistory = 50;
var historyFile = path.join(__dirname, "..", "chat-history.json");

// load saved history from disk (if exists)
function loadHistory() {
  try {
    if (fs.existsSync(historyFile)) {
      var data = fs.readFileSync(historyFile, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    log(paint("Could not load history: " + err.message, colors.yellow));
  }
  return [];
}

// save current history to disk
function saveHistory() {
  try {
    fs.writeFileSync(historyFile, JSON.stringify(chatHistory, null, 2), "utf-8");
  } catch (err) {
    log(paint("Could not save history: " + err.message, colors.yellow));
  }
}

var chatHistory = loadHistory();

// keep only the latest messages, delete old ones when full
function trimHistory() {
  if (chatHistory.length > maxHistory) {
    chatHistory = chatHistory.slice(chatHistory.length - maxHistory);
  }
  saveHistory();
}

function parseToolArgs(raw) {
  try {
    return JSON.parse(raw || "{}");
  } catch (err) {
    log(paint("Warning: could not parse tool arguments — " + err.message, colors.yellow));
    log(paint("Raw args: " + raw, colors.faded));
    return {};
  }
}

function handleToolCalls(message) {
  chatHistory.push({
    role: "assistant",
    content: message.content || null,
    tool_calls: message.tool_calls,
  });

  for (var i = 0; i < message.tool_calls.length; i++) {
    var toolCall = message.tool_calls[i];
    var toolName = toolCall.function.name;
    var toolArgs = parseToolArgs(toolCall.function.arguments);

    log(paint("Calling: " + toolName + "()", colors.faded));

    var toolResult;
    try {
      toolResult = runTool(toolName, toolArgs);
    } catch (err) {
      toolResult = JSON.stringify({ error: err.message });
      log(paint("Tool error in " + toolName + ": " + err.message, colors.red));
    }

    if (toolResult.length > CONFIG.maxToolOutputLength) {
      toolResult = toolResult.substring(0, CONFIG.maxToolOutputLength) + "...(truncated)";
    }

    chatHistory.push({ role: "tool", tool_call_id: toolCall.id, content: toolResult });
  }
  saveHistory();
}

function handleTextResponse(message) {
  chatHistory.push({ role: "assistant", content: message.content });
  saveHistory();
  console.log();
  log(paint("Agent:", colors.purple + colors.bold) + " " + message.content);
  console.log();
}

// ReAct loop: Think -> Act -> Observe -> Repeat
async function agentLoop(userMessage) {
  chatHistory.push({ role: "user", content: userMessage });
  trimHistory();

  for (var step = 0; step < CONFIG.maxToolCalls; step++) {
    var stepLabel = step > 0 ? " (step " + (step + 1) + ")" : "";
    log(paint("Thinking..." + stepLabel, colors.faded));

    var response;
    try {
      response = await callAPI(chatHistory);
    } catch (err) {
      log(paint("API Error: " + err.message, colors.red));
      log(paint("Get your free API key: https://console.groq.com/keys", colors.yellow));
      return;
    }

    var choice = response.choices && response.choices[0];
    if (!choice) {
      log(paint("Agent: Got an empty response. Try again.", colors.yellow));
      return;
    }

    var message = choice.message;

    // model wants to call tool(s) — execute and loop back
    if (message.tool_calls && message.tool_calls.length > 0) {
      handleToolCalls(message);
      continue;
    }

    // model responded with text — done
    if (message.content) {
      handleTextResponse(message);
      return;
    }

    log(paint("Agent: Got an empty response. Try again.", colors.yellow));
    return;
  }

  log(paint("Agent: Too many steps. Try a simpler command.", colors.yellow));
}

function clearHistory() {
  chatHistory = [];
  if (fs.existsSync(historyFile)) fs.unlinkSync(historyFile);
}

function getHistory() {
  return chatHistory;
}

module.exports = { agentLoop: agentLoop, clearHistory: clearHistory, getHistory: getHistory };
