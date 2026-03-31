var listRepos = require("./tools/list-repos");
var gitPull = require("./tools/git-pull");
var gitStatus = require("./tools/git-status");
var getCommits = require("./tools/get-commits");
var gitCheckout = require("./tools/git-checkout");
var gitDiff = require("./tools/git-diff");
var gitBranches = require("./tools/git-branches");
var gitCommit = require("./tools/git-commit");

// all tools in one place
var allTools = [listRepos, gitPull, gitStatus, getCommits, gitCheckout, gitDiff, gitBranches, gitCommit];

// tool definitions for the API (schemas)
var definitions = allTools.map(function (t) { return t.definition; });

// tool name -> execute function map
var executors = {};
allTools.forEach(function (t) {
  executors[t.definition.function.name] = t.execute;
});

function runTool(name, args) {
  var fn = executors[name];
  if (fn) return fn(args || {});
  return JSON.stringify({ error: "unknown tool: " + name });
}

module.exports = { definitions: definitions, runTool: runTool };
