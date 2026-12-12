/* People Ops v0.4 - game libraries. All people, companies and events are fictional. */
(function (root) {
  'use strict';
  var D = {};

  D.COMPANY = { en: 'Baan Rao Services', th: 'บ้านเรา เซอร์วิสเซส', note: 'Fictional B2B services company' };

  D.DEPTS = {
    exec: { en: 'CEO Office', th: 'สำนักงานประธานบริหาร', color: '#172629', tint: 'rgba(23,38,41,.05)' },
    sales: { en: 'Sales', th: 'ฝ่ายขาย', color: '#B4953F', tint: 'rgba(180,149,63,.10)' },
    delivery: { en: 'Delivery', th: 'ฝ่ายส่งมอบงาน', color: '#2F6F8F', tint: 'rgba(47,111,143,.09)' },
    fin: { en: 'Finance', th: 'ฝ่ายการเงิน', color: '#4F7942', tint: 'rgba(79,121,66,.10)' },
    hr: { en: 'HR & Admin', th: 'ฝ่ายบุคคลและธุรการ', color: '#8A5A83', tint: 'rgba(138,90,131,.10)' },
    it: { en: 'IT', th: 'ฝ่ายไอที', color: '#4F5D8C', tint: 'rgba(79,93,140,.10)' },     /* v0.13.1: its own group once an IT seat reports to the CEO or to an IT Manager */
    co: { en: 'CEO Office', th: 'สำนักงานประธานบริหาร', color: '#3B4B4E', tint: 'rgba(23,38,41,.07)' }   /* v0.13.1: the seats that work for the CEO directly (the CEO's own record stays 'exec') */
  };
  D.DEPT_ORDER = ['sales', 'delivery', 'fin', 'hr'];

  D.LEVELS = [
    { en: 'None', th: 'ยังไม่มี' }, { en: 'Novice', th: 'เริ่มต้น' }, { en: 'Developing', th: 'กำลังพัฒนา' },
    { en: 'Capable', th: 'ทำได้ดี' }, { en: 'Skilled', th: 'ชำนาญ' }, { en: 'Expert', th: 'เชี่ยวชาญ' }
  ];
  D.TIERS = [null,
    { en: 'Gut feel', th: 'ทำตามความรู้สึก' },
    { en: 'Trained', th: 'ฝึกจนเป็นระบบ' },
    { en: 'Embedded', th: 'เขียนเป็นนโยบาย' }
  ];
  D.LEARN_BLOCKS = 4;
  D.EMBED_BLOCKS = 3;

  /* ---------- skills (22). cat: core = anyone, lead = people leaders, func = one job family ---------- */
  D.SKILLS = [
    { id: 'com', cat: 'core', en: 'Communication', th: 'การสื่อสาร',
      practice: { en: 'Clear Messaging', th: 'การสื่อสารที่ชัดเจน', fx: 'Uncertainty fades faster and town halls land harder.' } },
    { id: 'int', cat: 'core', en: 'Interpersonal', th: 'มนุษยสัมพันธ์',
      practice: { en: 'Skip-level 1:1s', th: 'การพูดคุยตัวต่อตัวข้ามระดับ', fx: '1:1s build more trust and reveal more about the person.', ritual: 'One skip-level 1:1 block every second week.' } },
    { id: 'pln', cat: 'core', en: 'Planning & Organising', th: 'การวางแผนและจัดการงาน',
      practice: { en: 'Weekly Planning', th: 'การวางแผนงานรายสัปดาห์', fx: 'Overload hurts less. Planning tasks fail less often.' } },
    { id: 'prb', cat: 'core', en: 'Problem Solving', th: 'การแก้ปัญหา',
      practice: { en: 'Root Cause Review', th: 'การวิเคราะห์หาสาเหตุราก', fx: 'A failed task teaches: better odds on that task the week after.' } },
    { id: 'ana', cat: 'core', en: 'Analytical Thinking', th: 'การคิดเชิงวิเคราะห์',
      practice: { en: 'Evidence-based Review', th: 'การประเมินด้วยข้อมูล', fx: 'Odds ranges on key moments are much narrower.' } },
    { id: 'adp', cat: 'core', en: 'Adaptability', th: 'การปรับตัวและเรียนรู้',
      practice: { en: 'Change Playbook', th: 'คู่มือบริหารการเปลี่ยนแปลง', fx: 'Moves, exits and shocks raise less uncertainty.' } },
    { id: 'dig', cat: 'core', en: 'Digital Literacy', th: 'ทักษะดิจิทัล',
      practice: { en: 'Digital Basics', th: 'พื้นฐานดิจิทัลทั้งองค์กร', fx: 'Required for IT upgrades beyond Basic IT.' } },
    { id: 'coa', cat: 'lead', en: 'Coaching', th: 'การโค้ชและสอนงาน',
      practice: { en: 'Coaching Method', th: 'วิธีโค้ชอย่างเป็นระบบ', fx: 'Coach blocks give 50% more skill growth.' } },
    { id: 'led', cat: 'lead', en: 'Leadership', th: 'ภาวะผู้นำ',
      practice: { en: 'Delegation Framework', th: 'กรอบการมอบหมายงาน', fx: 'Events you delegate get better odds.' } },
    { id: 'dec', cat: 'lead', en: 'Decision Making', th: 'การตัดสินใจ',
      practice: { en: 'Decision Log', th: 'บันทึกการตัดสินใจ', fx: 'Retention talks and counter-offers work more often.' } },
    { id: 'str', cat: 'lead', en: 'Strategic Thinking', th: 'การคิดเชิงกลยุทธ์',
      practice: { en: 'Strategy Cycle', th: 'วงจรทบทวนกลยุทธ์', fx: 'Your strategy work lifts alignment more.', ritual: 'A 2-block strategy review every quarter.' } },
    { id: 'cfm', cat: 'lead', en: 'Conflict Management', th: 'การจัดการความขัดแย้ง',
      practice: { en: 'Mediation Protocol', th: 'ขั้นตอนการไกล่เกลี่ย', fx: 'Mediation succeeds far more often.' } },
    { id: 'neg', cat: 'func', fams: ['sales', 'fin', 'hr'], en: 'Negotiation', th: 'การเจรจาต่อรอง',
      practice: { en: 'Deal Desk', th: 'โต๊ะกลางพิจารณาดีล', fx: 'Negotiation tasks and deal events succeed more.' } },
    { id: 'sel', cat: 'func', fams: ['sales'], en: 'Selling', th: 'การขาย',
      practice: { en: 'Pipeline Discipline', th: 'วินัยการบริหารโอกาสขาย', fx: 'Selling tasks succeed more.' } },
    { id: 'cus', cat: 'func', fams: ['sales', 'delivery'], en: 'Client Care', th: 'การดูแลลูกค้า',
      practice: { en: 'Service Standards', th: 'มาตรฐานการดูแลลูกค้า', fx: 'Client tasks and client events succeed more.' } },
    { id: 'pjm', cat: 'func', fams: ['delivery'], en: 'Project Management', th: 'การบริหารโครงการ',
      practice: { en: 'Stage Gates', th: 'จุดตรวจโครงการ', fx: 'Project tasks succeed more.' } },
    { id: 'svc', cat: 'func', fams: ['delivery'], en: 'Service Delivery', th: 'การส่งมอบงานบริการ',
      practice: { en: 'Quality Checklist', th: 'รายการตรวจคุณภาพงาน', fx: 'Delivery tasks succeed more.' } },
    { id: 'fin', cat: 'func', fams: ['fin'], en: 'Financial Acumen', th: 'ความเข้าใจด้านการเงิน',
      practice: { en: 'Budget Control', th: 'การควบคุมงบประมาณ', fx: 'Finance tasks and bank events succeed more.' } },
    { id: 'acc', cat: 'func', fams: ['fin'], en: 'Accounting & Compliance', th: 'บัญชีและการปฏิบัติตามกฎระเบียบ',
      practice: { en: 'Month-end Close', th: 'การปิดบัญชีรายเดือน', fx: 'Accounting tasks and audits succeed more.' } },
    { id: 'tal', cat: 'func', fams: ['hr'], en: 'Talent Acquisition', th: 'การสรรหาบุคลากร', also: 'ana',
      practice: { en: 'Structured Interview', th: 'การสัมภาษณ์แบบมีโครงสร้าง', fx: 'Interviews read hidden traits accurately and correct inflated CVs.' } },
    { id: 'ldv', cat: 'func', fams: ['hr'], en: 'People Development', th: 'การพัฒนาบุคลากร',
      practice: { en: 'Individual Development Plans', th: 'แผนพัฒนารายบุคคล (IDP)', fx: 'Everyone\'s skills grow faster.' } },
    { id: 'erl', cat: 'func', fams: ['hr'], en: 'Employee Relations', th: 'แรงงานสัมพันธ์',
      practice: { en: 'Grievance Procedure', th: 'ขั้นตอนรับเรื่องร้องทุกข์', fx: 'Bad interactions do less damage. Labour visits go better.' } }
  ];
  D.SKILL = {};
  D.SKILLS.forEach(function (s) { D.SKILL[s.id] = s; });

  /* ---------- traits (22). score(h) uses hidden Big Five dials as -1..1: o c e a s ---------- */
  D.TRAITS = [
    { id: 'nosy', en: 'Nosy (the good kind)', th: 'ชอบเผือก', tone: 'good', w: { e: .45, o: .35, a: .2 },
      fx: 'Spreads friendly news. Bonds the team, especially with other ชอบเผือก people.' },
    { id: 'gossip', en: 'Gossip', th: 'ขี้นินทา', tone: 'bad', w: { e: .55, a: -.45 },
      fx: 'Talks people down when idle or when things are uncertain. Builds a clique, drags alignment.' },
    { id: 'friendly', en: 'Friendly', th: 'เฟรนด์ลี่', tone: 'good', w: { e: .5, a: .5 },
      fx: 'Talks to more people, including other departments.' },
    { id: 'carrier', en: 'Team Carrier', th: 'เดอะแบก', tone: 'good', w: { c: .55, a: .45 },
      fx: 'Quietly rescues teammates\' failed tasks. Pays for it in stress.' },
    { id: 'krengjai', en: 'Over-considerate', th: 'ขี้เกรงใจ', tone: 'mixed', w: { a: .7, e: -.3 },
      fx: 'Never says no and hides problems. Stress stays invisible until you earn trust.' },
    { id: 'hothead', en: 'Hot-headed', th: 'หัวร้อน', tone: 'bad', w: { s: -.6, a: -.4 },
      fx: 'Blows up under stress. Damages ties fast.' },
    { id: 'stickler', en: 'Stickler', th: 'เจ้าระเบียบ', tone: 'mixed', w: { c: .6, o: -.4 },
      fx: 'Fewer routine failures. Dislikes change.' },
    { id: 'private', en: 'Keeps to Self', th: 'โลกส่วนตัวสูง', tone: 'mixed', w: { e: -1 },
      fx: 'Few interactions. Gossip does not reach them. Easy to overlook.' },
    { id: 'ego', en: 'Big Ego', th: 'อีโก้สูง', tone: 'bad', w: { a: -.55, s: .45 },
      fx: 'Confident in big moments. Hard to coach, clashes with other egos.' },
    { id: 'gogetter', en: 'Go-getter', th: 'สายลุย', tone: 'good', w: { e: .4, c: .35, o: .25 },
      fx: 'Better odds in key moments. Learns fast, burns hot.' },
    { id: 'meticulous', en: 'Meticulous', th: 'ละเอียดรอบคอบ', tone: 'good', w: { c: .75, s: .25 },
      fx: 'Routine tasks rarely fail.' },
    { id: 'easygoing', en: 'Easygoing', th: 'สบายๆ ชิลๆ', tone: 'mixed', w: { s: .6, c: -.4 },
      fx: 'Stress slides off. Effort is a little lower.' },
    { id: 'worrier', en: 'Worrier', th: 'ขี้กังวล', tone: 'mixed', w: { s: -.65, c: .35 },
      fx: 'Careful, but stress builds quickly.' },
    { id: 'calm', en: 'Calm', th: 'ใจเย็น', tone: 'good', w: { s: .6, a: .4 },
      fx: 'Tolerates difficult people. Cools conflicts down.' },
    { id: 'creative', en: 'Idea Machine', th: 'ไอเดียกระฉูด', tone: 'good', w: { o: .8, e: .2 },
      fx: 'Strong at problem solving. Loses heart on pure routine work.' },
    { id: 'mentor', en: 'Natural Mentor', th: 'ชอบสอนงาน', tone: 'good', w: { a: .4, c: .3, e: .3 },
      fx: 'Teammates around them grow faster. Good manager material.' },
    { id: 'envious', en: 'Envious', th: 'ขี้อิจฉา', tone: 'bad', w: { a: -.5, s: -.5 },
      fx: 'Takes other people\'s raises and promotions personally.' },
    { id: 'straight', en: 'Straight Talker', th: 'ตรงไปตรงมา', tone: 'mixed', w: { c: .5, a: -.5 },
      fx: 'Tells you the truth, so problems surface early. Bruises the ขี้เกรงใจ types.' },
    { id: 'politician', en: 'Office Politician', th: 'สายประจบ', tone: 'bad', w: { e: .6, a: -.2, c: -.2 },
      fx: 'Always visible, always recommended for promotion. Visibility is not performance.' },
    { id: 'slacker', en: 'Slacker', th: 'ชอบอู้งาน', tone: 'bad', w: { c: -.8, s: .2 },
      fx: 'Coasts unless someone is watching.' },
    { id: 'dedicated', en: 'Dedicated', th: 'ทุ่มเท', tone: 'good', w: { c: .6, e: -.2, s: .2 },
      fx: 'Steady effort. Stays loyal longer.' },
    { id: 'restless', en: 'Easily Bored', th: 'ขี้เบื่อ', tone: 'mixed', w: { o: .55, c: -.45 },
      fx: 'Needs variety. Leaves sooner than most.' }
  ];
  D.TRAIT = {};
  D.TRAITS.forEach(function (t) { D.TRAIT[t.id] = t; });

  /* ---------- task templates ----------
     t(name, skill, required level, hours a week, link, counterpart dept, kind, amount, meter/target, auto)
     link: pooled (works alone) | sequential (hands over to) | reciprocal (works back and forth with)
     kind: sell (THB of new deals) | deliver (THB of capacity) | boost (multiplier for a dept) | protect (failure damages a meter) | lead (manages the team) */
  function t(name, skill, req, hrs, link, wth, kind, amt, target, auto) {
    return { name: name, skill: skill, req: req, hrs: hrs, link: link, with: wth || null, kind: kind, amt: amt || 0, target: target || null, auto: !!auto };
  }
  D.CEO_TASKS = [
    { id: 'strategy', name: 'Strategy & direction', skill: 'str', need: 2, meter: 'strategy', why: 'Keeps every team aligned. Skip it and alignment drifts down everywhere.', fx: 'every task ±1% next week' },
    { id: 'clients', name: 'Key client relationships', skill: 'cus', need: 2, meter: 'keyClient', why: 'Protects demand. Skip it and sales soften.', fx: 'selling and client-care tasks ±3% next week, client moments ±4%' },
    { id: 'bank', name: 'Bank & investor relations', skill: 'fin', need: 1, meter: 'bank', why: 'Sets your credit line, the cushion before cash runs out.', fx: 'cash-protecting tasks ±3% next week, finance moments ±5%' },
    { id: 'mgmt', name: 'Management meeting', skill: 'led', need: 1, meter: 'rhythm', why: 'Keeps department heads working with each other.', fx: 'hand-offs and back-and-forth tasks ±3% next week' }
  ];
  /* own work past the need: one block over gives the buff, two or more over adds a risk */
  D.OWN_PLUS = {
    strategy: { buff: 'Alignment rises faster', risk: 'Direction keeps changing: uncertainty up' },
    clients: { buff: 'Chance of extra deals, key accounts happier', risk: 'Account managers feel bypassed: Sales morale down' },
    bank: { buff: 'Credit line up', risk: 'The bank asks questions: audit risk' },
    mgmt: { buff: 'Hand-offs fail less', risk: 'Managers lose working hours: their load up' }
  };
  D.OWN_SHORT = { strategy: 'strategy', clients: 'client relationships', bank: 'the bank', mgmt: 'management meetings' };

  D.POS = {
    ceo: { title: 'Chief Executive Officer', th: 'ประธานเจ้าหน้าที่บริหาร', fam: 'exec', dept: 'exec', lvl: 6, mgr: true, salary: 0, tasks: [] },

    head_sales: { title: 'Head of Sales', th: 'หัวหน้าฝ่ายขาย', fam: 'sales', dept: 'sales', lvl: 5, mgr: true, salary: 110000, tasks: [
      t('Lead the sales team', 'led', 3, 10, 'pooled', null, 'lead'),
      t('Pipeline review', 'ana', 2, 6, 'pooled', null, 'boost', .02, 'sales'),
      t('Close key deals', 'neg', 3, 12, 'reciprocal', 'fin', 'sell', 66000),
      t('Capacity planning with Delivery', 'pln', 2, 5, 'reciprocal', 'delivery', 'boost', .015, 'delivery'),
      t('Pricing alignment with Finance', 'neg', 2, 4, 'reciprocal', 'fin', 'boost', .01, 'sales')] },
    sr_ae: { title: 'Senior Account Executive', th: 'ผู้บริหารงานขายอาวุโส', fam: 'sales', dept: 'sales', lvl: 4, salary: 70000, tasks: [
      t('Prospecting', 'sel', 3, 10, 'pooled', null, 'sell', 44000),
      t('Negotiate and close deals', 'neg', 3, 14, 'reciprocal', 'fin', 'sell', 66000),
      t('Handover to Delivery', 'com', 2, 5, 'sequential', 'delivery', 'boost', .012, 'delivery'),
      t('Key account care', 'cus', 3, 9, 'pooled', null, 'protect', 1.5, 'client')] },
    ae: { title: 'Account Executive', th: 'ผู้บริหารงานขาย', fam: 'sales', dept: 'sales', lvl: 3, salary: 48000, tasks: [
      t('Prospecting', 'sel', 2, 12, 'pooled', null, 'sell', 34000),
      t('Negotiate and close deals', 'neg', 2, 12, 'reciprocal', 'fin', 'sell', 44000),
      t('Handover to Delivery', 'com', 2, 6, 'sequential', 'delivery', 'boost', .01, 'delivery'),
      t('Account care', 'cus', 2, 8, 'pooled', null, 'protect', 1, 'client')] },
    sales_coord: { title: 'Sales Coordinator', th: 'เจ้าหน้าที่ประสานงานขาย', fam: 'sales', dept: 'sales', lvl: 2, salary: 32000, tasks: [
      t('Proposal preparation', 'pln', 2, 14, 'pooled', null, 'boost', .02, 'sales'),
      t('CRM upkeep', 'dig', 2, 10, 'pooled', null, 'protect', .5, 'client', true),
      t('Invoice requests to Finance', 'com', 1, 8, 'sequential', 'fin', 'protect', 1, 'cash', true),
      t('Sales reporting', 'ana', 1, 6, 'pooled', null, 'boost', .008, 'sales', true)] },

    head_delivery: { title: 'Head of Delivery', th: 'หัวหน้าฝ่ายส่งมอบงาน', fam: 'delivery', dept: 'delivery', lvl: 5, mgr: true, salary: 110000, tasks: [
      t('Lead the delivery team', 'led', 3, 12, 'pooled', null, 'lead'),
      t('Capacity planning with Sales', 'pln', 3, 5, 'reciprocal', 'sales', 'boost', .02, 'delivery'),
      t('Client escalations', 'cus', 3, 8, 'pooled', null, 'protect', 2, 'client'),
      t('Delivery quality', 'ana', 2, 6, 'pooled', null, 'protect', 1, 'client'),
      t('Margin review with Finance', 'fin', 2, 4, 'reciprocal', 'fin', 'protect', 1, 'cash')] },
    pm: { title: 'Project Manager', th: 'ผู้จัดการโครงการ', fam: 'delivery', dept: 'delivery', lvl: 4, salary: 70000, tasks: [
      t('Project planning', 'pjm', 3, 14, 'pooled', null, 'boost', .035, 'delivery'),
      t('Client management', 'cus', 3, 10, 'pooled', null, 'protect', 1.5, 'client'),
      t('Scope talks with Sales', 'neg', 2, 5, 'reciprocal', 'sales', 'boost', .01, 'sales'),
      t('Staffing requests to HR', 'com', 2, 3, 'sequential', 'hr', 'boost', .006, 'delivery'),
      t('Project reporting', 'pjm', 2, 6, 'pooled', null, 'protect', .6, 'cash', true)] },
    sr_consultant: { title: 'Senior Consultant', th: 'ที่ปรึกษาอาวุโส', fam: 'delivery', dept: 'delivery', lvl: 4, salary: 70000, tasks: [
      t('Deliver complex client work', 'svc', 3, 22, 'pooled', null, 'deliver', 86000),
      t('Quality review', 'ana', 3, 7, 'pooled', null, 'protect', 1.2, 'client'),
      t('Mentor juniors', 'coa', 2, 5, 'pooled', null, 'boost', .012, 'delivery'),
      t('Solution input for Sales', 'cus', 2, 4, 'reciprocal', 'sales', 'boost', .012, 'sales')] },
    consultant: { title: 'Consultant', th: 'ที่ปรึกษา', fam: 'delivery', dept: 'delivery', lvl: 3, salary: 48000, tasks: [
      t('Deliver client work', 'svc', 2, 26, 'pooled', null, 'deliver', 62000),
      t('Client updates', 'com', 2, 6, 'pooled', null, 'protect', .8, 'client'),
      t('Timesheets to Finance', 'pln', 1, 3, 'sequential', 'fin', 'protect', .5, 'cash', true),
      t('Internal QA support', 'ana', 1, 3, 'pooled', null, 'boost', .004, 'delivery')] },

    fin_mgr: { title: 'Finance Manager', th: 'ผู้จัดการฝ่ายการเงิน', fam: 'fin', dept: 'fin', lvl: 5, mgr: true, salary: 95000, tasks: [
      t('Lead the finance team', 'led', 2, 6, 'pooled', null, 'lead'),
      t('Budget and forecast', 'fin', 3, 10, 'pooled', null, 'protect', 2, 'cash'),
      t('Pricing approval for Sales', 'fin', 3, 6, 'reciprocal', 'sales', 'boost', .02, 'sales'),
      t('Cash management', 'fin', 3, 8, 'pooled', null, 'protect', 2.5, 'cash'),
      t('Audit readiness', 'acc', 3, 6, 'pooled', null, 'protect', 2, 'compliance')] },
    accountant: { title: 'Accountant', th: 'นักบัญชี', fam: 'fin', dept: 'fin', lvl: 3, salary: 48000, tasks: [
      t('Bookkeeping', 'acc', 2, 18, 'pooled', null, 'protect', 1.5, 'compliance', true),
      t('Tax and filings', 'acc', 3, 8, 'pooled', null, 'protect', 2.5, 'compliance'),
      t('Billing from timesheets', 'acc', 2, 8, 'sequential', 'delivery', 'protect', 2, 'cash', true),
      t('Expense checks', 'fin', 2, 4, 'pooled', null, 'protect', .8, 'cash')] },
    fin_officer: { title: 'Finance Officer', th: 'เจ้าหน้าที่การเงิน', fam: 'fin', dept: 'fin', lvl: 2, salary: 32000, tasks: [
      t('Collections', 'neg', 2, 12, 'sequential', 'sales', 'protect', 2.5, 'cash'),
      t('Payables and payroll run', 'acc', 2, 12, 'sequential', 'hr', 'protect', 1.2, 'people', true),
      t('Expense claims', 'dig', 1, 8, 'pooled', null, 'protect', .5, 'cash', true),
      t('Vendor checks', 'ana', 1, 6, 'pooled', null, 'protect', .5, 'cash')] },

    hr_mgr: { title: 'HR Manager', th: 'ผู้จัดการฝ่ายบุคคล', fam: 'hr', dept: 'hr', lvl: 5, mgr: true, salary: 90000, tasks: [
      t('Lead HR and admin', 'led', 2, 5, 'pooled', null, 'lead'),
      t('Employee relations', 'erl', 3, 8, 'pooled', null, 'protect', 2, 'people'),
      t('Performance cycle', 'ldv', 2, 6, 'pooled', null, 'boost', .008, 'all'),
      t('Hiring', 'tal', 2, 8, 'pooled', null, 'protect', 1, 'people'),
      t('Workforce planning with Delivery', 'pln', 2, 6, 'reciprocal', 'delivery', 'boost', .01, 'delivery'),
      t('Labour compliance', 'erl', 2, 4, 'pooled', null, 'protect', 1.5, 'compliance')] },
    hr_officer: { title: 'HR Officer', th: 'เจ้าหน้าที่ฝ่ายบุคคล', fam: 'hr', dept: 'hr', lvl: 2, salary: 34000, tasks: [
      t('Payroll data and benefits', 'pln', 2, 10, 'sequential', 'fin', 'protect', 1, 'people', true),
      t('Onboarding and records', 'dig', 1, 10, 'pooled', null, 'protect', .6, 'compliance', true),
      t('Hiring support', 'tal', 1, 8, 'pooled', null, 'protect', .6, 'people'),
      t('Staff queries', 'com', 2, 8, 'pooled', null, 'protect', .8, 'people')] },
    secretary: { title: 'Secretary to the CEO', th: 'เลขานุการผู้บริหาร', fam: 'hr', dept: 'co', lvl: 2, salary: 30000, tasks: [
      t('CEO calendar and meetings', 'pln', 2, 16, 'pooled', null, 'protect', .5, 'people', true),
      t('Correspondence and follow-ups', 'com', 2, 12, 'pooled', null, 'protect', .4, 'people'),
      t('Travel and visitors', 'pln', 1, 8, 'pooled', null, 'protect', .3, 'people', true)] },
    admin_it: { title: 'Admin & IT Officer', th: 'เจ้าหน้าที่ธุรการและไอที', fam: 'hr', dept: 'hr', lvl: 2, salary: 32000, tasks: [
      t('IT support', 'dig', 2, 14, 'pooled', null, 'boost', .01, 'all'),
      t('Office admin', 'pln', 1, 10, 'pooled', null, 'protect', .4, 'people', true),
      t('Vendor management', 'neg', 1, 8, 'pooled', null, 'protect', .6, 'cash'),
      t('Equipment and access', 'dig', 1, 6, 'pooled', null, 'boost', .004, 'all', true)] },
    ta_specialist: { title: 'Talent Acquisition Specialist', th: 'ผู้เชี่ยวชาญด้านการสรรหา', fam: 'hr', dept: 'hr', lvl: 3, salary: 50000, tasks: [
      t('Sourcing', 'tal', 3, 14, 'pooled', null, 'protect', .8, 'people'),
      t('Interviews and assessment', 'tal', 3, 10, 'pooled', null, 'protect', .8, 'people'),
      t('Hiring analytics', 'ana', 2, 6, 'pooled', null, 'boost', .004, 'all'),
      t('Employer brand', 'com', 2, 8, 'pooled', null, 'boost', .004, 'all')] },
    ld_specialist: { title: 'Learning & Development Specialist', th: 'ผู้เชี่ยวชาญด้านการพัฒนาบุคลากร', fam: 'hr', dept: 'hr', lvl: 3, salary: 50000, tasks: [
      t('Training programmes', 'ldv', 3, 16, 'pooled', null, 'boost', .012, 'all'),
      t('Coaching clinics', 'coa', 2, 10, 'pooled', null, 'boost', .008, 'all'),
      t('Skills tracking', 'ana', 2, 6, 'pooled', null, 'boost', .004, 'all', true),
      t('Onboarding design', 'pln', 2, 6, 'pooled', null, 'protect', .6, 'people')] },
    it_mgr: { title: 'IT Manager', th: 'ผู้จัดการฝ่ายไอที', fam: 'hr', dept: 'it', lvl: 5, mgr: true, salary: 90000, tasks: [
      t('Lead the IT team', 'led', 2, 5, 'pooled', null, 'lead'),
      t('Systems plan and budget', 'dig', 3, 8, 'pooled', null, 'boost', .012, 'all'),
      t('Security and access', 'dig', 3, 6, 'pooled', null, 'protect', 1.5, 'compliance'),
      t('Vendors and licences', 'neg', 2, 6, 'pooled', null, 'protect', 1, 'people'),
      t('Systems work with Delivery', 'prb', 2, 6, 'reciprocal', 'delivery', 'boost', .01, 'delivery')] },
    it_specialist: { title: 'IT Specialist', th: 'ผู้เชี่ยวชาญด้านไอที', fam: 'hr', dept: 'it', lvl: 3, salary: 55000, tasks: [
      t('Systems upkeep', 'dig', 3, 16, 'pooled', null, 'boost', .014, 'all'),
      t('Process automation', 'prb', 2, 10, 'pooled', null, 'boost', .01, 'all'),
      t('Data and reports', 'ana', 2, 8, 'pooled', null, 'boost', .006, 'all', true),
      t('Security checks', 'dig', 2, 4, 'pooled', null, 'protect', 1, 'compliance')] },
    branch_mgr: { title: 'Branch Manager', th: 'ผู้จัดการสาขา', fam: 'sales', dept: 'sales', lvl: 5, mgr: true, salary: 100000, tasks: [
      t('Lead the branch', 'led', 3, 10, 'pooled', null, 'lead'),
      t('Close local deals', 'neg', 3, 10, 'reciprocal', 'fin', 'sell', 55000),
      t('Local client care', 'cus', 2, 8, 'pooled', null, 'protect', 1.5, 'client'),
      t('Branch planning with head office', 'pln', 2, 6, 'reciprocal', 'delivery', 'boost', .015, 'delivery')] },
    team_lead_delivery: { title: 'Delivery Team Lead', th: 'หัวหน้าทีมส่งมอบงาน', fam: 'delivery', dept: 'delivery', lvl: 4, mgr: true, salary: 78000, tasks: [
      t('Lead the team', 'led', 2, 10, 'pooled', null, 'lead'),
      t('Deliver complex client work', 'svc', 3, 16, 'pooled', null, 'deliver', 62000),
      t('Coach the team', 'coa', 2, 6, 'pooled', null, 'boost', .015, 'delivery'),
      t('Client management', 'cus', 2, 6, 'pooled', null, 'protect', 1, 'client')] },
    team_lead_sales: { title: 'Sales Team Lead', th: 'หัวหน้าทีมขาย', fam: 'sales', dept: 'sales', lvl: 4, mgr: true, salary: 78000, tasks: [
      t('Lead the team', 'led', 2, 10, 'pooled', null, 'lead'),
      t('Negotiate and close deals', 'neg', 3, 14, 'reciprocal', 'fin', 'sell', 60000),
      t('Coach the team', 'coa', 2, 6, 'pooled', null, 'boost', .015, 'sales'),
      t('Key account care', 'cus', 2, 8, 'pooled', null, 'protect', 1.2, 'client')] },
    cs_manager: { title: 'Customer Success Manager', th: 'ผู้จัดการดูแลความสำเร็จของลูกค้า', fam: 'delivery', dept: 'delivery', lvl: 3, salary: 55000, tasks: [
      t('Client health checks', 'cus', 3, 16, 'pooled', null, 'protect', 2.2, 'client'),
      t('Renewals with Sales', 'neg', 2, 10, 'reciprocal', 'sales', 'sell', 30000),
      t('Client feedback to Delivery', 'com', 2, 6, 'sequential', 'delivery', 'boost', .012, 'delivery'),
      t('Client reporting', 'ana', 2, 6, 'pooled', null, 'protect', .6, 'client', true)] }
  };
  D.HIREABLE = ['ae', 'sr_ae', 'sales_coord', 'team_lead_sales', 'consultant', 'sr_consultant', 'pm', 'team_lead_delivery', 'cs_manager',
    'accountant', 'fin_officer', 'hr_officer', 'secretary', 'admin_it', 'ta_specialist', 'ld_specialist', 'it_specialist'];
  /* v0.13.1: a head job can be opened too. In a department that already has a head it is a second head: it reports to the CEO and stays in that department. */
  D.HEAD_JOBS = { sales: 'head_sales', delivery: 'head_delivery', fin: 'fin_mgr', hr: 'hr_mgr', it: 'it_mgr' };
  D.OPEN_ORDER = ['co', 'sales', 'delivery', 'fin', 'hr', 'it'];

  /* starting org: [position key, template, reports to] */
  D.START_ORG = [
    ['hs', 'head_sales', 'ceo'], ['sa1', 'sr_ae', 'hs'], ['sa2', 'sr_ae', 'hs'], ['ae1', 'ae', 'hs'], ['ae2', 'ae', 'hs'], ['sc', 'sales_coord', 'hs'],
    ['hd', 'head_delivery', 'ceo'], ['pm1', 'pm', 'hd'], ['pm2', 'pm', 'hd'], ['sc1', 'sr_consultant', 'hd'], ['sc2', 'sr_consultant', 'hd'],
    ['c1', 'consultant', 'hd'], ['c2', 'consultant', 'hd'], ['c3', 'consultant', 'hd'], ['c4', 'consultant', 'hd'],
    ['fm', 'fin_mgr', 'ceo'], ['ac1', 'accountant', 'fm'], ['ac2', 'accountant', 'fm'], ['fo', 'fin_officer', 'fm'],
    ['hm', 'hr_mgr', 'ceo'], ['ho', 'hr_officer', 'hm'], ['ad', 'admin_it', 'hm'], ['ta', 'ta_specialist', 'hm']
  ];
  D.START_VACANT = { ta: true };
  /* v0.8: a smaller start: 12 seats, 10 people (two seats open at random) */
  D.START_ORG_SMALL = [
    ['hs', 'head_sales', 'ceo'], ['sa1', 'sr_ae', 'hs'], ['ae1', 'ae', 'hs'],
    ['hd', 'head_delivery', 'ceo'], ['pm1', 'pm', 'hd'], ['sc2', 'sr_consultant', 'hd'], ['c1', 'consultant', 'hd'], ['c2', 'consultant', 'hd'], ['c3', 'consultant', 'hd'],
    ['fm', 'fin_mgr', 'ceo'], ['ac1', 'accountant', 'fm'],
    ['hm', 'hr_mgr', 'ceo']
  ];

  /* a few authored people so the opening has stories in it; everyone else is random */
  D.AUTHORED = {
    hs: { name: 'Pakorn T.', d: { o: 55, c: 52, e: 88, a: 24, s: 74 }, traits: ['ego', 'politician'],
      skills: { neg: 4, sel: 4, led: 1, ana: 2, pln: 2, com: 3 } },
    sc2: { name: 'Orawan P.', d: { o: 62, c: 74, e: 34, a: 78, s: 76 }, traits: ['mentor', 'calm', 'private'],
      skills: { svc: 4, ana: 3, coa: 4, cus: 3, led: 3, com: 3 } },
    c2: { name: 'Kittisak B.', d: { o: 50, c: 38, e: 82, a: 22, s: 46 }, traits: ['gossip', 'slacker'],
      skills: { svc: 2, com: 3, pln: 1, ana: 1 } },
    c3: { name: 'Lalita D.', d: { o: 44, c: 72, e: 30, a: 90, s: 40 }, traits: ['krengjai', 'carrier'],
      skills: { svc: 3, com: 2, pln: 2, ana: 2 } },
    ac1: { name: 'Ratana K.', d: { o: 70, c: 60, e: 80, a: 66, s: 60 }, traits: ['nosy', 'friendly'],
      skills: { acc: 3, fin: 2, dig: 2, com: 3 } },
    fo: { name: 'Napat J.', d: { o: 72, c: 48, e: 78, a: 62, s: 55 }, traits: ['nosy', 'restless'],
      skills: { neg: 2, acc: 2, dig: 2, ana: 1 } },
    pm1: { name: 'Decha L.', d: { o: 40, c: 70, e: 60, a: 30, s: 30 }, traits: ['hothead', 'straight'],
      skills: { pjm: 4, cus: 2, neg: 2, com: 2, pln: 3 } },
    hm: { name: 'Varaporn N.', d: { o: 58, c: 66, e: 62, a: 70, s: 64 }, traits: ['friendly', 'dedicated'],
      skills: { led: 3, erl: 3, ldv: 2, tal: 2, pln: 2, int: 3, com: 3 } }
  };

  D.NAMES = ['Anan K.', 'Busaba S.', 'Chaiwat P.', 'Darunee T.', 'Ekkachai W.', 'Fahsai R.', 'Ganda M.', 'Hathai N.', 'Itthipol C.', 'Jiraporn L.',
    'Manop S.', 'Somsak V.', 'Thanya A.', 'Udom H.', 'Wichai Y.', 'Yada S.', 'Anucha M.', 'Chanida O.', 'Malee R.', 'Narong P.',
    'Pimchanok W.', 'Sarawut K.', 'Tassanee B.', 'Vichai D.', 'Arisa J.', 'Boonchai L.', 'Duangjai S.', 'Kamon T.', 'Nipa C.', 'Prasert N.',
    'Rungnapa M.', 'Sittichai A.', 'Wanida P.', 'Yuthana R.', 'Apinya K.', 'Chatchai S.', 'Jintana W.', 'Kriangkrai B.', 'Monthira D.', 'Nattapong H.',
    'Pornthip L.', 'Suchart M.', 'Thitima V.', 'Worawit C.', 'Benjawan T.', 'Kasem P.', 'Ladda N.', 'Phanuwat S.', 'Sunisa K.', 'Theerayut J.',
    'Uraiwan A.', 'Wasan R.', 'Amporn D.', 'Chalerm B.', 'Kannika M.', 'Niran W.', 'Patcharee S.', 'Surachai L.', 'Tipawan C.', 'Wirote H.'];

  /* ---------- policies ----------
     mand: the policy puts a fixed block on your calendar that you cannot cancel.
     set: the policy has a dial. def is the starting value. */
  D.POLICIES = [
    { id: 'comms', en: 'Weekly company update', th: 'อัปเดตบริษัทรายสัปดาห์', plus: 'Uncertainty fades faster.', minus: 'Takes one of your blocks every week.', mand: 'Weekly update: 1 block every week' },
    { id: 'townhallm', en: 'Monthly town hall', th: 'ทาวน์ฮอลล์รายเดือน', plus: 'A town hall happens every month without you having to remember it.', minus: 'Takes two of your blocks every fourth week.', mand: 'Town hall: 2 blocks every 4th week' },
    { id: 'opendoor', en: 'Open-door hour', th: 'ชั่วโมงเปิดประตูพบผู้บริหาร', plus: 'People bring problems early: fewer 1:1 requests, trust in you grows.', minus: 'Takes one of your blocks every week.', mand: 'Open door: 1 block every week' },
    { id: 'checkins', en: 'Performance check-ins', th: 'รอบพูดคุยผลงาน', plus: 'Managers develop their people faster, alignment holds better. Sets how often the review period opens.', minus: 'Managers carry a little more load. Two of your blocks when each review period opens.',
      mand: 'Check-ins with your direct reports: 2 blocks when a review period opens', set: { label: 'Review period', def: 2, opts: [{ v: 2, en: 'Twice a year' }, { v: 4, en: 'Quarterly' }] } },
    { id: 'conduct', en: 'Code of conduct', th: 'จรรยาบรรณพนักงาน', plus: 'Less harmful gossip, fewer blow-ups.', minus: 'Tight: morale dips a little.',
      set: { label: 'How strict', def: 1, opts: [{ v: 1, en: 'Loose' }, { v: 2, en: 'Tight' }] } },
    { id: 'handover', en: 'Handover standard', th: 'มาตรฐานการส่งต่องาน', plus: 'Hand-offs between teams fail less.', minus: 'Tight: every hand-off takes a little longer.',
      set: { label: 'How strict', def: 1, opts: [{ v: 1, en: 'Loose' }, { v: 2, en: 'Tight' }] } },
    { id: 'flex', en: 'Flexible hours', th: 'เวลาทำงานยืดหยุ่น', plus: 'Morale up, stress recovers faster.', minus: 'Hand-offs between teams fail slightly more.' },
    { id: 'hybrid', en: 'Hybrid work', th: 'ทำงานแบบไฮบริด', plus: 'Morale up and stress down, more with each day at home.', minus: 'Each day at home means fewer chance meetings, weaker bonds and slower alignment.',
      set: { label: 'Days at home each week', def: 2, opts: [{ v: 1, en: '1 day' }, { v: 2, en: '2 days' }, { v: 3, en: '3 days' }, { v: 4, en: '4 days' }] } },
    { id: 'overtime', en: 'Overtime limit', th: 'จำกัดการทำงานล่วงเวลา', plus: 'Overload causes much less stress.', minus: 'Overloaded people fail more tasks: the work does not fit in the hours.',
      set: { label: 'How strict', def: 1, opts: [{ v: 1, en: 'Loose' }, { v: 2, en: 'Tight' }] } },
    { id: 'approvals', en: 'Approval rules', th: 'กฎการอนุมัติ', plus: 'Fewer cash leaks.', minus: 'Everything takes longer, morale dips (less autonomy).',
      set: { label: 'How strict', def: 1, opts: [{ v: 1, en: 'Loose' }, { v: 2, en: 'Tight' }] } },
    /* v0.13: a second look at a decision. Fair rules hold up better when a case goes differently from the last one. */
    { id: 'appeal', en: 'Appeal process', th: 'กระบวนการอุทธรณ์', plus: 'Anyone can ask for a second look at a decision. People trust the rules more.', minus: 'Counts as one of your policies.' }
  ];
  D.POLICY = {};
  D.POLICIES.forEach(function (p) { D.POLICY[p.id] = p; });
  D.FREE_POLICIES = 4; /* beyond this, each extra policy costs morale (bureaucracy) */

  /* ---------- benefits: each has levels. head = THB per person per month, pct = share of salary.
     cash: true means staff count it as part of their pay when they compare you with the market. ---------- */
  D.MARKET_BENEFITS = .06;
  D.BENEFITS = [
    { id: 'health', en: 'Group health insurance', th: 'ประกันสุขภาพกลุ่ม', cash: true, fx: 'People stay longer.',
      levels: [{ en: 'None', head: 0 }, { en: 'Basic', head: 1200 }, { en: 'Plus', head: 2800 }] },
    { id: 'pf', en: 'Provident fund, employer share', th: 'กองทุนสำรองเลี้ยงชีพ (ส่วนของบริษัท)', cash: true, fx: 'People stay longer.',
      levels: [{ en: 'None', pct: 0 }, { en: '3%', pct: .03 }, { en: '5%', pct: .05 }, { en: '7%', pct: .07 }] },
    { id: 'bonus', en: 'Annual bonus', th: 'โบนัสประจำปี', cash: true, fx: 'More effort, alignment holds better.',
      levels: [{ en: 'None', pct: 0 }, { en: '1 month', pct: 1 / 12 }, { en: '2 months', pct: 2 / 12 }] },
    { id: 'meal', en: 'Meal allowance', th: 'ค่าอาหาร', cash: true, fx: 'Counts as pay, matters most to junior staff.',
      levels: [{ en: 'None', head: 0 }, { en: '฿1,000', head: 1000 }, { en: '฿2,000', head: 2000 }] },
    { id: 'transport', en: 'Transport allowance', th: 'ค่าเดินทาง', cash: true, fx: 'Counts as pay, matters most to junior staff.',
      levels: [{ en: 'None', head: 0 }, { en: '฿800', head: 800 }, { en: '฿1,600', head: 1600 }] },
    { id: 'training', en: 'Training budget', th: 'งบพัฒนาบุคลากร', fx: 'Skills grow faster. Courses cost you less.',
      levels: [{ en: 'None', head: 0 }, { en: '฿600', head: 600 }, { en: '฿1,500', head: 1500 }] },
    { id: 'leave', en: 'Extra annual leave', th: 'วันลาพักร้อนเพิ่ม', fx: 'Stress recovers faster. A little less output.',
      levels: [{ en: 'None', head: 0 }, { en: '+3 days', head: 0 }, { en: '+6 days', head: 0 }] },
    { id: 'wellness', en: 'Wellness programme', th: 'โปรแกรมสุขภาพพนักงาน', fx: 'Stress recovers faster, fewer burnouts.',
      levels: [{ en: 'None', head: 0 }, { en: 'On', head: 500 }] }
  ];
  D.BENEFIT = {};
  D.BENEFITS.forEach(function (b) { D.BENEFIT[b.id] = b; });
  D.START_BENEFITS = { health: 1, pf: 1, bonus: 0, meal: 0, transport: 0, training: 0, leave: 0, wellness: 0 };

  /* ---------- office sizes: a headcount limit, and what fits inside ---------- */
  D.OFFICES = [
    { en: 'Small office', th: 'สำนักงานขนาดเล็ก', cap: 24, rent: 0, move: 0 },
    { en: 'Medium office', th: 'สำนักงานขนาดกลาง', cap: 38, rent: 70000, move: 400000 },
    { en: 'Large office', th: 'สำนักงานขนาดใหญ่', cap: 60, rent: 170000, move: 900000 }
  ];
  D.BRANCH = { setup: 700000, rent: 60000, market: 1.12,
    /* each city: its own cost and market, one perk and one drawback. Game values, invented. pay = what people there expect against head office, pool = candidates per search, far = harder to stay close to */
    cities: [
      { en: 'Chiang Mai', th: 'เชียงใหม่', setup: 650000, rent: 55000, market: 1.10, pay: 1.04, pool: 1, far: 0, perk: 'Deep talent pool: one more candidate in every search', drawback: 'Popular city: people there expect 4% more pay' },
      { en: 'Khon Kaen', th: 'ขอนแก่น', setup: 500000, rent: 40000, market: 1.06, pay: .92, pool: -1, far: 0, perk: 'Low cost: people there expect 8% less pay', drawback: 'Thin talent pool: one candidate fewer in every search' },
      { en: 'Hat Yai', th: 'หาดใหญ่', setup: 800000, rent: 65000, market: 1.18, pay: 1, pool: 0, far: 1, perk: 'Biggest new market: branch deals are worth 18% more', drawback: 'Far away: trust fades faster between your visits' }
    ],
    seats: [['branch_mgr', null], ['ae', 0], ['ae', 0], ['consultant', 0], ['consultant', 0], ['consultant', 0]] };

  /* ---------- three ways to learn a practice ---------- */
  D.LEARN = {
    peer: { en: 'From our own people', th: 'เรียนจากคนในองค์กร', blocks: 8, cost: 0, note: 'Free, and the slowest. Needs someone in the company who holds the skill. Builds trust with them.' },
    online: { en: 'Online course', th: 'คอร์สออนไลน์', blocks: 5, cost: 35000, note: 'No teacher needed.' },
    onsite: { en: 'Onsite course', th: 'คอร์สอบรมนอกสถานที่', blocks: 2, cost: 120000, note: 'No teacher needed. Fastest, and the most expensive.' }
  };

  /* ---------- focus: what you make the talking point of the week (two at most) ---------- */
  D.FOCUS = [
    { id: 'cash', en: 'Cash' }, { id: 'revenue', en: 'Profit' }, { id: 'costs', en: 'Costs' },
    { id: 'morale', en: 'Morale' }, { id: 'vacancies', en: 'People and vacancies' }, { id: 'cohesion', en: 'Cohesion' }, { id: 'alignment', en: 'Alignment' },
    { id: 'productivity', en: 'Tasks landed' }, { id: 'sales', en: 'New deals' }, { id: 'delivery', en: 'Delivery capacity' }, { id: 'clients', en: 'Client satisfaction' }, { id: 'compliance', en: 'Compliance risk' },
    { id: 'demand', en: 'Demand' }, { id: 'prices', en: 'Client prices' }, { id: 'marketpay', en: 'Market pay' }, { id: 'uncertainty', en: 'Uncertainty' },
    { id: 'objective', en: 'Objective' }
  ];
  /* the outside world: you cannot change these, but you can ask about them */
  D.MARKET_KEYS = ['demand', 'prices', 'marketpay', 'uncertainty'];
  /* a 1:1 can also be about figures that have no tile of their own */
  D.FOCUS.splice(D.FOCUS.length - 1, 0, { id: 'accounts', en: 'Clients' }, { id: 'workload', en: 'Workload' }, { id: 'skills', en: 'Skills' });   /* v0.9: all three can be a focus */
  D.TOPICS = D.FOCUS.slice();
  D.FOCUS_NAME = {}; D.FOCUS_OK = {};
  D.TOPICS.forEach(function (f) { D.FOCUS_NAME[f.id] = f.en; });
  D.FOCUS.forEach(function (f) { D.FOCUS_OK[f.id] = 1; });

  /* ---------- objectives: you choose one at the start ---------- */
  D.OBJECTIVES = [
    /* v0.8: year targets for the smaller start; q = the 12-week game (the year cut short), tuned so a good player gets there around weeks 10 to 12 */
    { id: 'revenue', en: 'Grow revenue', th: 'เติบโตด้านรายได้', desc: 'Reach ฿2.2M of revenue in a single month.', goal: 2200000, q: { goal: 1650000, desc: 'Reach ฿1.65M of revenue in a single month.' } },
    { id: 'cash', en: 'Build a war chest', th: 'สะสมเงินสด', desc: 'Finish the year with ฿5M in cash.', goal: 5000000, q: { goal: 2000000, desc: 'Finish the twelve weeks with ฿2M in cash.' } },
    { id: 'people', en: 'Grow the team', th: 'ขยายทีม', desc: 'Reach 22 people with average morale of 60 or more.', goal: 22, q: { goal: 16, desc: 'Reach 16 people with average morale of 60 or more.' } },
    { id: 'culture', en: 'A place people stay', th: 'องค์กรที่คนอยากอยู่', desc: 'Alignment and cohesion both at 75 or more, and no more than 2 people lost.', goal: 75, q: { goal: 65, desc: 'Alignment and cohesion both at 65 or more, and no more than 2 people lost.' } },
    { id: 'runs', en: 'Runs without you', th: 'องค์กรที่เดินได้เอง', desc: 'Four quiet weeks in a row: your heads handle at least 3 in 4 of the issues that come up, nothing is overdue on your desk, and the week makes a profit.', goal: 4, q: { goal: 3, desc: 'Three quiet weeks in a row: your heads handle at least 3 in 4 of the issues that come up, nothing is overdue on your desk, and the week makes a profit.' } },
    { id: 'branch', en: 'Open a second branch', th: 'เปิดสาขาที่สอง', desc: 'Open a branch, staff it with at least 4 people, and still hold ฿2M in cash.', goal: 4 }
  ];
  D.OBJECTIVE = {};
  D.OBJECTIVES.forEach(function (o) { D.OBJECTIVE[o.id] = o; });

  /* ---------- company upgrades ---------- */
  D.UPGRADES = [
    { id: 'it1', track: 'IT', en: 'Basic IT system', th: 'ระบบไอทีพื้นฐาน', cost: 150000, upkeep: 8000, fx: 'Digital tasks succeed more. Opens the rest of the IT track.' },
    { id: 'it2', track: 'IT', en: 'Workflow system', th: 'ระบบเวิร์กโฟลว์', cost: 350000, upkeep: 18000, req: ['it1'], reqPractice: 'dig',
      fx: 'Hand-offs between teams succeed more. Automatable tasks take 30% fewer hours.' },
    { id: 'it3', track: 'IT', en: 'Automation', th: 'ระบบอัตโนมัติ', cost: 700000, upkeep: 30000, req: ['it2'],
      fx: 'Every automatable routine task completes without a dice roll.' },
    { id: 'crm', track: 'IT', en: 'CRM', th: 'ระบบบริหารลูกค้าสัมพันธ์ (CRM)', cost: 220000, upkeep: 12000, req: ['it1'], fx: 'Selling tasks succeed more.' },
    { id: 'rooms', track: 'Workplace', loc: true, minOffice: 0, en: 'Meeting rooms', th: 'ห้องประชุม', cost: 100000, upkeep: 3000, fx: 'Back-and-forth tasks between teams succeed more.' },
    { id: 'pantry', track: 'Workplace', loc: true, minOffice: 1, en: 'Pantry & common area', th: 'ห้องแพนทรีและพื้นที่ส่วนกลาง', cost: 120000, upkeep: 6000, fx: 'More chance meetings across departments, and they go better.' },
    { id: 'quiet', track: 'Workplace', loc: true, minOffice: 1, en: 'Wellness & quiet room', th: 'ห้องพักผ่อนและห้องเงียบ', cost: 140000, upkeep: 5000, fx: 'Everyone recovers from stress faster.' },
    { id: 'trainroom', track: 'Workplace', loc: true, minOffice: 1, en: 'Training room', th: 'ห้องอบรม', cost: 160000, upkeep: 4000, fx: 'Onsite courses cost 25% less. Coaching lands 10% better.' },
    { id: 'canteen', track: 'Workplace', loc: true, minOffice: 2, en: 'Canteen', th: 'โรงอาหาร', cost: 320000, upkeep: 20000, fx: 'Morale up. Far more chance meetings across departments.' },
    { id: 'hris', track: 'HR systems', en: 'HRIS', th: 'ระบบ HRIS', cost: 200000, upkeep: 12000, req: ['it1'], fx: 'Workload, morale and stress are visible for everyone. Compliance risk falls steadily.' },
    { id: 'lms', track: 'HR systems', en: 'Learning platform', th: 'แพลตฟอร์มการเรียนรู้', cost: 250000, upkeep: 14000, req: ['it1'], fx: 'All skills grow 20% faster.' }
  ];
  D.UPGRADE = {};
  D.UPGRADES.forEach(function (u) { D.UPGRADE[u.id] = u; });
  D.TRACKS = ['IT', 'HR systems', 'Workplace'];

  /* ---------- key moments (events) ----------
     type: conj = weakest person caps it | disj = best person carries it | add = contributions sum
     team: template ids whose holders take part. lead: who normally fronts it ('ceo' means they want you). */
  D.EVENTS = [
    { id: 'gov_labour', title: 'Labour office inspection', desc: 'An inspector from the labour office is visiting. They want the top person and HR in the room.',
      blocks: 2, skill: 'erl', type: 'conj', team: ['hr_mgr'], diff: .06, weight: 3, cool: 16,
      win: { compliance: -10, uncertainty: -2 }, part: { cash: -40000, compliance: -3 }, lose: { cash: -150000, compliance: 8, uncertainty: 6, morale: -2 } },
    { id: 'gov_tax', title: 'Revenue office audit', desc: 'The revenue office has asked to review the books.',
      blocks: 2, skill: 'acc', type: 'conj', team: ['fin_mgr', 'accountant'], diff: .08, weight: 3, cool: 18,
      win: { compliance: -12 }, part: { cash: -60000, compliance: -2 }, lose: { cash: -220000, compliance: 6, uncertainty: 5 } },
    { id: 'big_deal', title: 'Big deal closing', desc: 'A large client is ready to sign, and they want the CEO at the table with your Head of Sales.',
      blocks: 2, skill: 'neg', type: 'conj', team: ['head_sales'], diff: .1, weight: 5, cool: 7,
      win: { backlog: 900000, sat: 2, deptMorale: ['sales', 5] }, part: { backlog: 350000 }, lose: { deptMorale: ['sales', -4] } },
    { id: 'client_escalation', title: 'Key client escalation', desc: 'A key client is unhappy with a project and wants it dealt with now.', urgent: true,
      blocks: 1, skill: 'cus', type: 'conj', team: ['head_delivery', 'pm'], diff: .05, weight: 4, cool: 8,
      win: { sat: 4 }, part: { sat: -2 }, lose: { sat: -9, backlog: -250000 } },
    { id: 'bank_review', title: 'Bank credit line review', desc: 'The bank is reviewing your credit line.',
      blocks: 1, skill: 'fin', type: 'conj', team: ['fin_mgr'], diff: .05, weight: 2, cool: 20,
      win: { bank: 10 }, part: { bank: -2 }, lose: { bank: -14 } },
    { id: 'rfp', title: 'Major proposal (RFP)', desc: 'A big tender. Sales and Delivery have to write it together.',
      blocks: 2, skill: 'pln', type: 'add', team: ['head_sales', 'sr_ae', 'pm', 'sr_consultant'], diff: .12, weight: 3, cool: 10,
      win: { backlog: 700000 }, part: { backlog: 200000 }, lose: { deptMorale: ['sales', -2] } },
    { id: 'panel', title: 'Industry panel invitation', desc: 'You are invited to speak on an industry panel. One good speaker is enough.', optional: true,
      blocks: 1, skill: 'com', type: 'disj', team: ['head_sales', 'head_delivery'], diff: .05, weight: 2, cool: 14,
      win: { demand: [.06, 8] }, part: {}, lose: {} },
    { id: 'client_visit', title: 'Largest client site visit', desc: 'Your largest client is coming to see how the work gets done.',
      blocks: 2, skill: 'cus', type: 'conj', team: ['head_delivery'], diff: .05, weight: 2, cool: 16,
      win: { sat: 6 }, part: { sat: 1 }, lose: { sat: -6 } },
    { id: 'gov_urgent', title: 'Urgent government briefing', desc: 'A government body has called an urgent briefing on a new rule. Someone senior must attend.', urgent: true,
      blocks: 1, skill: 'com', type: 'disj', team: ['hr_mgr', 'fin_mgr'], diff: 0, weight: 3, cool: 12,
      win: { compliance: -6 }, part: { compliance: -1 }, lose: { compliance: 6 } }
  ];
  D.EVENT = {};
  D.EVENTS.forEach(function (e) { D.EVENT[e.id] = e; });

  /* slow outside pressure: fired once each at a random week inside the window */
  D.MACRO = [
    { id: 'slowdown', title: 'Market slowdown', desc: 'Clients are cutting budgets. Demand drops for about ten weeks.', from: 10, to: 34 },
    { id: 'pay_jump', title: 'Market pay jumps', desc: 'Competitors raised pay. Market salaries just moved up, and your people will notice.', from: 8, to: 40 },
    { id: 'tech_shift', title: 'New tools become standard', desc: 'Clients now expect newer tools. Tasks that use Digital Literacy need one level more.', from: 20, to: 44 },
    { id: 'regulation', title: 'New reporting rule', desc: 'A new statutory report is required. Accounting gains a task and compliance risk rises.', from: 12, to: 42 }
  ];

  D.BLOCK_TYPES = {
    own: { en: 'Own work', color: '#172629' },
    self: { en: 'Self-development', color: '#8A5A83' },
    care: { en: 'Care', color: '#4F7942' },
    develop: { en: 'Develop', color: '#2F6F8F' },
    org: { en: 'Organisation', color: '#B4953F' },
    event: { en: 'Event', color: '#B2432E' },
    mand: { en: 'Fixed by a policy or practice', color: '#5E4C17' }
  };
  /* one icon per kind of action: the calendar, the booking list and the activity log all use the same one */
  D.BLOCK_IC = { own: 'brief', learn: 'learn', train: 'dumbbell', one: 'one', walk: 'walk', recog: 'recog', coach: 'coach', review: 'review', promo: 'promo', probation: 'hourglass',
    interview: 'mic', pay: 'money', retain: 'door', mediate: 'scale', grieve: 'shield', union: 'union', townhall: 'mega', embed: 'pen', prep: 'clock', coffee: 'coffee', diag: 'search',
    mand: 'lock', visit: 'pin', rollout: 'rocket', event: 'flag', relax: 'smile', fix: 'wrench', paycheck: 'stamp', heads: 'chat', announce13: 'announce13', consult13: 'ask13' };
  /* lines that do not come from one of your blocks get their sign from what they are about: the same icon that action has elsewhere */
  D.LOG_RULES = [[/coach/i, 'coach'], [/1:1/, 'one'], [/recogni/i, 'recog'], [/promot/i, 'promo'], [/review/i, 'review'], [/interview/i, 'mic'], [/candidate|joins as/i, 'userplus'], [/resign|has left|release|retention/i, 'door'],
    [/raise|pay talk|pay question|about pay|payroll|paid/i, 'money'], [/conflict|friction|mediat|blew up/i, 'scale'], [/complaint|penalty|inspection|compliance/i, 'shield'], [/strike|union/i, 'union'],
    [/town hall|weekly update/i, 'mega'], [/set to:|switched (on|off)/i, 'doc'], [/allowance|bonus/i, 'heart'], [/coffee chat/i, 'coffee'], [/walk the floor/i, 'walk'], [/sick|burn/i, 'frown'], [/learn|Unlocked|Trained|Embedded|course/i, 'book'], [/policy|policies/i, 'doc'],
    [/office|branch|desk/i, 'building'], [/benefit/i, 'heart'], [/installed|system|upgrade/i, 'cpu'], [/position|reports to|moves to|seat/i, 'org'], [/client|deal/i, 'tag'], [/tasks failed|leaked/i, 'warn'],
    [/Month \d+ closed|cash|credit/i, 'money'], [/talking .* down|whisper/i, 'mega'], [/problem|diagnos|Something is wrong/i, 'search'], [/backing|puts them forward|the record on/i, 'thumb'], [/heads-up|you will be seeing/i, 'chat'], [/Worn down|fewer next week/i, 'frown']];
  D.LOG_IC = { bad: 'warn', good: 'check', people: 'people', money: 'money', event: 'flag', insight: 'bulb', team: 'lines', info: 'info', move: 'mvMove' };
  D.DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  D.SLOTS = ['09:00', '11:00', '13:30', '15:30'];

  root.PO_DATA = D;
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
