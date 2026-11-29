---
id: SCHED-4515
title: List holds still; "N new" bar brings new incidents in
status: done
plan: R1, R2
---

Product's decision after the SCHED-4511 recording (at 00:12 a new incident landed on top as on-call clicked
Ack on INC-7113, and the ack went to INC-6550): "The list holds still while it is on screen; a "N new" bar
brings new incidents in on click. Ack stays on the row."

- Once incidents are on screen, the refresh (R4) no longer inserts or removes rows.
- A bar (`data-testid="new-bar"`) shows "N new incidents" when the API has incidents that are not on screen.
  It sits in a slot that always keeps its height, so showing it does not move the list.
- A click on the bar brings the new incidents in at the top (newest first) and hides the bar.
- Ack stays on each row (`ack` / `acked`), unchanged.

Acceptance: leave the board open; the top row does not change by itself; the bar appears and a click brings
the new incidents in; an Ack click always acks the row the pointer was on.
