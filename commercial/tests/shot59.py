import asyncio,runpy,sys
for f in ['shot59_a.py','shot59_b.py','shot59_c.py','shot59_d.py']:
    print('==',f);runpy.run_path('/home/claude/barchart2/tests/'+f,run_name='__main__')
