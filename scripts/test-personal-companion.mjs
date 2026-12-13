import assert from 'node:assert/strict';
import { readFileSync, statSync, readdirSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

function readArchive(filename, rootDir) {
const archivePath = path.join(process.cwd(), 'public/downloads', filename);
const bytes = readFileSync(archivePath);
assert.ok(statSync(archivePath).size > 20000, 'Companion ZIP cannot be empty');
const entries = new Map();
let cursor = 0;
while (cursor + 4 <= bytes.length && bytes.readUInt32LE(cursor) === 0x04034b50) {
  const method = bytes.readUInt16LE(cursor + 8);
  const zipped = bytes.readUInt32LE(cursor + 18);
  const uncompressed = bytes.readUInt32LE(cursor + 22);
  const nameLength = bytes.readUInt16LE(cursor + 26);
  const extraLength = bytes.readUInt16LE(cursor + 28);
  const filename = bytes.subarray(cursor + 30, cursor + 30 + nameLength).toString('utf8');
  assert.ok(filename.startsWith(rootDir), 'Wrong skill root');
  assert.match(filename, /^[A-Za-z0-9._/-]+$/, 'Archive path must be safe and portable');
  assert.ok(!filename.split('/').includes('..'), 'Unsafe parent path');
  const key = 'hamrah-karafarini/' + filename.slice(rootDir.length);
  assert.ok(!entries.has(key), 'Duplicate path in ZIP');
  const start = cursor + 30 + nameLength + extraLength;
  const compressed = bytes.subarray(start, start + zipped);
  const contents = method === 8 ? inflateRawSync(compressed) : compressed;
  assert.equal(contents.length, uncompressed, 'ZIP entry must round-trip');
  entries.set(key, filename.endsWith('.xlsx') ? contents : contents.toString('utf8'));
  cursor = start + zipped;
}
assert.equal(bytes.readUInt32LE(cursor), 0x02014b50, 'ZIP must contain central directory');
return entries;
}
const manifest = JSON.parse(readFileSync('content/manifest.json', 'utf8'));
const entries = readArchive('hamrah-personal.zip', 'hamrah-karafarini/');
const advanced = readArchive('hamrah-advanced.zip', 'hamrah-karafarini-advanced/');
const required = ['SKILL.md', 'README.md', 'LICENSE-CONTENT.md', 'references/catalog.md',
  'references/glossary.md', 'references/references.md',
  'templates/business-profile.md', 'templates/session-log.md', 'references/knowledge-map.md',
  'references/consulting-playbooks.md', 'references/examples.md'];
for (const item of required) assert.ok(entries.has('hamrah-karafarini/' + item), 'Missing '+item);
for (const ch of manifest.chapters) {
  const body = entries.get('hamrah-karafarini/references/chapters/' + ch.slug + '.md');
  assert.ok(body && body.includes('https://iran-karafarin.com/course/' + ch.slug));
}
const mapping = JSON.parse(readFileSync('companion/worksheet-section-map.json', 'utf8'));
assert.deepEqual(Object.keys(mapping).sort(), manifest.worksheets.map(w => w.id).sort());
const catalog = entries.get('hamrah-karafarini/references/catalog.md');
for (const meta of manifest.worksheets) {
  const key = 'hamrah-karafarini/references/worksheets/chapter-' + String(meta.chapterId).padStart(2, '0') + '.md';
  const worksheet = entries.get(key)?.split(/\n---\n/).find(part => part.includes('(' + meta.id + ')'));
  assert.ok(worksheet, 'Missing worksheet ' + meta.id);
  const line = worksheet.split('\n').find(s => s.startsWith('درس‌های مرتبط (نگاشت مشاوره‌ای پیشنهادی):'));
  const catalogLine = catalog.split('\n').find(s => s.startsWith('- [' + meta.id + ' —'));
  assert.ok(line && catalogLine, 'Missing lesson references for ' + meta.id);
  const lessonIds = mapping[meta.id];
  const chapter = entries.get('hamrah-karafarini/references/chapters/' + meta.chapterSlug + '.md');
  assert.deepEqual(line.match(/\bch\d{2}-s\d+(?:-\d+)?\b/g), lessonIds, 'Incorrect worksheet mapping ' + meta.id);
  assert.deepEqual(catalogLine.match(/\bch\d{2}-s\d+(?:-\d+)?\b/g), lessonIds, 'Incorrect catalog mapping ' + meta.id);
  for (const id of lessonIds) assert.ok(chapter?.includes('(' + id + ')'), 'Unknown lesson ' + id);
}
const all = [...entries.values()].join('\n');
assert.doesNotMatch([...entries.keys()].join(' '), /kosgeb|private|internal|source-material|\.docx|\.pdf/i);
assert.match(all, /حقوق استفاده‌ی تجاری/);
assert.match(all, /آزمون و ارزیابی/);
assert.match(all, /مشاوره‌ی مسئله/);
assert.equal(entries.size, 43, 'Expected only the approved chapter, worksheet, skill, reference and template entries');
assert.match(entries.get('hamrah-karafarini/SKILL.md'), /مشاور شخصی و متخصص/);
assert.match(entries.get('hamrah-karafarini/SKILL.md'), /سؤال ساده را مستقیم پاسخ بده/);
const skill = entries.get('hamrah-karafarini/SKILL.md');
const readme = entries.get('hamrah-karafarini/README.md');
const frontmatter = skill.match(/^---\nname: ([^\n]+)\ndescription: ([^\n]+)\n---\n/);
assert.ok(frontmatter, 'Skill metadata must be portable');
assert.match(frontmatter[1], /^[a-z0-9-]{1,64}$/);
assert.equal(frontmatter[1], 'hamrah-karafarini');
assert.ok([...frontmatter[2]].length <= 200, 'Keep skill description within the intended 200-character portability budget');
assert.match(skill, /نصب مهارت، مدل خاص، اشتراک پولی/);
assert.match(skill, /اگر فقط SKILL\.md را در اختیار داری/);
assert.match(skill, /اگر فهرست و نقشه‌ی دانش در دسترس نیستند|وقتی فهرست و نقشه‌ی دانش در دسترس نیستند/);
assert.match(readme, /گفت‌وگوی عادی، با یا بدون پروژه/);
assert.match(readme, /فقط فایل `SKILL\.md` را به گفت‌وگو اضافه کنید/);
assert.match(readme, /حداکثر سه فایل برای یک مسئله‌ی مشخص/);
assert.match(readme, /فقط دستورالعمل در دسترس است/);
assert.match(readme, /هر دو بسته‌ی Personal و Advanced از یک محتوای کامل دوره ساخته شده‌اند/);
for (const filename of readme.match(/references\/(?:chapters|worksheets)\/chapter-\d{2}\.md/g) ?? []) {
  assert.ok(entries.has('hamrah-karafarini/' + filename), 'Missing onboarding example file ' + filename);
}
const site = readFileSync('app/hamrah/page.tsx', 'utf8');
assert.match(site, /SKILL\.md یا کپی متن آن در یک گفت‌وگوی عادی/);
assert.match(site, /اشتراک پولی شرط استفاده از آن‌ها نیست/);
assert.match(site, /تفاوت در ابزارهاست، نه توانمندی شما/);
assert.match(site, /همراه پیشرفته با حساب رایگان هم قابل استفاده است/);
assert.doesNotMatch(site, />\s*(?:General|Personal|Advanced)\s*</, 'Visible path labels must be Persian');
const evaluation = readFileSync('companion/evaluation/scenarios.md', 'utf8');
for (let i=1;i<=8;i++) assert.match(evaluation, new RegExp('\\| P0'+i+' \\|'));
assert.match(evaluation, /آزمایش نشده/);
for (const name of ['references/knowledge-map.md','references/consulting-playbooks.md','references/examples.md']) {
  const text = entries.get('hamrah-karafarini/' + name);
  for (const id of text.match(/\b(?:ch\d{2}-s\d+(?:-\d+)?|W-\d{2}-\d{2})\b/g) ?? []) {
    if (id.startsWith('W-')) assert.ok(Object.hasOwn(mapping, id), 'Invalid worksheet reference: ' + id);
    else assert.ok(entries.get('hamrah-karafarini/references/chapters/chapter-' + id.slice(2,4) + '.md')?.includes('(' + id + ')'), 'Invalid lesson reference: ' + id);
  }
}
assert.match(skill, /عمق مشاوره: عمومی یا پیشرفته/);
assert.match(skill, /مسیر عمومی کامل و پیش‌فرض است/);
assert.match(skill, /در نبود ابزار، جدول قابل کپی/);
assert.match(readme, /استفاده پیشرفته از همین همراه/);
assert.match(site, /<HamrahAdvancedRequest\s*\/>/);
assert.doesNotMatch(site, /href="\/downloads\/hamrah-advanced\.zip"/);
const offer = JSON.parse(readFileSync('companion/advanced/offer.json','utf8'));
assert.equal(offer.fileCount, advanced.size);
assert.equal(offer.chapters, manifest.chapters.length);
assert.equal(offer.exercises, manifest.worksheets.length);
const advertisedResources = offer.features.flatMap(feature => feature.resources).sort();
const advancedOnly = [...advanced.keys()].filter(key => !entries.has(key)).map(key => key.slice('hamrah-karafarini/'.length)).sort();
assert.deepEqual(advertisedResources, advancedOnly);
assert.match(offer.introductionHint, /اختیاری/);
assert.match(site, /<details className="hamrah-disclosure">/);
assert.equal(advanced.size, 77);
for (const [key, value] of entries) {
  assert.ok(advanced.has(key), 'Advanced must retain '+key);
  if (!key.endsWith('/SKILL.md') && !key.endsWith('/README.md')) assert.equal(advanced.get(key), value, 'Shared knowledge changed '+key);
}
const advancedSkill = advanced.get('hamrah-karafarini/SKILL.md');
const advancedMeta = advancedSkill.match(/^---\nname: ([^\n]+)\ndescription: ([^\n]+)\n---\n/);
assert.ok(advancedMeta);
assert.equal(advancedMeta[1], 'hamrah-karafarini-advanced');
assert.ok([...advancedMeta[2]].length <= 200);
assert.match(advancedSkill, /نمایه‌ی همراه پیشرفته/);
assert.match(advancedSkill, /اگر ابزار لازم وجود ندارد یا اجرا شکست خورد/);
assert.match(advanced.get('hamrah-karafarini/README.md'), /شروع با نمایه Advanced/);
for (const name of ['references/advanced-workflows.md','templates/evidence-register.csv','templates/financial-scenarios.csv','templates/experiment-tracker.csv','templates/decision-brief.md']) {
  const key = 'hamrah-karafarini/'+name;
  assert.ok(advanced.get(key)?.trim(), 'Missing advanced-only resource '+name);
  assert.ok(!entries.has(key));
}
assert.match(advanced.get('hamrah-karafarini/references/advanced-workflows.md'), /CSV خام خودبه‌خود یک مدل محاسباتی نیست/);
const financeRows = advanced.get('hamrah-karafarini/templates/financial-scenarios.csv').trim().split('\n').map(row=>row.split(','));
assert.equal(financeRows.length,4);
assert.ok(financeRows.every(row=>row.length===16));
assert.deepEqual(financeRows.slice(1).map(row=>row[0]),['base','downside','upside']);
assert.ok(financeRows.slice(1).every(row=>row.slice(1).every(cell=>cell==='')));
console.log('PASS advanced archive: 77 entries, identical shared knowledge and distinct venture toolkit');
for (const prefix of ['A','P','X']) {
  const count = prefix === 'A' ? 16 : 8;
  for (let i=1;i<=count;i++) assert.match(evaluation, new RegExp('\\| '+prefix+String(i).padStart(2,'0')+' \\|'));
}
for (let i=1;i<=4;i++) assert.match(evaluation, new RegExp('\\| Z0'+i+' \\|'));
const fixtures = JSON.parse(readFileSync('companion/evaluation/reference-fixtures.json', 'utf8'));
const f = fixtures.financial;
const breakEven = (fixed, contribution) => contribution > 0 ? Math.ceil(fixed/contribution) : null;
for (const c of f.cases) {
  const contribution = c.price - c.variable;
  assert.equal(contribution, c.contribution);
  assert.equal(breakEven(f.fixed, contribution), c.breakEven);
  assert.equal(contribution*f.volume-f.fixed,c.operatingResult);
}
assert.equal(breakEven(f.fixed,f.nonPositiveCase.price-f.nonPositiveCase.variable), f.nonPositiveCase.breakEven);
let cash = fixtures.cash.opening;
let gap = Math.max(0,-cash);
for (const p of fixtures.cash.periods) {
  cash += p.receipts-p.payments;
  assert.equal(cash,p.closing);
  gap = Math.max(gap,-cash);
}
assert.equal(gap,fixtures.cash.minimumFundingGap);
const rate = (n,d) => d > 0 ? n/d : null;
const counts = fixtures.funnel.counts;
assert.deepEqual(counts.slice(1).map((n,i)=>rate(n,counts[i])),fixtures.funnel.stageRates);
assert.equal(rate(counts.at(-1),counts[0]),fixtures.funnel.overallRate);
assert.equal(rate(0,0),fixtures.funnel.zeroDenominator);
for (const id of fixtures.sourceIds) {
  const chapter = id.slice(2,4);
  const folder = id.startsWith('W-') ? 'worksheets' : 'chapters';
  assert.ok(entries.get('hamrah-karafarini/references/'+folder+'/chapter-'+chapter+'.md')?.includes('('+id+')'), 'Missing fixture source '+id);
}
console.log('PASS reference fixtures: finance, cash, funnel, and '+fixtures.sourceIds.length+' source IDs (not model behavior)');
console.log('PASS portable personal companion ZIP: ' + entries.size + ' verified files, 16 chapters, 280 worksheets');

const venturePaths = ["references/venture-workflows.md","references/calculator-guide.md","scripts/feasibility.py","templates/feasibility-brief.md","templates/cash-flow.csv","templates/customer-interviews.csv","templates/operating-dashboard.csv","templates/risk-register.csv","templates/execution-plan.csv","templates/venture-state.json","templates/investor-brief.md","templates/legal-readiness.md","templates/sop.md"];
for (const name of venturePaths) {
  const key = 'hamrah-karafarini/'+name;
  assert.ok(advanced.get(key)?.trim(), 'Missing venture resource '+name);
  assert.ok(!entries.has(key), 'Personal must not contain '+name);
}
const advancedReadme = advanced.get('hamrah-karafarini/README.md');
assert.match(advancedReadme, /۷۷ فایل/);
assert.doesNotMatch(advancedReadme, /همه‌ی ۴۳ فایل|^# همراه شخصی کارآفرینی/m);
assert.deepEqual(JSON.parse(advanced.get('hamrah-karafarini/templates/venture-state.json')).decisions, []);
for (let i=1;i<=24;i++) assert.ok(evaluation.includes('| V'+String(i).padStart(2,'0')+' |'), 'Missing venture scenario '+i);
const calculator = advanced.get('hamrah-karafarini/scripts/feasibility.py');
function calc(input, failure=false) {
  const run=spawnSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),['-c',calculator],{input:JSON.stringify({period_unit:'month',currency:'TOMAN',...input}),encoding:'utf8',timeout:5000});
  assert.ifError(run.error);
  if (failure) { assert.equal(run.status,2); assert.ok(JSON.parse(run.stderr).error); return; }
  assert.equal(run.status,0,run.stderr);
  return JSON.parse(run.stdout).results;
}
const unit=calc({kind:'unit',price:200000,variable_cost:120000,fixed_cost:8000000,volume:120,capacity:90});
assert.equal(unit.break_even_units,100); assert.equal(Number(unit.operating_result),1600000); assert.equal(unit.break_even_exceeds_capacity,true);
assert.equal(calc({kind:'unit',price:100,variable_cost:100,fixed_cost:50,volume:2}).break_even_units,null);
const cashCalc=calc({kind:'cash',opening:10,periods:[{period:'1',receipts:20,payments:35},{period:'2',receipts:25,payments:12}]});
assert.equal(Number(cashCalc.funding_gap_to_zero),5); assert.equal(Number(cashCalc.closing),8); assert.equal(cashCalc.first_below_reserve,'1');
const marketCalc=calc({kind:'market',reachable_customers:100,conversion_rate:0.2,purchases_per_customer:2,price:100000,capacity_units:30});
assert.equal(Number(marketCalc.expected_demand_units),40); assert.equal(Number(marketCalc.capacity_adjusted_revenue),3000000);
const capacityCalc=calc({kind:'capacity',demand_units:15,resources:[{resource:'a',available_time:120,time_per_unit:6},{resource:'b',available_time:90,time_per_unit:9}]});
assert.equal(capacityCalc.capacity_units,10); assert.deepEqual(capacityCalc.bottlenecks,['b']); assert.equal(Number(capacityCalc.unserved_units),5);
const investmentCalc=calc({kind:'investment',initial_investment:100,discount_rate:0.1,net_cash_flows:[60,60]});
assert.ok(Math.abs(Number(investmentCalc.npv)-4.13223140495868)<1e-9); assert.equal(investmentCalc.first_nonnegative_end_period,2);
const wc=calc({kind:'working_capital',inventory:20,receivables:30,payables:15,days_inventory:20,days_receivable:30,days_payable:10});
assert.equal(Number(wc.operating_working_capital),35); assert.equal(Number(wc.cash_conversion_cycle_days),40);
const customer=calc({kind:'customer_economics',acquisition_spend:2000000,new_customers:10,contribution_per_customer:100000,expected_lifetime_periods:6});
assert.equal(Number(customer.cac),200000); assert.equal(Number(customer.simple_contribution_ltv),600000); assert.equal(Number(customer.ltv_to_cac),3); assert.equal(Number(customer.simple_cac_payback_periods),2);
assert.equal(calc({kind:'customer_economics',acquisition_spend:200,new_customers:0,contribution_per_customer:10}).cac,null);
assert.equal(calc({kind:'funnel',counts:[200,100,40,10]}).overall_rate,'0.05');
assert.equal(calc({kind:'funnel',counts:[0,0]}).overall_rate,null);
calc({kind:'funnel',counts:[2,3]},true); calc({kind:'market',reachable_customers:10,conversion_rate:2,purchases_per_customer:1,price:1,capacity_units:10},true);
// Regression: no invented sales volume; target and break-even capacity are distinct.
const noVolume=calc({kind:'unit',price:200000,variable_cost:120000,fixed_cost:8000000,capacity:120,target_profit:4000000});
assert.equal(noVolume.break_even_units,100);
assert.equal(noVolume.target_units,150);
assert.equal(noVolume.revenue,null);
assert.equal(noVolume.operating_result,null);
assert.equal(noVolume.volume_minus_break_even,null);
assert.equal(noVolume.volume_exceeds_capacity,null);
assert.equal(noVolume.break_even_exceeds_capacity,false);
assert.equal(noVolume.target_exceeds_capacity,true);
assert.equal(Number(noVolume.max_operating_result_within_capacity),1600000);
assert.equal(calc({kind:'unit',price:200000,variable_cost:120000,fixed_cost:8000000,capacity:150,target_profit:4000000}).target_exceeds_capacity,false);
assert.equal(calc({kind:'unit',price:100,variable_cost:100,fixed_cost:50,capacity:0}).target_exceeds_capacity,null);
assert.equal(Number(calc({kind:'unit',price:10,variable_cost:20,fixed_cost:50,capacity:10}).max_operating_result_within_capacity),-50);
calc({kind:'unit',price:100,variable_cost:50,fixed_cost:100,volume:null},true);

