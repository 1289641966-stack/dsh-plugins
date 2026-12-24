#!/bin/sh
set -eu
cd "$(dirname "$0")"
profile=${1:-desktop}
case "$profile" in desktop|web) ;; *) echo 'Use desktop or web'; exit 2;; esac
cli=${DSH_CLI:-dsh}
if ! command -v "$cli" >/dev/null 2>&1; then
  cli='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh'
  if [ ! -x "$cli" ]; then echo 'Set DSH_CLI to the installed dsh executable.'; exit 2; fi
fi
root="${DSH_HOME:-$HOME/.dsh}/profiles/$profile/node_modules/@local"
set --
names=''
while read -r hash file; do
  printf '%s\n' "$hash  $file" | grep -Eq '^[0-9a-f]{64}  packages/local-dsh-[a-z-]+-[0-9]+\.[0-9]+\.[0-9]+\.tgz$' || exit 2
  id=${file#packages/local-}; id=${id%-*}
  case " $names " in *" $id "*) echo "Duplicate $id"; exit 2;; esac
  names="$names $id"
  if [ -L "$root/$id" ]; then echo "Linked plugin $id. Follow the local-link migration instructions before upgrading."; exit 3; fi
  set -- "$@" "$PWD/$file"
done <SHA256SUMS
[ "$#" = 8 ] || exit 2
if command -v shasum >/dev/null 2>&1; then shasum -a 256 -c SHA256SUMS
else sha256sum -c SHA256SUMS; fi
"$cli" plugin --profile "$profile" add --offline --ignore-scripts "$@"
for file do
  base=${file##*/}; base=${base#local-}; base=${base%.tgz}
  id=${base%-*}; version=${base##*-}
  actual=$(awk -F '"' '/^[ \t]*"version"[ \t]*:/{print $4;exit}' "$root/$id/package.json")
  [ "$actual" = "$version" ] || { echo "Version mismatch $id $actual / $version"; exit 4; }
done
echo '8 installed versions verified'
