# Proctoring System - Administrator Guide

## Quick Reference

### Event Type Summary Table

| Event Type | Severity | What It Means | Count > 5 | Count > 10 | Recommended Action |
|---|---|---|---|---|---|
| `face_lost` | 🔴 Critical | Student not visible on camera | Investigate | Fail exam | Review lighting/setup |
| `multiple_faces` | 🔴 Critical | Multiple people in frame | Disqualify | Disqualify | Suspicious - unauthorized help |
| `gaze_away` | 🟡 Warning | Looking away from screen | Monitor | Review | May be legitimate distraction |
| `device_detected` | 🟡 Warning | Phone/device in background | Monitor | Investigate | Check for unauthorized reference |
| `high_noise` | 🟡 Warning | Loud background noise | Monitor | Investigate | Possible outside help/distraction |
| `tab_hidden` | 🔴 Critical | Switched to another tab | Immediate | Fail | Accessing external resources |
| `copy_attempt` | 🟡 Warning | Tried to copy text | Monitor | Investigate | Testing boundaries of system |
| `screen_recording` | 🔴 Critical | Attempted screen recording | Disqualify | Disqualify | Unauthorized recording attempt |
| `screen_sharing` | 🔴 Critical | Screen sharing detected | Disqualify | Disqualify | Sharing exam/answers with others |
| `fullscreen_exit` | 🔴 Critical | Exited fullscreen | Immediate | Fail | Reduced monitoring attempt |
| `camera_disabled` | 🔴 Critical | Camera turned off | Disqualify | Disqualify | Malicious disconnection |
| `mic_disabled` | ℹ️ Info | Microphone muted | None | None | May be intentional |

## Interpreting Results

### Clean Exam (0 incidents)
✅ **Status**: Exam integrity verified
- Student followed all guidelines
- No suspicious behavior detected
- Result can be fully trusted

### Warning Level (1-3 incidents, mostly warnings)
⚠️ **Status**: Minor concerns, likely legitimate
- Few violations, mostly non-critical
- May have been external distractions
- Result probably valid, flag for manual review if needed

### Critical Level (1+ critical incidents)
🔴 **Status**: Significant concerns, exam integrity questionable
- One or more critical violations
- Evidence of cheating attempt
- Recommend score reduction or exam invalidation

### Disqualification Level (Multiple critical incidents)
❌ **Status**: Exam likely compromised, do not count
- Clear evidence of cheating
- Multiple critical violations
- Recommend exam repetition under strict supervision

## Common Scenarios

### Scenario: Face Lost (5+ incidents)
**Cause**: Student temporarily leaves desk, camera pointed at ceiling
**Assessment**: 
- Check time stamps - were absences during exam?
- If all absences logged, acceptable (student used restroom)
- If scattered throughout, concerning

**Action**:
- ≤ 2-3 incidents: Accept (normal distractions)
- 4-6 incidents: Flag for review, accept if justified
- 7+ incidents: Consider result invalid

### Scenario: Gaze Away (8-10 incidents)
**Cause**: Student looking at paper notes, other materials, or distracted
**Assessment**:
- Legitimate: note-taking, reading questions carefully
- Suspicious: looking at desk (notes) or away repeatedly

**Action**:
- If scattered throughout: Likely acceptable
- If clustered in time: Investigate content on desk
- If after difficult questions: Suspicious pattern

### Scenario: High Noise (3-5 incidents)
**Cause**: Background noise - construction, music, conversation
**Assessment**:
- Context matters: Is someone helping?
- Isolated loud sounds ≠ cheating
- Sustained conversation = suspicious

**Action**:
- 1-2 short incidents: Accept (inevitable noise)
- 3+ incidents over 5 minutes: Monitor carefully
- Audio quality data in metadata can help

### Scenario: Tab Hidden (Even 1)
**Cause**: Student clicked another tab to access external resources
**Assessment**:
- 1 incident: Could be accidental
- 2+ incidents: Intentional access to external info
- Pattern: If before difficult questions, very suspicious

**Action**:
- 1 incident near start: Probably accidental
- Any incident with high confidence: Major red flag
- Multiple incidents: Clear violation

### Scenario: Device Detected (2-3 incidents)
**Cause**: Phone visible in desk area
**Assessment**:
- Just visible ≠ used (could be emergency phone)
- Depends on detection context
- Check metadata for confidence level

**Action**:
- Visible but not used: Accept with note
- Visible + high gaze_away: Suspicious
- Visible + tab_hidden: Very suspicious (calling for answers)

### Scenario: Multiple Faces (Even 1)
**Cause**: Two or more people in frame
**Assessment**:
- This is critical - someone else present
- Could be roommate, family member helping
- No legitimate reason for someone else in frame

**Action**:
- CRITICAL: 1+ incidents = automatic review
- If confirmed multiple people = disqualification
- Recommend exam repetition in monitored environment

## Decision Matrix

Use this to determine exam validity:

```
Score Critical Warnings Time Pattern  Action
---  ------- -------- ---------- ------
High 0-1     0-1      Normal     ✅ ACCEPT
High 2+      Any      Any        🔴 REVIEW
High 1-2     2-3      Clustered  ⚠️ FLAG  
High 1-2     3-5      Scattered  ✅ ACCEPT
Low  0       Any      Normal     ✅ ACCEPT
Low  1+      Any      Any        ⚠️ FLAG
```

