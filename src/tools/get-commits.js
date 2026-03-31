var { colors, paint, log, validateRepo } = require("../helpers");
var { commits } = require("../git");

var definition = {
  type: "function",
  function: {
    name: "get_commits",
    description: "Get the last N commit messages of a specific repository.",
    parameters: {
      type: "object",
      properties: {
        repo_name: { type: "string", description: "Exact name of the repository." },
        count: { type: "integer", description: "How many commits to show. Default is 5." },
      },
      required: ["repo_name"],
    },
  },
};

function execute(args) {
  var check = validateRepo(args.repo_name);
  if (check.error) return check.error;
  var count = args.count || 5;

  var commitList = commits(check.repoPath, count);
  if (commitList.length > 0) {
    log(paint("Last " + count + " commits of " + args.repo_name + ":", colors.bold));
    for (var i = 0; i < commitList.length; i++) log("  " + paint(commitList[i], colors.faded));
    return JSON.stringify({ repo: args.repo_name, count: count, commits: commitList });
  }
  return JSON.stringify({ repo: args.repo_name, commits: [] });
}

module.exports = { definition: definition, execute: execute };
