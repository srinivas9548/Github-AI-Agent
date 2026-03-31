var { colors, paint, log, validateRepo } = require("../helpers");
var { git } = require("../git");

var definition = {
  type: "function",
  function: {
    name: "git_branches",
    description: "List all local and remote branches of a specific repository.",
    parameters: {
      type: "object",
      properties: {
        repo_name: { type: "string", description: "Exact name of the repository." },
      },
      required: ["repo_name"],
    },
  },
};

function execute(args) {
  var check = validateRepo(args.repo_name);
  if (check.error) return check.error;
  var repoPath = check.repoPath;

  var localResult = git(["branch"], repoPath);
  var remoteResult = git(["branch", "-r"], repoPath);
  var result = { repo: args.repo_name, current: null, local: [], remote: [] };

  if (localResult.ok && localResult.output) {
    var localBranches = localResult.output.split("\n");
    log(paint("Local branches (" + localBranches.length + "):", colors.bold));
    for (var i = 0; i < localBranches.length; i++) {
      var branchName = localBranches[i].trim();
      if (branchName.startsWith("*")) {
        log("  " + paint(branchName, colors.green + colors.bold));
        result.current = branchName.replace("* ", "");
      } else {
        log("  " + branchName);
      }
      result.local.push(branchName.replace("* ", ""));
    }
  }
  if (remoteResult.ok && remoteResult.output) {
    var remoteBranches = remoteResult.output.split("\n");
    log(paint("Remote branches (" + remoteBranches.length + "):", colors.bold));
    for (var i = 0; i < remoteBranches.length; i++) {
      var remoteBranch = remoteBranches[i].trim();
      log("  " + paint(remoteBranch, colors.faded));
      result.remote.push(remoteBranch);
    }
  }
  return JSON.stringify(result);
}

module.exports = { definition: definition, execute: execute };
