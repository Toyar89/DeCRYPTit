DeCRYPT it Version 1.8 - Password Launch

Extract all files and open index.html in Chrome.
Enter the password (default: decrypt) and click Unlock Game or press Enter.
The game requests full screen and plays intro.mp4 directly.
Change GAME_PASSWORD near the top of script.js to set your own password.
This client-side password is only a casual deterrent, not secure authentication.
Reloading requires the password again.
The category menu appears automatically after the introduction.
The timer waits at 01:00 until the first question appears.
Return to Main Menu and change category as often as desired; time keeps running.
Questions already displayed will not repeat during the same player's turn.
At 00:00 the Time's Up screen appears. Click Next Player to reset and return to the menu.
The next timer starts when that player sees their first question.
Space reveals the answer; Right Arrow advances the question.
Escape exits full screen. Reload to start the show again.
Edit questions.js to add questions. Change ROUND_SECONDS in script.js to adjust time.

Show Hint displays an optional clue for 3 seconds; the round clock continues.
Edit hint: "Your clue" on each question in questions.js. Omit the property or use hint: "" to disable it.
Change HINT_DURATION in script.js to adjust hint duration in milliseconds.
Suggested hints are included for all existing entries. Edit them as desired.
