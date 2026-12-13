#!/usr/bin/env python3
"""Verify the actual workbook parts and exercise its formulas on controlled fixtures.

This intentionally small evaluator supports only the formula subset emitted by the
generator. It checks dependency wiring and expected results, not Excel's UI or
compatibility with every spreadsheet engine.
"""
import io
import math
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from functools import lru_cache

N = {'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as z:
    assert z.testzip() is None
    assert '[Content_Types].xml' in z.namelist()
    assert not any('vbaProject' in p or 'externalLink' in p for p in z.namelist())
    wb=ET.fromstring(z.read('xl/workbook.xml'))
    names=[s.attrib['name'] for s in wb.findall('s:sheets/s:sheet',N)]
    assert names == ['راهنما','ورودی‌ها','پایه','نامطلوب','مطلوب','خلاصه','حساسیت']
    assert wb.find('s:calcPr',N).get('fullCalcOnLoad')=='1'
    raw={}
    formulas={}
    for i,name in enumerate(names,1):
        tree=ET.fromstring(z.read(f'xl/worksheets/sheet{i}.xml'))
        assert tree.find('s:sheetViews/s:sheetView',N).get('rightToLeft')=='1'
        for c in tree.findall('s:sheetData/s:row/s:c',N):
            k=(name,c.get('r'))
            f=c.find('s:f',N)
            if f is not None:
                formulas[k]=f.text
                assert '#REF!' not in f.text
            elif c.get('t')=='inlineStr':
                raw[k]=c.findtext('s:is/s:t',default='',namespaces=N)
            else:
                value=c.findtext('s:v',namespaces=N)
                raw[k]=float(value) if value else None
    assert len(formulas)>1000
    assert raw[('ورودی‌ها','B4')] is None
    assert raw[('ورودی‌ها','B21')] is None

# Tokenize the generated subset only, without eval or executing arbitrary input.
TOKEN=re.compile(r"""\s*(?:(?P<str>"(?:[^"]|"")*")|(?P<ref>(?:'[^']+'!)?\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?)|(?P<num>\d+(?:\.\d+)?)|(?P<fn>[A-Z][A-Z0-9_]*)|(?P<op><>|>=|<=|[=<>+*/^(),-]))""")
class Parser:
    def __init__(self,s):
        self.t=[]; p=0
        while p<len(s):
            m=TOKEN.match(s,p)
            assert m, (s,p)
            self.t.append((m.lastgroup,m.group(m.lastgroup)));p=m.end()
        self.t.append(('end',''));self.i=0
    def pop(self):
        item=self.t[self.i];self.i+=1;return item
    def peek(self):
        return self.t[self.i][1]
    def take(self,v):
        assert self.pop()[1]==v
    def expr(self,minimum=0):
        k,v=self.pop()
        if v in ('+','-'):
            x=('unary',v,self.expr(4))
        elif v=='(':
            x=self.expr();self.take(')')
        elif k=='str': x=('literal',v[1:-1].replace('""','"'))
        elif k=='num': x=('literal',float(v))
        elif k=='ref': x=('ref',v)
        elif k=='fn':
            self.take('(');args=[]
            if self.peek()!=')':
                args.append(self.expr())
                while self.peek()==',':
                    self.pop();args.append(self.expr())
            self.take(')');x=('fn',v,args)
        else: raise AssertionError((k,v))
        prec={'=':1,'<>':1,'>':1,'<':1,'>=':1,'<=':1,'+':2,'-':2,'*':3,'/':3,'^':4}
        while self.peek() in prec and prec[self.peek()]>=minimum:
            o=self.pop()[1];x=('op',o,x,self.expr(prec[o]+(0 if o=='^' else 1)))
        return x
    def parse(self):
        x=self.expr();assert self.t[self.i][0]=='end';return x
ast={key:Parser(f).parse() for key,f in formulas.items()}
def colnum(c):
    n=0
    for ch in c:n=n*26+ord(ch)-64
    return n
def colname(n):
    s=''
    while n:n,r=divmod(n-1,26);s=chr(65+r)+s
    return s
def coords(s):
    c,r=re.fullmatch(r'([A-Z]+)(\d+)',s).groups();return colnum(c),int(r)
def numeric(x):
    return 0 if x is None or x=='' else float(x)
def flat(items):
    return [v for a in items for v in (a if isinstance(a,list) else [a])]
def engine(overrides):
    @lru_cache(None)
    def cell(sheet,addr):
        key=(sheet,addr)
        if key in overrides:return overrides[key]
        return evaluate(sheet,ast[key]) if key in ast else raw.get(key)
    def evaluate(sheet,node):
        kind=node[0]
        if kind=='literal':return node[1]
        if kind=='ref':
            ref=node[1].replace('$','')
            if '!' in ref:
                s,ref=ref.split('!',1);sheet=s.strip("'")
            if ':' not in ref:return cell(sheet,ref)
            a,b=ref.split(':');c1,r1=coords(a);c2,r2=coords(b)
            return [cell(sheet,colname(c)+str(r)) for r in range(r1,r2+1) for c in range(c1,c2+1)]
        if kind=='unary':return numeric(evaluate(sheet,node[2]))*(1 if node[1]=='+' else -1)
        if kind=='op':
            _,op,left,right=node;a=evaluate(sheet,left);b=evaluate(sheet,right)
            if op in ('=','<>','<','>','<=','>='):
                if isinstance(a,str) or isinstance(b,str):
                    a='' if a is None else a;b='' if b is None else b
                else:a=numeric(a);b=numeric(b)
                if op=='=':return a==b
                if op=='<>':return a!=b
                if op=='<':return a<b
                if op=='>':return a>b
                if op=='<=':return a<=b
                return a>=b
            a=numeric(a);b=numeric(b)
            if op=='+':return a+b
            if op=='-':return a-b
            if op=='*':return a*b
            if op=='/':return a/b
            if op=='^':return a**b
        _,fn,args=node
        if fn=='IF':
            return evaluate(sheet,args[1] if evaluate(sheet,args[0]) else args[2])
        if fn=='IFERROR':
            try:return evaluate(sheet,args[0])
            except (ValueError,TypeError,ArithmeticError):return evaluate(sheet,args[1])
        a=[evaluate(sheet,x) for x in args]
        f=flat(a)
        nums=[v for v in f if isinstance(v,(int,float)) and not isinstance(v,bool)]
        if fn=='AND':return all(a)
        if fn=='ISNUMBER':return isinstance(a[0],(int,float)) and not isinstance(a[0],bool)
        if fn=='COUNT':return len(nums)
        if fn=='COUNTA':return sum(v is not None for v in f)
        if fn=='COUNTIF':return sum(v==a[1] for v in a[0])
        if fn=='SUM':return sum(nums)
        if fn=='MIN':return min(nums,default=0)
        if fn=='MAX':return max(nums,default=0)
        if fn=='INT':return math.floor(numeric(a[0]))
        if fn=='ROUNDDOWN':return math.trunc(numeric(a[0])*10**int(a[1]))/10**int(a[1])
        raise AssertionError(fn)
    return cell

I='ورودی‌ها'; base='پایه'; summary='خلاصه'
blank=engine({})
assert blank(I,'B12')=='ناقص'
assert blank(base,'E5')=='' and blank(summary,'K5')==''
fixture={'B3':'تومان','B4':3000000,'B5':1000000,'B6':500000,'B7':2000000,'B8':1,'B9':.5,'B10':0,'B11':0,'A15':'نمونه فرضی','B15':200000,'C15':120000,'D15':0,'E15':40,'F15':30}
for r in (21,22,23):
    for c,v in zip('BCDEFGH',[1,0,1,0,0,0,0]):fixture[c+str(r)]=v
over={(I,k):v for k,v in fixture.items()}
cell=engine(over)
assert cell(I,'B12')=='OK' and cell(I,'I21')=='OK'
for addr,v in {'B5':30,'E5':6000000,'F5':3600000,'G5':2400000,'I5':400000,'J5':3000000,'K5':5600000,'L5':2000000,'M5':-600000,'N5':1100000,'O5':3000000,'P5':5000000,'M6':-200000}.items():
    assert abs(cell(base,addr)-v)<1e-6,(addr,cell(base,addr),v)
assert cell(summary,'C5')==72000000 and cell(summary,'F5')==144000000
assert cell(summary,'I5')==-600000 and cell(summary,'J5')==600000 and cell(summary,'K5')==1100000
assert cell('حساسیت','C6')==400000
# Incomplete active product suppresses results; explicit zero is valid.
bad=engine({**over,(I,'A16'):'ناقص'})
assert bad(I,'B12')=='ناقص' and bad(base,'I5')==''
# Second product and currency shock with explicit capacity.
two=engine({**over,**{(I,k):v for k,v in {'B8':10,'A16':'محصول دوم','B16':100,'C16':20,'D16':3,'E16':10,'F16':8,'G21':.1}.items()}})
assert two(base,'C5')==8 and abs(two(base,'F5')-(3600000+8*50))<1e-6
assert abs(two(base,'F6')-(3600000+8*53))<1e-6
assert engine({**over,(I,'C21'):-1})(I,'I21')=='ناقص'
print('PASS financial workbook: valid ZIP/XML, 7 RTL sheets, actual emitted formula graph, blank/invalid guards, 24-month scenarios, capacity, cash and FX fixtures (not Excel UI)')