function stateCheck(flag,input,failure=false) {
  const run=spawnSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),['-c',calculator,flag],{input:JSON.stringify(input),encoding:'utf8',timeout:5000});
  assert.ifError(run.error);
  if (failure) { assert.equal(run.status,2); assert.ok(JSON.parse(run.stderr).error); return; }
  assert.equal(run.status,0,run.stderr);
  return JSON.parse(run.stdout);
}
const clone = value => JSON.parse(JSON.stringify(value));
const emptyState=JSON.parse(advanced.get('hamrah-karafarini/templates/venture-state.json'));
assert.equal(emptyState.schema_version,2);
assert.equal(stateCheck('--validate-state',emptyState).record_count,0);
const previous={...clone(emptyState),business_id:'sample',updated_at:'2026-12-12',
  facts:[{id:'f1',statement:'Two observed orders',source:'sample log',observed_at:'2026-12-12'}],
  assumptions:[{id:'a1',statement:'More demand may exist'}],
  decisions:[{id:'d1',statement:'Run a small pilot',status:'active',rationale:'Limited evidence',evidence_ids:['f1'],assumption_ids:['a1']}]};
assert.equal(stateCheck('--validate-state',previous).record_count,3);
const current=clone(previous);
current.revision=1;
current.updated_at='2026-12-13';
current.facts.push({id:'f2',statement:'One order reported by second source',source:'second sample log',observed_at:'2026-12-13'});
current.conflicts.push({id:'c1',statement:'Order counts differ',record_ids:['f1','f2'],status:'open'});
current.change_log.push({id:'l1',statement:'Record second source and open discrepancy',changed_at:'2026-12-13',record_ids:['f2','c1']});
assert.deepEqual(stateCheck('--validate-state',current).open_conflict_ids,['c1']);
assert.deepEqual(stateCheck('--validate-transition',{previous,current}).changed_record_ids,['c1','f2']);
const invalid = change => { const copy=clone(current);change(copy);return copy; };
stateCheck('--validate-state',invalid(x=>x.schema_version=1),true);
stateCheck('--validate-state',invalid(x=>x.facts[1].id='a1'),true);
stateCheck('--validate-state',invalid(x=>x.facts[1].observed_at='not-a-date'),true);
stateCheck('--validate-state',invalid(x=>x.decisions[0].evidence_ids=['a1']),true);
stateCheck('--validate-state',invalid(x=>x.conflicts[0].record_ids=['f1','missing']),true);
stateCheck('--validate-state',invalid(x=>x.conflicts[0].status='resolved'),true);
stateCheck('--validate-transition',{previous,current:invalid(x=>x.business_id='other')},true);
stateCheck('--validate-transition',{previous,current:invalid(x=>x.revision=2)},true);
stateCheck('--validate-transition',{previous,current:invalid(x=>x.change_log[0].record_ids=['f2'])},true);
stateCheck('--validate-transition',{previous,current:invalid(x=>x.facts[0].statement='Changed prior evidence')},true);
stateCheck('--validate-transition',{previous,current:invalid(x=>x.decisions[0].statement='Overwrite prior decision')},true);
stateCheck('--validate-transition',{previous,current:invalid(x=>x.assumptions.push({id:'a2',statement:'Unlogged assumption'}))},true);
stateCheck('--validate-transition',{previous,current:invalid(x=>{x.assumptions=[];x.decisions[0].assumption_ids=[];})},true);
const next=clone(current);
next.revision=2;
next.conflicts[0].status='resolved';next.conflicts[0].resolution='Sample logs reconciled';
next.change_log.push({id:'l2',statement:'Document reconciliation',changed_at:'2026-12-13',record_ids:['c1']});
assert.deepEqual(stateCheck('--validate-transition',{previous:current,current:next}).open_conflict_ids,[]);
next.change_log[0].statement='Rewritten history';
stateCheck('--validate-transition',{previous:current,current:next},true);
console.log('PASS venture toolkit: 24 scenarios, 8 calculator modes, state and transition regression checks (not model behavior)');

