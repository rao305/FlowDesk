export const TICKETS = [
  {
    id: 'TCK-48217',
    channel: 'email',
    from: 'mike.delgado@dgplumb.co',
    name: 'Mike Delgado · DG Plumbing LLC',
    subject: 'Order #SH-771042 — Wrong fitting size shipped',
    preview: 'Hi team, the case of 1" PEX elbows I received this morning are actually 3/4". I have a job tomorrow morning and need the correct size overnighted if possible. Order number is SH-771042…',
    ts: '2 min ago',
    tsAbs: '10:42 AM',
    priority: 'high',
    tags: ['order issue', 'shipping']
  },
  {
    id: 'TCK-48216',
    channel: 'chat',
    from: 'rsutton@suttonmech.com',
    name: 'Renee Sutton · Sutton Mechanical',
    subject: null,
    preview: 'Looking for a cross-reference on a Taco 007-F5 circulator — the model on our spec sheet shows 008-F6. Are these interchangeable for a residential boiler loop?',
    ts: '6 min ago',
    tsAbs: '10:38 AM',
    priority: 'medium',
    tags: ['product question']
  },
  {
    id: 'TCK-48215',
    channel: 'email',
    from: 'accounts@northstarhvac.net',
    name: 'North Star HVAC · Accounting',
    subject: 'Tax-exempt status renewal — Reseller cert attached',
    preview: 'Attached please find our updated reseller certificate for 2026. Could you apply this to account #44012 and confirm tax-exempt status has been reapplied before our next order?',
    ts: '18 min ago',
    tsAbs: '10:26 AM',
    priority: 'low',
    tags: ['account', 'tax-exempt']
  },
  {
    id: 'TCK-48214',
    channel: 'phone',
    from: '+1 (917) 555-0142',
    name: 'Voicemail · Unmatched number',
    subject: 'VM transcript — 1m 14s',
    preview: '"…yeah hi, I ordered a Rinnai tankless last week, the box came damaged but the unit looks okay. I need to know if I should install it or send it back, please call me back at this number…"',
    ts: '31 min ago',
    tsAbs: '10:13 AM',
    priority: 'medium',
    tags: ['damaged', 'warranty']
  },
  {
    id: 'TCK-48213',
    channel: 'email',
    from: 'jordan.k@kappadev.io',
    name: 'Jordan K. · Kappa Dev Group',
    subject: 'Bulk quote request — 240x Uponor ProPEX rings',
    preview: 'Building out a 24-unit multifamily, looking for pricing on 240 Uponor ProPEX rings in 1/2" plus a matching expansion tool. Any volume discount available for the full BOM?',
    ts: '1 hr ago',
    tsAbs: '9:44 AM',
    priority: 'low',
    tags: ['quote', 'bulk']
  }
];

export const CLASSIFICATION = {
  category: 'Order Issue · Wrong Item Shipped',
  tags: ['Shipping', 'Order Correction', 'Expedite Request'],
  priority: 'high',
  confidence: 0.94,
  customerTier: 'Pro · Tier 2',
  sentiment: 'Frustrated — time-sensitive'
};

export const KB_RESULTS = [
  {
    title: 'Policy · Wrong-item shipments and expedite eligibility',
    source: 'CS Handbook §4.2',
    score: 0.97,
    snippet: 'For verified wrong-item shipments on Pro accounts, agents are pre-authorized to issue overnight replacement at no charge when the original order was placed before 2:00 PM ET…'
  },
  {
    title: 'SOP · Issuing call tags for return of incorrect items',
    source: 'Ops Runbook · Returns',
    score: 0.91,
    snippet: 'Generate a UPS call tag from the Returns tool using the original order number. Customer is not required to repackage if original packaging is reusable…'
  },
  {
    title: 'Product · 1" vs 3/4" PEX elbow SKUs (frequent confusion)',
    source: 'Product KB · PEX Fittings',
    score: 0.83,
    snippet: 'SKU 21155 (1" PEX elbow) and SKU 21154 (3/4" PEX elbow) ship in visually similar bulk cases. Confirm SKU on packing slip before processing replacement…'
  }
];

export const DRAFT_TEMPLATE = `Hi Mike,

Thanks for flagging this — I'm sorry the wrong elbows showed up the day before your job. I've confirmed on order SH-771042 that the case shipped was SKU 21154 (3/4") instead of the SKU 21155 (1") you ordered.

Here's what I've set up:

• A replacement case of 1" PEX elbows (SKU 21155) is going out today on UPS Next Day Air at no charge. Tracking will hit your inbox within the hour.
• A pre-paid UPS call tag for the incorrect case is attached to this email. No need to repackage — the original box is fine.
• I've added a one-time $25 credit to your DG Plumbing account for the inconvenience.

If anything changes on timing for tomorrow's job, reply to this thread and I'll keep an eye on it.

— Alex
FlowDesk CS · SupplyHouse Pro Team`;
