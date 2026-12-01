# Oracle

An expected result is an explicit, observable prediction. A passing test or the current implementation cannot prove the business expectation is correct.

Reject: "looks normal", "A or B both pass", "should work".

Each case needs:

- stable id
- who / start state / data
- steps
- observable expected result and fail condition
- source of that expectation

Unknowns stay in clarification. Conflicts that affect an oracle block that case only.

Heal must not delete, skip, or timeout-away an oracle to obtain green.