// The per-file website resources must be byte-identical to their package entries.
for (const [mode, archive] of [['personal', entries], ['advanced', advanced]]) {
  const root = 'public/downloads/hamrah-resources/' + mode + '/';
  const index = readFileSync(root + 'index.md','utf8');
  function walk(dir, prefix='') {
    return readdirSync(dir, {withFileTypes:true}).flatMap(entry => {
      assert.ok(!entry.isSymbolicLink(), 'Generated resources cannot contain symlinks');
      return entry.isDirectory() ? walk(path.join(dir,entry.name),prefix+entry.name+'/') : [prefix+entry.name];
    });
  }
  assert.deepEqual(walk(root).sort(), ['index.md', ...[...archive.keys()].map(k=>k.slice('hamrah-karafarini/'.length))].sort());
  for (const [key, value] of archive) {
    const name = key.slice('hamrah-karafarini/'.length);
    assert.deepEqual(readFileSync(root + name), Buffer.isBuffer(value) ? value : Buffer.from(value,'utf8'), 'Public resource mismatch ' + name);
    assert.ok(index.includes('https://iran-karafarin.com/downloads/hamrah-resources/' + mode + '/' + name));
  }
}
for (const name of ["references/financial-lab.md","references/market-research-protocol.md","references/sector-playbooks.md","references/document-studio.md","references/advisory-board.md","references/workspace-runbook.md","references/worked-case.md","templates/competitor-matrix.csv","templates/market-brief.md","templates/business-plan.md","templates/commercial-proposal.md","templates/sales-plan.md","templates/role-scorecard.md","templates/management-review.md","templates/session-handoff.md"]) {
  assert.ok(advanced.get('hamrah-karafarini/'+name)?.trim(), 'Missing workshop resource '+name);
  assert.ok(!entries.has('hamrah-karafarini/'+name));
}
const workbook = advanced.get('hamrah-karafarini/templates/financial-model.xlsx');
assert.ok(Buffer.isBuffer(workbook) && workbook.subarray(0,2).toString() === 'PK');
const wbCheck = spawnSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['scripts/test-financial-workbook.py'], {input: workbook, timeout: 5000, encoding:'utf8'});
assert.ifError(wbCheck.error);
assert.equal(wbCheck.status,0,wbCheck.stderr);
console.log(wbCheck.stdout.trim());
console.log('PASS public resource parity and 60 designed scenarios (not model behavior)');
