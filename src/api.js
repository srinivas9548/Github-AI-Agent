var Groq = require("groq-sdk");
var CONFIG = require("../config/config");
var { allRepos } = require("./git");
var { definitions } = require("./tool-registry");

var groq = new Groq({ apiKey: CONFIG.apiKey });

var cachedRepoList = null;

function getRepoList() {
  if (!cachedRepoList) cachedRepoList = allRepos().join(", ");
  return cachedRepoList;
}

function buildSystemPrompt() {
  return "You are a friendly AI assistant that helps manage local Git repositories.\n"
    + "Available repos: " + getRepoList() + "\n\n"
    + "Use the provided tools when the user asks about repos, branches, commits, pulling, status, checkout, or diff.\n"
    + "For greetings, general chat, thanks, or non-repo questions — respond with text directly.\n"
    + 'Use filter "" for all repos. After tool results, give a brief helpful summary.\n\n'
    + "IMPORTANT for git_commit:\n"
    + "When the user asks to commit changes and git_commit returns a diff summary without a message, "
    + "you MUST generate a short, relevant commit message based on the changed files and diff, "
    + "then call git_commit again with that message. Never ask the user to write the commit message.";
}

async function callAPI(messages) {
  var response = await groq.chat.completions.create({
    model: CONFIG.model,
    messages: [{ role: "system", content: buildSystemPrompt() }].concat(messages),
    tools: definitions,
    tool_choice: "auto",
    temperature: 0.1,
  });
  return response;
}

module.exports = { callAPI: callAPI };
