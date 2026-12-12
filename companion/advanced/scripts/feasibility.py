#!/usr/bin/env python3
"""Portable educational calculator: standard library, JSON stdin/stdout, no network."""
import json
import sys
from decimal import Decimal, ROUND_CEILING, ROUND_FLOOR, localcontext


def num(v, key, low=None, high=None, integer=False):
    if isinstance(v, bool) or not isinstance(v, (str, int, float, Decimal)):
        raise ValueError(f'{key}: numeric value required')
    n = Decimal(str(v))
    if not n.is_finite() or abs(n) > Decimal('1e24'):
        raise ValueError(f'{key}: non-finite or out of range')
    if (low is not None and n < low) or (high is not None and n > high):
        raise ValueError(f'{key}: out of range')
    if integer and n != n.to_integral_value():
        raise ValueError(f'{key}: whole number required')
    return n


def label(d, key):
    v = d[key]
    if not isinstance(v, str) or not v.strip():
        raise ValueError(f'{key}: nonempty text required')
    return v.strip()


def rows(d, key, lo=1, hi=120):
    v = d[key]
    if not isinstance(v, list) or not lo <= len(v) <= hi:
        raise ValueError(f'{key}: invalid number of rows')
    return v


def ceil(n):
    return int(n.to_integral_value(rounding=ROUND_CEILING))


def unit(d):
    p, v, f = (num(d[k], k, 0) for k in ('price','variable_cost','fixed_cost'))
    q = num(d['volume'], 'volume', 0, integer=True)
    m = p-v
    be = ceil(f/m) if m > 0 else None
    target = num(d.get('target_profit', 0), 'target_profit', 0)
    cap = num(d['capacity'], 'capacity', 0, integer=True) if 'capacity' in d else None
    return dict(revenue=p*q, unit_contribution=m, contribution_rate=m/p if p else None,
                operating_result=m*q-f, break_even_units=be,
                target_units=ceil((f+target)/m) if m > 0 else None,
                volume_minus_break_even=q-be if be is not None else None,
                volume_exceeds_capacity=q>cap if cap is not None else None,
                break_even_exceeds_capacity=be>cap if cap is not None and be is not None else None)


def cash(d):
    b = num(d['opening'], 'opening')
    reserve = num(d.get('minimum_reserve', 0), 'minimum_reserve', 0)
    result, seen, lowest = [], set(), b
    first = 'opening' if b < reserve else None
    for r in rows(d,'periods'):
        period = label(r,'period')
        if period in seen:
            raise ValueError('duplicate period')
        seen.add(period)
        a = num(r['receipts'],'receipts',0)
        z = num(r['payments'],'payments',0)
        opening = b
        b += a-z
        lowest = min(lowest,b)
        if b < reserve and first is None:
            first = period
        result.append(dict(period=period, opening=opening, receipts=a, payments=z,
                           closing=b, reserve_gap=max(0,reserve-b)))
    return dict(periods=result, closing=b, lowest_balance=lowest,
                funding_gap_to_zero=max(0,-lowest), funding_gap_to_reserve=max(0,reserve-lowest),
                first_below_reserve=first)


def investment(d):
    initial = num(d['initial_investment'],'initial_investment',0)
    rate = num(d['discount_rate'],'discount_rate',Decimal('-0.99'),10)
    flows = [num(x,'net_cash_flow') for x in rows(d,'net_cash_flows')]
    b = -initial
    payback = 0 if initial == 0 else None
    reverses = False
    for i,x in enumerate(flows,1):
        b += x
        if payback is None and b >= 0:
            payback = i
        if payback is not None and b < 0:
            reverses = True
    return dict(npv=-initial+sum(x/(1+rate)**i for i,x in enumerate(flows,1)),
                undiscounted_net_cash=b, simple_roi=b/initial if initial else None,
                first_nonnegative_end_period=payback, later_negative=reverses)


