/* BACKUP (partial) of the custom JavaScript now in Ibdaa TEST — 2026-12-09.
 * Read from the theme editor screen (see live-custom-js-editor.png). The script
 * address after "tracker.metricool.com/" is cut off on screen: before any change,
 * copy the full text from the editor into this file (rollout step 0).
 * This is the Metricool tracker: it must stay as it is, our code goes below it. */
/* Add custom JS code below */
(function () {
  var script = document.createElement("script");
  script.src = "https://tracker.metricool.com/resour…";   /* ← cut off on screen */
  script.onload = function () {
    beTracker.t({
      hash: "9ef97071ef657a346386d28850b546d"   /* read from screen: check in step 0 */
    });
  };
  document.head.appendChild(script);
})();
