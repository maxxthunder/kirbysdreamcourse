#!/bin/sh
# Run a Lua script headless in Mesen 2: tools/emu/run.sh script.lua [us|eu|jp|vc|jpvc|tee]
# MESEN = a portable Mesen.exe (a settings.json beside it keeps its files off C: and plugs in two pads:
# {"Snes":{"Port1":{"Type":"SnesController"},"Port2":{"Type":"SnesController"}}}), SCRATCH = a scratch folder.
# After a REG="<ver>" line (plus env LUA, e.g. LUA='CODES="80F876:AD"') comes tools/emu/lib.lua; output lands in $SCRATCH/<script>_<ver>/.
s=$1; v=${2:-us}; T=$(cd "$(dirname "$0")/.." && pwd); R=$(cd "$T/../roms" && pwd -W); n=$(basename "$s" .lua)
case $v in
  us) r="Kirby's Dream Course (USA).sfc";; eu) r="Kirby's Dream Course (Europe).sfc";; jp) r="Kirby Bowl (Japan).sfc";;
  vc) r="Kirby's Dream Course (USA, Europe) (Virtual Console, Switch Online).sfc";;
  jpvc) r="Kirby Bowl (Japan) (Virtual Console, Switch Online).sfc";; tee) r="Special Tee Shot (USA) (Proto).sfc";;
  *) echo "unknown version $v" >&2; exit 1;;
esac
: "${MESEN:?set MESEN to a portable Mesen.exe}"; : "${SCRATCH:?set SCRATCH to a scratch directory}"; export MESEN
# every run starts from a blank cartridge save unless KEEP_SAVE is set (a saved member changes the menus)
[ -n "$KEEP_SAVE" ] || rm -f "$(dirname "$MESEN")/Saves/"*.srm
o=$SCRATCH/${n}_$v; mkdir -p "$o"
{ echo "REG=\"$v\" $LUA"; cat "$T/emu/lib.lua" "$s"; } > "$o/body.lua"
python "$T/emu/mesen_snes.py" "$o/body.lua" "$R/$r"
