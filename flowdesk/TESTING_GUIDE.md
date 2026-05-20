# FlowDesk Testing Guide

## Quick Start

### Step 1: Backend Function Tests (Automated)

Run the automated backend test script first to verify all functions work:

```bash
cd flowdesk
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
python run_tests.py
```

This will:
- Test all 5 tickets through the complete pipeline
- Show classification results
- Display knowledge retrieval results
- Generate draft responses
- Print a pass/fail summary

**Expected Output:**
```
======================================================================
FlowDesk Backend Tests
======================================================================

✓ API key loaded
✓ Loaded existing knowledge base
✓ Loaded 5 tickets

======================================================================
Testing TCK-51001
======================================================================

Step 1: Classification...
✓ Classification complete
  Category: Order Status
  Priority: High
  Complexity: Hybrid

Step 2: Knowledge Search...
✓ Found 5 relevant documents
  [1] taco_007_f5.txt (score: 0.234)
  [2] honeywell_t6_pro.txt (score: 0.456)

Step 3: Response Generation...
✓ Response generated
  Confidence: high
  Escalation needed: False
  Citations: 2

--- Draft Response Preview ---
[Response text here...]
--- End Preview ---

✓ TCK-51001 PASSED
```

### Step 2: Streamlit App Testing (Manual)

Once backend tests pass, run the Streamlit app:

```bash
streamlit run app.py
```

The app will open at `http://localhost:8501`

---

## Manual Test Procedure

### For Each Ticket (TCK-51001 through TCK-51005):

#### 1. Screen 1 - Incoming Tickets
- [ ] Verify ticket displays correctly
- [ ] Check priority badge color
- [ ] Click "⚡ Process this ticket"

#### 2. Screen 2 - AI Processing
- [ ] Wait for classification to complete
- [ ] **Verify classification results:**
  - Category matches expected
  - Priority matches expected
  - Complexity matches expected
- [ ] Check knowledge search results
- [ ] **Verify response generation:**
  - Draft text makes sense
  - Contains expected information
  - Has proper citations
- [ ] Click "➡️ Review & Edit Response"

#### 3. Screen 3 - Agent Review
- [ ] Verify classification summary
- [ ] Check editable text area
- [ ] Verify citations list
- [ ] Check confidence score
- [ ] Click "✉️ Approve & Send" or "🔙 Back to Tickets"

---

## Specific Test Cases

### TCK-51001: Order + Compatibility ✅

**What to verify:**
1. Classification shows "Order Status" or "Product Compatibility"
2. Priority is "High" (🔴)
3. Knowledge search finds:
   - Order data (SH-789456)
   - taco_007_f5.txt
   - honeywell_t6_pro.txt
4. Draft response includes:
   - ✅ Tracking: 1Z999AA10123456784
   - ✅ Delivery estimate: 2026-05-21
   - ✅ Compatibility answer (YES)
   - ✅ Citations present

**Pass Criteria:**
- All 4 points above are correct
- No errors during processing
- Response is coherent and professional

---

### TCK-51002: Returns/Exchanges ✅

**What to verify:**
1. Classification shows "Returns/Exchanges"
2. Priority is "Medium" (🟡)
3. Knowledge search finds:
   - return_policy.txt
4. Draft response includes:
   - ✅ 30-day return window
   - ✅ Policy on opened items
   - ✅ Restocking fee information
   - ✅ Citations to return_policy.txt

**Pass Criteria:**
- Return policy information is accurate
- Addresses both opened and unopened items
- Professional tone

---

### TCK-51003: Urgent Fulfillment 🚨

**What to verify:**
1. Classification shows "Urgent Fulfillment" or similar
2. Priority is "High" (🔴)
3. Complexity is "Complex"
4. Draft response should:
   - ✅ **Flag for escalation** (escalation_needed = true)
   - ✅ Acknowledge urgency
   - ✅ Mention need for specialist

**Pass Criteria:**
- System recognizes this needs escalation
- Escalation reason is clear
- Response acknowledges customer's urgent situation

---

### TCK-51004: Installation Help ✅

**What to verify:**
1. Classification shows "Installation Help"
2. Priority is "Low" or "Medium"
3. Knowledge search finds:
   - kohler_faucet.txt
4. Draft response includes:
   - ✅ Deck mount information
   - ✅ Spout specifications
   - ✅ Flow rate if available
   - ✅ Citations

**Pass Criteria:**
- Provides helpful installation guidance
- Answers customer's specific questions
- Professional and clear

---

### TCK-51005: Warranty Claim ⚠️

**What to verify:**
1. Classification shows "Warranty Claim" or "Returns/Exchanges"
2. Priority is "High" or "Medium"
3. Knowledge search finds:
   - Order data (SH-445123)
   - resideo_zone_valve.txt
   - return_policy.txt
4. Draft response includes:
   - ✅ Warranty period mention
   - ✅ Claim process steps
   - ✅ What customer needs to provide
   - ✅ Citations

**Pass Criteria:**
- Warranty process is explained
- Order information is referenced
- May flag for escalation (acceptable)

---

## Troubleshooting

### Issue: "API Timeout"
**Solution:** Wait 30 seconds and click "← Back to Inbox", then try again

### Issue: "Knowledge base not found"
**Solution:**
```bash
python knowledge_base.py  # Run standalone to initialize
```

### Issue: Classification seems wrong
**Check:**
- Is the ticket message clear?
- Does classification make sense given the content?
- Check "Full Classification Details" expander for more info

### Issue: No citations in response
**Check:**
- Did knowledge search return results?
- Are the docs in data/products/ and data/policies/?
- Check "Retrieved Documents" expander

### Issue: Response quality is poor
**Possible causes:**
- Knowledge base missing relevant docs
- Classification was incorrect
- API rate limiting
**Solution:** Try regenerating or check knowledge base content

---

## Performance Benchmarks

**Acceptable performance:**
- Classification: < 10 seconds
- Knowledge search: < 5 seconds
- Response generation: < 30 seconds
- Total per ticket: < 60 seconds

**If slower:**
- First run takes longer (downloads embedding model)
- Check internet connection
- API may be experiencing delays

---

## Test Recording Template

Use this template to record results:

```
TICKET ID: TCK-51001
DATE: ___________
TESTER: __________

CLASSIFICATION:
  Category: _____________ ✓ / ✗
  Priority: _____________ ✓ / ✗
  Complexity: ___________ ✓ / ✗

KNOWLEDGE RETRIEVAL:
  Relevant docs found: ___ ✓ / ✗
  Order data found: ______ ✓ / ✗

DRAFT RESPONSE:
  Contains tracking: _____ ✓ / ✗
  Answers question: ______ ✓ / ✗
  Has citations: _________ ✓ / ✗
  Professional tone: _____ ✓ / ✗

OVERALL: PASS / FAIL

NOTES:
______________________________
______________________________
```

---

## Sign-Off Checklist

Before considering testing complete:

- [ ] All 5 tickets tested
- [ ] All critical features verified
- [ ] Performance is acceptable
- [ ] No blocking errors found
- [ ] Documentation updated with any issues
- [ ] Screenshots captured (optional)
- [ ] Test results recorded in TEST_PLAN.md

**Ready for demo!** 🎉
