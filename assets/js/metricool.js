/* Metricool website tracking for At Home Chiropractic.
   Kept in its own file because the site's Content-Security-Policy blocks inline scripts.
   Counts visits and page views only; no health information. */
function loadScript(a){var b=document.getElementsByTagName("head")[0],c=document.createElement("script");c.type="text/javascript",c.src="https://tracker.metricool.com/resources/be.js",c.onreadystatechange=a,c.onload=a,b.appendChild(c)}loadScript(function(){beTracker.t({hash:"3595860b0b6e8e95df844472aac411ea"})});
