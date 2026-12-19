/* Meta Pixel for At Home Chiropractic (ID 1598411941833783).
   Kept in its own file because the site's Content-Security-Policy blocks inline scripts.
   No health information is ever sent: only PageView, ViewContent (pricing viewed), Lead (contact/desk-wellness/posture-scan form sent), CompleteRegistration (sleep guide sign-up), InitiateCheckout (gift certificate buy click) and Schedule (booking link clicked). */
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '1598411941833783');
fbq('track', 'PageView');
(function () {
  var p = location.pathname.replace(/\.html$/, '');
  if (p === '/thanks') fbq('track', 'Lead');
  if (p === '/sleep-guide-thanks') fbq('track', 'CompleteRegistration');
  if (p === '/desk-wellness-thanks') fbq('track', 'Lead');
  if (p === '/prices' || p === '/pricing') fbq('track', 'ViewContent');
  /* Pricing lives in the #pricing section of the home page (no separate prices page):
     send ViewContent once when that section scrolls into view. No parameters. */
  var watchPricing = function () {
  var pr = document.getElementById('pricing');
  if (pr) {
    var sent = false;
    var fire = function () { if (!sent) { sent = true; fbq('track', 'ViewContent'); } };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { fire(); io.disconnect(); } });
      }, { threshold: 0.25 });
      io.observe(pr);
    } else if (location.hash === '#pricing') { fire(); }
  }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchPricing);
  else watchPricing();
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest ? ev.target.closest('a[href*="sendlynx.com/book"]') : null;
    if (a) fbq('track', 'Schedule');
    var g = ev.target.closest ? ev.target.closest('a[href*="square.link"]') : null;
    if (g) fbq('track', 'InitiateCheckout');
  }, true);
})();
