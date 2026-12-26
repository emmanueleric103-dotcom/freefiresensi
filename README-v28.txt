HEFGE v28 - HACKING BOOT ANIMATION
====================================

NEW STARTING ANIMATION
- Matrix rain background
- Rotating target rings + crosshair
- Glitch HEFGE logo with cyan/red split
- Terminal lines appear one by one
- Segmented progress bar actually moves
- Percent counts 0 to 100
- Status messages change during boot
- ACCESS GRANTED final flash
- Tap anywhere to skip
- Shows once per app/session open, not every button tap
- Safety timeout so it can never trap user
- Reduced motion phones get short calm version
- Added boot to Customize and Download pages too

OLD PROBLEM FIXED
Old loader percent stayed 0% and bar stayed empty.
Now JS drives fill, percent, messages and terminal lines.

TEST
Close HEFGE completely, reopen: hacking boot plays about 2.2 seconds.
Tap another page: boot must not replay.
Tap during boot: it skips.