def market(d):
    n = num(d['reachable_customers'],'reachable_customers',0,integer=True)
    rate = num(d['conversion_rate'],'conversion_rate',0,1)
    freq = num(d['purchases_per_customer'],'purchases_per_customer',0)
    price = num(d['price'],'price',0)
    cap = num(d['capacity_units'],'capacity_units',0,integer=True)
    expected = n*rate*freq
    sold = min(expected,cap)
    return dict(expected_buyers=n*rate, expected_demand_units=expected,
                capacity_adjusted_units=sold, capacity_adjusted_revenue=sold*price,
                unserved_expected_units=max(0,expected-cap))


def capacity(d):
    result, seen = [], set()
    for r in rows(d,'resources',1,100):
        name = label(r,'resource')
        if name in seen:
            raise ValueError('duplicate resource')
        seen.add(name)
        a = num(r['available_time'],'available_time',0)
        t = num(r['time_per_unit'],'time_per_unit',Decimal('0.000000001'))
        result.append(dict(resource=name,units=int((a/t).to_integral_value(rounding=ROUND_FLOOR))))
    cap = min(r['units'] for r in result)
    demand = num(d['demand_units'],'demand_units',0,integer=True)
    return dict(resources=result,capacity_units=cap,
                bottlenecks=[r['resource'] for r in result if r['units']==cap],
                unserved_units=max(0,demand-cap))


def funnel(d):
    c = [num(x,'count',0,integer=True) for x in rows(d,'counts',2,30)]
    if any(b>a for a,b in zip(c,c[1:])):
        raise ValueError('nested cohort counts must be nonincreasing')
    return dict(stage_rates=[b/a if a else None for a,b in zip(c,c[1:])],
                overall_rate=c[-1]/c[0] if c[0] else None)


def working_capital(d):
    i,r,p = (num(d[k],k,0) for k in ('inventory','receivables','payables'))
    keys = ('days_inventory','days_receivable','days_payable')
    if any(k in d for k in keys):
        a,b,c = (num(d[k],k,0) for k in keys)
        cycle = a+b-c
    else:
        cycle = None
    return dict(operating_working_capital=i+r-p,cash_conversion_cycle_days=cycle)


def customer_economics(d):
    spend = num(d['acquisition_spend'],'acquisition_spend',0)
    count = num(d['new_customers'],'new_customers',0,integer=True)
    margin = num(d['contribution_per_customer'],'contribution_per_customer')
    life = num(d['expected_lifetime_periods'],'expected_lifetime_periods',0) if 'expected_lifetime_periods' in d else None
    cac = spend/count if count else None
    ltv = margin*life if life is not None else None
    return dict(cac=cac, simple_contribution_ltv=ltv,
                ltv_to_cac=ltv/cac if cac is not None and cac>0 and ltv is not None else None,
                simple_cac_payback_periods=cac/margin if cac is not None and margin>0 else None)


def calculate(d):
    if not isinstance(d,dict):
        raise ValueError('input must be an object')
    kind = label(d,'kind')
    functions = dict(unit=unit,cash=cash,investment=investment,market=market,
                     capacity=capacity,funnel=funnel,working_capital=working_capital,
                     customer_economics=customer_economics)
    if kind not in functions:
        raise ValueError('unknown kind')
    period = label(d,'period_unit')
    currency = None if kind in ('capacity','funnel') else label(d,'currency')
    with localcontext() as ctx:
        ctx.prec = 40
        return dict(kind=kind,period_unit=period,currency=currency,results=functions[kind](d))


def encode(v):
    if isinstance(v,Decimal):
        return format(v,'f')
    raise TypeError(type(v).__name__)


if __name__ == '__main__':
    try:
        data = json.load(sys.stdin,parse_float=Decimal)
        print(json.dumps(calculate(data),default=encode,ensure_ascii=False,allow_nan=False))
    except (ValueError,KeyError,TypeError,ArithmeticError) as exc:
        print(json.dumps({'error':str(exc)},ensure_ascii=False),file=sys.stderr)
        sys.exit(2)
