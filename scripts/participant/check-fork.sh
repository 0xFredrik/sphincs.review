#!/bin/sh
# Usage: check-fork.sh [--fork-only] LOGIN FORK_NAME [BRANCH [OLD_HEAD]]
#        check-fork.sh --fork-only LOGIN FORK_NAME BRANCH --verify-pr NUMBER
# No branch or --verify-pr means read-only. Otherwise recheck and push HEAD.
set -eu
export GH_HOST=github.com
stop() { echo "SPHINCS setup stopped: $1" >&2; exit 1; }
manual=false
if [ "${1-}" = --fork-only ]; then
  shift
  manual=true
  # Never fall back to a stored CLI login. Only the operator can verify scope.
  set +x
  case "${GH_TOKEN-}" in github_pat_?*) ;; *) stop "expected a fork-only fine-grained grant";; esac
  [ -z "${GITHUB_TOKEN-}" ] || stop "multiple GitHub credentials"
  export GH_PROMPT_DISABLED=1 GIT_TERMINAL_PROMPT=0
fi
pr=
if [ "$manual" = true ] && [ "$#" = 5 ] && [ "$4" = --verify-pr ]; then
  case "$5" in ''|0*|*[!0-9]*) stop "invalid PR number";; esac
  pr=$5
  set -- "$1" "$2" "$3"
fi
[ "$#" -ge 2 ] && [ "$#" -le 4 ] || stop "expected login and fork name"
login=$1
name=$2
case "$login" in ''|-*|*[!A-Za-z0-9-]*) stop "invalid login";; esac
case "$name" in ''|.|..|-*|*[!A-Za-z0-9._-]*) stop "invalid fork name";; esac
gh auth status --active --hostname github.com >/dev/null 2>&1 ||
  stop "sign in to gh on github.com yourself"
read_api() { gh api --hostname github.com "$1" --jq "$2" 2>/dev/null; }
who=$(read_api user '.login') || stop "cannot verify gh user"
[ "$who" = "$login" ] || stop "gh and SPHINCS accounts differ"
base=leansphincs/sphincs.review
access=$(read_api "repos/$base" '
  select(.id == 1494257570 and .full_name == "leansphincs/sphincs.review"
    and .fork == false and (.permissions.admin | type) == "boolean")
  | .permissions.admin') || stop "cannot verify upstream"
case "$manual/$access" in
  false/false|true/false|true/true) ;;
  *) stop "unexpected upstream or admin access";;
esac
fork="$login/$name"
actual=$(read_api "repos/$fork" '
  select(.fork == true and .owner.type == "User" and
    .permissions.push == true and (.id | type) == "number" and
    .id > 0 and .id != 1494257570 and .parent.id == 1494257570 and
    .parent.full_name == "leansphincs/sphincs.review")
  | .owner.login + "/" + .full_name + " " + (.id | tostring)') || stop "cannot verify fork"
fork_id=${actual##* }
[ "$actual" = "$login/$fork $fork_id" ] || stop "expected your writable fork"
url="https://github.com/$fork.git"
fetch=$(git remote get-url --all origin) || stop "missing origin"
push=$(git remote get-url --push --all origin) || stop "no push URL"
[ "$fetch" = "$url" ] && [ "$push" = "$url" ] ||
  stop "unexpected or multiple origin URLs"
[ "$#" -ge 3 ] || exit 0
case "$3" in t/*|r/*|a/*|p/*|w/*) ;; *) stop "not a task branch";; esac
case "$3" in *[!A-Za-z0-9_./-]*) stop "invalid branch characters";; esac
git check-ref-format "refs/heads/$3" || stop "invalid task branch"
[ "$(git branch --show-current)" = "$3" ] || stop "wrong branch"
if [ -n "$pr" ]; then
  sha=$(git rev-parse --verify 'HEAD^{commit}') || stop "missing commit"
  match=$(read_api "repos/$base/pulls/$pr" '
    select(.state == "open" and .base.repo.id == 1494257570 and
      .base.repo.full_name == "leansphincs/sphincs.review" and .base.ref == "main")
    | [.number, .user.login, .head.repo.full_name, .head.repo.id, .head.ref, .head.sha]
    | map(tostring) | join(" ")') || stop "cannot verify PR"
  [ "$match" = "$pr $login $fork $fork_id $3 $sha" ] || stop "PR does not match your submission"
  echo "https://github.com/$base/pull/$pr"
  exit 0
fi
old=${4-}
if [ "$#" = 4 ]; then
  case "$old" in *[!0-9a-f]*) stop "invalid previous commit";; esac
  [ "${#old}" = 40 ] || stop "expected full previous commit"
fi
branch=$3
set --
if [ "$manual" = true ]; then
  # Keep the fork grant away from local push hooks.
  set -- -c core.hooksPath=/dev/null
fi
git "$@" -c http.followRedirects=false \
  -c 'http.https://github.com/.followRedirects=false' \
  -c 'credential.https://github.com.helper=' \
  -c 'credential.https://github.com.helper=!gh auth git-credential' \
  push --no-follow-tags --force-with-lease="refs/heads/$branch:$old" \
  origin "HEAD:refs/heads/$branch"
if [ "$manual" = true ] && [ -z "$old" ]; then
  echo "https://github.com/$base/compare/main...$login:$name:$branch?expand=1"
fi
