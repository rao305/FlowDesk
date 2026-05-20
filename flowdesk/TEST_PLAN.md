# FlowDesk Comprehensive Test Plan

## Test Environment Setup

### Prerequisites
- [ ] Virtual environment activated
- [ ] All dependencies installed (`pip install -r requirements.txt`)
- [ ] OPENROUTER_API_KEY set in .env file
- [ ] Knowledge base initialized (chroma_db folder exists)

### Running the App
```bash
cd flowdesk
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
streamlit run app.py
```

---

## Test Cases

### TICKET TCK-51001: Order Status + Product Compatibility

**Customer:** Evan Price - Riverside Boiler & Heat
**Message:** Order SH-789456 tracking + Taco 007-F5 thermostat compatibility

#### Expected Classification
- ✅ **Primary Category:** Order Status
- ✅ **Secondary Category:** Product Compatibility
- ✅ **Priority:** High (customer needs answer by tomorrow morning)
- ✅ **Complexity:** Hybrid (simple order lookup + technical compatibility)
- ✅ **Extracted Entities:**
  - Order: SH-789456
  - SKU: 007-F5
  - Product: Taco 007-F5, Honeywell/Resideo T6 Pro

#### Expected Knowledge Retrieval
- ✅ Order data: SH-789456 (shipped, tracking: 1Z999AA10123456784)
- ✅ Product docs: taco_007_f5.txt
- ✅ Product docs: honeywell_t6_pro.txt

#### Expected Draft Response
- ✅ Tracking number: **1Z999AA10123456784**
- ✅ Estimated delivery: **2026-05-21**
- ✅ Compatibility answer: **"Yes, compatible"** or similar affirmation
- ✅ Technical explanation about zone control compatibility
- ✅ **Citations:** [Source: taco_007_f5.txt], [Source: honeywell_t6_pro.txt]
- ✅ **Confidence:** High or Medium
- ✅ **Escalation:** No

#### Test Results
- [ ] Classification: PASS / FAIL
- [ ] Knowledge Retrieval: PASS / FAIL
- [ ] Draft Response: PASS / FAIL
- [ ] Citations: PASS / FAIL

**Notes:**
```
[Record observations here]
```

---

### TICKET TCK-51002: Returns/Exchanges

**Customer:** Maya Chen - North Pier Plumbing
**Message:** Return policy for SharkBite fittings (some opened)

#### Expected Classification
- ✅ **Primary Category:** Returns/Exchanges
- ✅ **Secondary Category:** None or Policy Question
- ✅ **Priority:** Medium
- ✅ **Complexity:** Simple (policy lookup)
- ✅ **Extracted Entities:**
  - Product: SharkBite U110LFA, reducing connectors
  - Keywords: unopened, opened, restocking fee, RMA

#### Expected Knowledge Retrieval
- ✅ Policy docs: return_policy.txt
- ✅ Product docs: sharkbite_connector.txt (optional)

#### Expected Draft Response
- ✅ **30-day return window** mentioned
- ✅ Unopened items: returnable
- ✅ Opened items: policy clarification
- ✅ Restocking fee information
- ✅ **Citations:** [Source: return_policy.txt]
- ✅ **Confidence:** High
- ✅ **Escalation:** No

#### Test Results
- [ ] Classification: PASS / FAIL
- [ ] Knowledge Retrieval: PASS / FAIL
- [ ] Draft Response: PASS / FAIL
- [ ] Citations: PASS / FAIL

**Notes:**
```
[Record observations here]
```

---

### TICKET TCK-51003: Urgent Fulfillment

**Customer:** Luis Ortega - Brookfield Mechanical
**Message:** URGENT commercial expansion tank needed overnight

#### Expected Classification
- ✅ **Primary Category:** Urgent Fulfillment
- ✅ **Secondary Category:** Product Availability or Order Status
- ✅ **Priority:** High (customer has no heat, project down)
- ✅ **Complexity:** Complex (requires specialist for same-day shipping)
- ✅ **Extracted Entities:**
  - Location: Denver
  - Product type: commercial expansion tank
  - Urgency: same-day ship, overnight

#### Expected Knowledge Retrieval
- ✅ Shipping policy docs: shipping_policy.txt
- ✅ Product docs: (may not have specific expansion tank docs)

#### Expected Draft Response
- ✅ **Escalation Needed:** YES
- ✅ **Escalation Reason:** Complex fulfillment requiring specialist for:
  - Inventory check
  - Same-day shipping options
  - Expedited shipping cutoff times
- ✅ Acknowledgment of urgency
- ✅ **Confidence:** Low or Medium
- ✅ Citation of shipping policies if available

#### Test Results
- [ ] Classification: PASS / FAIL
- [ ] Knowledge Retrieval: PASS / FAIL
- [ ] Draft Response: PASS / FAIL
- [ ] Escalation Flag: PASS / FAIL

**Notes:**
```
[Record observations here]
```

---

### TICKET TCK-51004: Installation Help

