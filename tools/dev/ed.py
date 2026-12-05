import sys, json
path = '/home/claude/pixel-studio/games/night-train/' + sys.argv[1]
s = open(path).read()
for a, b in json.load(open(sys.argv[2])):
    if a not in s: print('MISSING:', a[:100]); sys.exit(1)
    if s.count(a) > 1: print('AMBIGUOUS:', a[:100]); sys.exit(1)
    s = s.replace(a, b)
open(path, 'w').write(s); print('ok')
