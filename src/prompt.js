// custom prompt with slash command dropdown (like Claude Code / Gemini)

var { colors, paint } = require("./helpers");

// all slash commands with descriptions
var slashCommands = [
  { cmd: "/exit",    desc: "Quit the agent" },
  { cmd: "/quit",    desc: "Quit the agent" },
  { cmd: "/clear",   desc: "Reset conversation memory" },
  { cmd: "/history", desc: "View chat history" },
  { cmd: "/voice",   desc: "Speak instead of typing" },
  { cmd: "/help",    desc: "Show available commands" },
];

// returns commands matching the current input
function getMatches(input) {
  if (!input.startsWith("/")) return [];
  var lower = input.toLowerCase();
  return slashCommands.filter(function (s) {
    return s.cmd.startsWith(lower);
  });
}

// renders the dropdown menu below the input line
function renderMenu(matches, selectedIndex) {
  // separator line
  process.stdout.write("\n\x1b[2K  " + paint("─".repeat(50), colors.faded));

  for (var i = 0; i < matches.length; i++) {
    var cmdText = matches[i].cmd.padEnd(20);
    var descText = matches[i].desc;

    process.stdout.write("\n\x1b[2K");

    if (i === selectedIndex) {
      process.stdout.write("  " + paint(cmdText, colors.blue + colors.bold) + paint(descText, colors.bold));
    } else {
      process.stdout.write("  " + paint(cmdText, colors.purple) + paint(descText, colors.faded));
    }
  }
}

// clears the dropdown menu lines from the terminal
function clearMenu(lineCount) {
  for (var i = 0; i < lineCount; i++) {
    process.stdout.write("\x1b[B\x1b[2K");
  }
  if (lineCount > 0) {
    process.stdout.write("\x1b[" + lineCount + "A");
  }
}

var placeholder = "Type a message or / for commands";

// redraws the input line with current buffer text, shows placeholder when empty
function renderInput(buffer) {
  var prompt = "  " + paint("You: ", colors.bold + colors.green);
  process.stdout.write("\x1b[2K\r" + prompt);
  if (buffer.length === 0) {
    process.stdout.write(paint(placeholder, colors.faded) + "\r\x1b[7C");
  } else {
    process.stdout.write(buffer);
  }
}

// fallback for non-TTY environments (piped input, CI, etc.)
function askQuestionSimple(onSubmit) {
  var readline = require("readline");
  var rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question("  " + paint("You: ", colors.bold + colors.green), function (input) {
    rl.close();
    onSubmit(input.trim());
  });
}

// shows a prompt and calls onSubmit(text) when the user presses Enter
function askQuestion(onSubmit) {
  // raw mode only works in a real terminal
  if (!process.stdin.isTTY) {
    askQuestionSimple(onSubmit);
    return;
  }

  var buffer = "";
  var selectedIndex = 0;
  var menuLines = 0;

  // print the prompt with placeholder
  renderInput("");

  // switch to raw mode to capture each keystroke
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.setEncoding("utf-8");

  function onKey(key) {
    // Ctrl+C — exit
    if (key === "\x03") {
      clearMenu(menuLines);
      console.log("\n\n  " + paint("Agent:", colors.purple + colors.bold) + " Goodbye!\n");
      process.exit(0);
    }

    // Enter — submit input
    if (key === "\r" || key === "\n") {
      var matches = getMatches(buffer);
      var finalText = buffer;

      // if menu is open and has matches, use the selected command
      if (menuLines > 0 && matches.length > 0) {
        finalText = matches[selectedIndex].cmd;
      }

      clearMenu(menuLines);
      menuLines = 0;
      buffer = "";
      selectedIndex = 0;

      // exit raw mode before calling back
      process.stdin.removeListener("data", onKey);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write("\n");

      onSubmit(finalText.trim());
      return;
    }

    // Tab — autocomplete the selected command
    if (key === "\t") {
      var matches = getMatches(buffer);
      if (matches.length > 0) {
        buffer = matches[selectedIndex].cmd;
        renderInput(buffer);
      }
      return;
    }

    // Arrow up — move selection up
    if (key === "\x1b[A") {
      if (menuLines > 0) {
        selectedIndex = Math.max(0, selectedIndex - 1);
        process.stdout.write("\x1b[s");
        clearMenu(menuLines);
        var matches = getMatches(buffer);
        renderMenu(matches, selectedIndex);
        process.stdout.write("\x1b[u");
      }
      return;
    }

    // Arrow down — move selection down
    if (key === "\x1b[B") {
      if (menuLines > 0) {
        var matches = getMatches(buffer);
        selectedIndex = Math.min(matches.length - 1, selectedIndex + 1);
        process.stdout.write("\x1b[s");
        clearMenu(menuLines);
        renderMenu(matches, selectedIndex);
        process.stdout.write("\x1b[u");
      }
      return;
    }

    // Escape — close the menu
    if (key === "\x1b") {
      if (menuLines > 0) {
        process.stdout.write("\x1b[s");
        clearMenu(menuLines);
        process.stdout.write("\x1b[u");
        menuLines = 0;
      }
      return;
    }

    // Backspace — delete last character
    if (key === "\x7f" || key === "\b") {
      if (buffer.length > 0) {
        buffer = buffer.slice(0, -1);
        selectedIndex = 0;

        // clear old menu
        process.stdout.write("\x1b[s");
        clearMenu(menuLines);
        process.stdout.write("\x1b[u");

        renderInput(buffer);

        // show menu if still typing a slash command
        var matches = getMatches(buffer);
        if (matches.length > 0) {
          process.stdout.write("\x1b[s");
          renderMenu(matches, selectedIndex);
          menuLines = matches.length + 1;
          process.stdout.write("\x1b[u");
        } else {
          menuLines = 0;
        }
      }
      return;
    }

    // regular printable character
    if (key.length === 1 && key >= " ") {
      buffer += key;
      selectedIndex = 0;

      // clear old menu
      process.stdout.write("\x1b[s");
      clearMenu(menuLines);
      process.stdout.write("\x1b[u");

      renderInput(buffer);

      // show menu if typing a slash command
      var matches = getMatches(buffer);
      if (matches.length > 0) {
        process.stdout.write("\x1b[s");
        renderMenu(matches, selectedIndex);
        menuLines = matches.length + 1;
        process.stdout.write("\x1b[u");
      } else {
        menuLines = 0;
      }
    }
  }

  process.stdin.on("data", onKey);
}

module.exports = { askQuestion: askQuestion };
