var { colors, paint, log, validateRepo } = require("../helpers");
var { git } = require("../git");

var definition = {
  type: "function",
  function: {
    name: "git_checkout",
    description: "Switch to a different branch in a specific repository.",
    parameters: {
      type: "object",
      properties: {
        repo_name: { type: "string", description: "Exact name of the repository." },
        branch_name: { type: "string", description: "Branch name to switch to." },
      },
      required: ["repo_name", "branch_name"],
    },
  },
};

function execute(args) {
  if (!args.branch_name) return JSON.stringify({ error: "branch_name is required" });
  var check = validateRepo(args.repo_name);
  if (check.error) return check.error;

  var result = git(["checkout", args.branch_name], check.repoPath);
  if (result.ok) {
    log(paint("Switched " + args.repo_name + " to branch: " + args.branch_name, colors.green));
    return JSON.stringify({ repo: args.repo_name, switched_to: args.branch_name });
  }
  log(paint("Checkout failed: " + result.output, colors.red));
  return JSON.stringify({ error: "checkout failed", details: result.output });
}

module.exports = { definition: definition, execute: execute };
