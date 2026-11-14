-- Special Tee Shot (proto): soft reset. In a Beginner game hold L + R + Select + Start; prints whether the reset
-- branch ($80831A) ran and shoots the screen 300 frames later.
MAXF = 6000
watch(0x80831A) watch(0x808332)
to_tee_member() press({a=true}) wait(220) press({a=true}) wait(220) press({a=true}) wait(300) S('game')
at(function() print('before: flag $1A30', rw(0x1A30), 'reset', hits[0x80831A]) end)
press({l=true,r=true,select=true,start=true}, 6) wait(300) S('after')
at(function() print('after: reset', hits[0x80831A], 'hard reset', hits[0x808332]) end)