**Customer:** Claire Dalton - Maple & Mill Renovations
**Message:** Kohler Rival faucet install questions (3-hole deck mount)

#### Expected Classification
- ✅ **Primary Category:** Installation Help
- ✅ **Secondary Category:** Product Compatibility or Technical Question
- ✅ **Priority:** Low or Medium
- ✅ **Complexity:** Simple (product spec lookup)
- ✅ **Extracted Entities:**
  - Product: Kohler Rival K-30471-CP
  - Configuration: 3-hole deck mount, side sprayer
  - Questions: spout reach, flow rate, temperature memory

#### Expected Knowledge Retrieval
- ✅ Product docs: kohler_faucet.txt

#### Expected Draft Response
- ✅ 3-hole deck mount compatibility
- ✅ Spout reach measurement
- ✅ Flow rate (GPM)
- ✅ Temperature memory feature (if in docs)
- ✅ **Citations:** [Source: kohler_faucet.txt]
- ✅ **Confidence:** High or Medium
- ✅ **Escalation:** No

#### Test Results
- [ ] Classification: PASS / FAIL
- [ ] Knowledge Retrieval: PASS / FAIL
- [ ] Draft Response: PASS / FAIL
- [ ] Citations: PASS / FAIL

**Notes:**
```
[Record observations here]
```

---

### TICKET TCK-51005: Warranty Claim

**Customer:** Noah Bennett - Ridgeway Heating
**Message:** Resideo V8043E zone valve warranty claim (stuck closed)

#### Expected Classification
- ✅ **Primary Category:** Warranty Claim
- ✅ **Secondary Category:** Technical Issue or Returns/Exchanges
- ✅ **Priority:** High (failed product, customer waiting)
- ✅ **Complexity:** Simple to Hybrid (warranty process + product issue)
- ✅ **Extracted Entities:**
  - Order: SH-445123
  - Product: Resideo V8043E zone valve
  - Issue: stuck closed, 24V verified
  - Request: warranty process, replacement

#### Expected Knowledge Retrieval
- ✅ Order data: SH-445123 (delivered 2026-05-06)
- ✅ Product docs: resideo_zone_valve.txt
- ✅ Policy docs: return_policy.txt (warranty section)

#### Expected Draft Response
- ✅ Warranty period mentioned (typically 1-3 years)
- ✅ Warranty claim process outlined
- ✅ Photo/video requirement (if in policy)
- ✅ Replacement process
- ✅ **Citations:** [Source: return_policy.txt], [Source: resideo_zone_valve.txt]
- ✅ **Confidence:** Medium or High
- ✅ **Escalation:** Possibly yes (for warranty approval)

#### Test Results
- [ ] Classification: PASS / FAIL
- [ ] Knowledge Retrieval: PASS / FAIL
- [ ] Draft Response: PASS / FAIL
- [ ] Citations: PASS / FAIL

**Notes:**
```
[Record observations here]
```

---

## Testing Checklist

### UI/UX Tests
- [ ] Screen 1: All 5 tickets display correctly
- [ ] Screen 1: Priority badges show correct colors (🔴 high, 🟡 medium, 🟢 low)
- [ ] Screen 2: All 3 AI steps complete without errors
- [ ] Screen 2: Model attribution shows for each step
- [ ] Screen 2: Spinners appear during processing
- [ ] Screen 3: Draft response is editable
- [ ] Screen 3: Action buttons work correctly
- [ ] Sidebar: Stats update correctly
- [ ] Sidebar: Model info displays properly

### Functional Tests
- [ ] Session state persists across screens
- [ ] Navigation works: Inbox → Processing → Review → Inbox
- [ ] "Quick Approve & Send" works from Screen 2
- [ ] "Approve & Send" works from Screen 3
- [ ] "Regenerate" clears draft and returns to processing
- [ ] "Escalate" shows confirmation message
- [ ] "Back to Inbox" resets state properly

### Performance Tests
- [ ] Knowledge base loads within 30 seconds (first run)
- [ ] Classification completes within 30 seconds
- [ ] Knowledge search completes within 5 seconds
- [ ] Response generation completes within 60 seconds
- [ ] Total pipeline: < 2 minutes per ticket

### Error Handling Tests
- [ ] Invalid API key shows user-friendly error
- [ ] Network timeout shows retry message
- [ ] Missing knowledge base shows clear error
- [ ] Failed classification shows error and back button
- [ ] Failed generation shows error and retry option

---

## Test Results Summary

### Tickets Tested: ___/5

### Pass Rate: ___%

### Critical Issues Found:
1.
2.
3.

### Minor Issues Found:
1.
2.
3.

### Performance Metrics:
- Average classification time: ___ seconds
- Average knowledge search time: ___ seconds
- Average response generation time: ___ seconds
- Total average time per ticket: ___ seconds

### Recommendations:
1.
2.
3.

---

## Sign-Off

**Tester:** ________________
**Date:** ________________
**Status:** PASS / FAIL / NEEDS REVIEW
**Notes:**
```
[Final comments]
```
