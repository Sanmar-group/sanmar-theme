/* Add custom JS code below */ 
(function () {
  var script = document.createElement("script");
  script.src = "https://tracker.metricool.com/resources/be.js";
  script.onload = function () {
    beTracker.t({
      hash: "9ef97071efe657a346386d28850b546d"
    });
  };
  document.head.appendChild(script);
})();