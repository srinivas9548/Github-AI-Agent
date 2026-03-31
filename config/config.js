var path = require("path");
var os = require("os");

// home = /Users/yourname
var home = os.homedir();  // os is a built-in Node.js module that gives info about the operating system and os.homedir() is a function that returns your home directory path

var CONFIG = {
  gitReposFolder: path.join(home, "Documents", "github"),  // folder where all your git repos live
  model: "llama-3.3-70b-versatile",                        // AI model used via Groq
  apiKey: process.env.GROQ_API_KEY || "",                  // Groq API key from .env file
  timeout: 60000,                                          // max time for a git command (60 seconds)
  maxToolCalls: 10,                                        // max tool calls per question
  maxToolOutputLength: 3000,                               // trim long tool outputs after this many chars
};

module.exports = CONFIG;