## Detailed Event Analysis

### Face Lost Pattern Recognition

**Natural pattern** (acceptable):
- 1-2 incidents at beginning (camera adjustment)
- 1-2 incidents at end (leaving desk)
- Scattered singles throughout

**Suspicious pattern** (concerning):
- Clustered absences during middle section
- Alternating on/off repeatedly (hiding something)
- Correlates with difficult questions

**Very suspicious** (likely cheating):
- Multiple prolonged absences
- Follows question reading (consulting materials)
- Returns after suspicious time period

### Gaze Away Pattern Recognition

**Natural pattern** (acceptable):
- Reading questions carefully (1-2 seconds)
- Thinking/concentration (looking down)
- Scattered throughout exam

**Concerning pattern** (investigate):
- Consistently looking away at specific times
- Following each question (reading notes)
- Duration > 3 seconds repeatedly

**Very suspicious** (likely cheating):
- Repeated pattern: read question, look away (consulting), answer
- Always looking in same direction (notes on desk/wall)
- Increases frequency on harder questions

## Quality Metrics to Review

When examining a flagged submission:

1. **Face Detection Confidence**
   - Look for `confidence` value in event metadata
   - Higher = more certain
   - < 0.6 confidence = possible false positive

2. **Event Timing**
   - Check timestamps relative to question
   - Cluster analysis: grouped vs distributed
   - Duration of incident vs exam length

3. **Severity Distribution**
   - 1-2 warnings with no critical: likely acceptable
   - Mix of warning/critical: intentional violation
   - All critical incidents: premeditated cheating

4. **Incident Context**
   - Metadata often includes brightness values
   - Frequency magnitudes for noise
   - Face count for multiple face detection

## Recommended Policies

### Automatic Acceptance
- 0 incidents = ✅ Accept
- 1-2 warning-level incidents = ✅ Accept
- All incidents "gaze_away" only = ✅ Accept

### Flag for Manual Review
- 1-2 critical incidents = 🔍 Review
- 3+ warning-level incidents = 🔍 Review
- Pattern matches "suspicious gaze_away" = 🔍 Review

### Automatic Rejection
- 3+ critical incidents = 🔴 Reject
- Any "multiple_faces" incident = 🔴 Reject
- Any "tab_hidden" + other critical = 🔴 Reject
- "screen_recording" or "screen_sharing" = 🔴 Reject
- "camera_disabled" + critical incidents = 🔴 Reject

## Student Appeals

Students may appeal decisions based on:
1. **Environmental factors**: Poor lighting, noise, family disturbance
2. **Technical issues**: Camera not working, internet lag
3. **Medical**: Legitimate restroom needs, medical condition
4. **Contextual**: Metadata showing low confidence incidents

### Appeal Review Process
1. Check metadata confidence levels
2. Review timestamp context
3. Assess reasonableness of explanation
4. Consider student history
5. Make appeal decision

### Document Appeals
Keep records of:
- Original violations
- Student explanation
- Review decision and reasoning
- Any policy exceptions made

## Maintenance & Tuning

### Monitor System Performance

Monthly, review:
- Overall incident rates
- False positive estimates
- Detection accuracy
- Student complaints

### Adjust Thresholds if Needed

If false positive rate > 5%:
- Increase thresholds in `proctoring.ts`
- Increase event throttling times
- Require more consecutive frames for alerts

If missing real cheating:
- Decrease thresholds
- Lower frame requirements
- Increase monitoring frequency

### Stay Current
- Review system documentation quarterly
- Train staff on new detection features
- Update policies as system improves
- Collect feedback from students and staff

## Example Reports

### Report 1: Clean Exam
```
Student: STU-12345
Exam: Mathematics Final
Score: 87%
Incidents: 0
Status: ✅ APPROVED
Notes: Clean examination with no incidents.
```

### Report 2: Acceptable Warnings
```
Student: STU-12346
Exam: English Final
Score: 76%
Incidents: 2 (gaze_away)
Status: ✅ APPROVED
Notes: Two instances of eye direction away - likely
normal reading behavior. No critical incidents.
```

### Report 3: Needs Review
```
Student: STU-12347
Exam: Science Final
Score: 92%
Incidents: 3 (1 tab_hidden, 2 device_detected)
Status: 🔍 REVIEW REQUIRED
Notes: One tab switching incident + device visible.
Check metadata confidence levels. May indicate
consultation of external resources. Recommend
detailed review before acceptance.
```

### Report 4: Disqualified
```
Student: STU-12348
Exam: Chemistry Final
Score: 95%
Incidents: 4 (2 multiple_faces, 2 screen_recording)
Status: 🔴 DISQUALIFIED
Notes: Multiple faces detected twice + screen
recording attempted. Clear evidence of cheating.
Recommend: Exam retake under strict supervision.
```

## Glossary

- **Critical Incident**: Major violation indicating likely cheating
- **Warning Incident**: Minor violation or suspicious behavior
- **Confidence**: AI certainty level (0-1, higher = more certain)
- **Throttling**: Limiting alert frequency to prevent spam
- **Metadata**: Additional event data like brightness, frequency values
- **False Positive**: Legitimate activity flagged as suspicious
- **Pattern Recognition**: Analyzing sequence of events for suspicious trends
