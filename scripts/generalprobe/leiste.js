/* Generalprobe, nur Testseite: täuscht das Datum vor und zeigt unter dem Kopf die Leiste mit den fünf Schritten. */
(function(){
  var STEP = /*SCHRITT*/0;
  var STEPS = [
    { dir: '1-finale', label: '5. Januar', now: '2027-01-05T18:00:00+01:00', text: 'Das Finale ist gespielt.' },
    { dir: '2-archiv', label: '6. Januar', now: '2027-01-06T18:00:00+01:00', text: 'Die Archiv-Technik ist eingebaut. Neu sind nur die früheren Saisons in der Hall of Fame und auf der Team-Seite.' },
    { dir: '3-zwischensaison', label: '12. Januar', now: '2027-01-12T18:00:00+01:00', text: 'Die Startseite wechselt in die Zwischensaison.' },
    { dir: '4-saison-2027', label: 'August', now: '2027-08-01T12:00:00+02:00', text: 'Die Saison 2027 steht bereit, 2026 ist im Archiv. Auch der Draft am 30. August ist erfunden.' },
    { dir: '5-spieltag-3', label: 'Spieltag 3', now: '2027-09-28T18:00:00+02:00', text: 'Die ersten drei Spieltage der Saison 2027 sind gespielt, mit den Kadern von 2026.' }
  ];
  var step = STEPS[STEP - 1];

  /* Datum: alles, was die Seite fragt, rechnet ab dem vorgetäuschten Zeitpunkt */
  var Real = Date, shift = new Real(step.now).getTime() - Real.now();
  function Fake(){
    if(!new.target) return new Real(Real.now() + shift).toString();
    return Reflect.construct(Real, arguments.length ? arguments : [Real.now() + shift], new.target);
  }
  Object.setPrototypeOf(Fake, Real);
  Fake.prototype = Real.prototype;
  Fake.now = function(){ return Real.now() + shift; };
  Real.prototype.constructor = Fake;
  window.Date = Fake;

  /* Was vom Datum abhängt, merkt sich der Browser pro Schritt. Team und Profil gelten überall. */
  var OWN = ['draftroom-offseason', 'draftroom-confetti'];
  ['getItem', 'setItem', 'removeItem'].forEach(function(name){
    var real = Storage.prototype[name];
    Storage.prototype[name] = function(key){
      var args = [].slice.call(arguments);
      if(OWN.indexOf(key) >= 0) args[0] = 'probe' + STEP + '-' + key;
      return real.apply(this, args);
    };
  });

  var css = '.probe-bar{background:#FFF3C4;color:#3A2E00;border-bottom:1px solid #D9B93B;padding:10px 16px 12px;font-family:"Source Serif 4",Georgia,serif;font-size:14px;line-height:1.4;text-align:left;}' +
    '.probe-bar p{max-width:720px;margin:0 auto 8px;}' +
    '.probe-steps{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;max-width:720px;margin:0 auto;}' +
    '@media (max-width:519px){.probe-steps{grid-template-columns:repeat(3,1fr);}}' +
    '.probe-steps a{display:flex;align-items:center;justify-content:center;min-height:44px;padding:4px;border:1px solid #B8962A;border-radius:8px;background:#fff;color:#3A2E00;text-decoration:none;text-align:center;font-size:14px;line-height:1.2;white-space:nowrap;}' +
    '.probe-steps a[aria-current]{background:#3A2E00;border-color:#3A2E00;color:#fff;}' +
    '.probe-exit{display:flex;align-items:center;justify-content:center;max-width:720px;min-height:44px;margin:4px auto -8px;color:#3A2E00;text-decoration:underline;}';
  function target(s){ return '../' + s.dir + '/' + (location.pathname.split('/').pop() || 'start.html') + location.search + location.hash; }
  document.addEventListener('DOMContentLoaded', function(){
    var header = document.querySelector('header.topbar');
    if(!header) return;
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    var bar = document.createElement('nav'), text = document.createElement('p'), list = document.createElement('div');
    bar.className = 'probe-bar';
    bar.setAttribute('aria-label', 'Generalprobe');
    list.className = 'probe-steps';
    var strong = document.createElement('strong');
    strong.textContent = STEP === 5 ? 'Generalprobe, alle Resultate 2027 erfunden. ' : 'Generalprobe, Resultate der Woche 17 erfunden. ';
    text.append(strong, step.text);
    STEPS.forEach(function(s, i){
      var a = document.createElement('a');
      a.textContent = s.label;
      a.href = target(s);
      if(i === STEP - 1) a.setAttribute('aria-current', 'step');
      /* Erst beim Antippen, weil sich die Adresse auf der Seite ändern kann */
      a.addEventListener('click', function(){ a.href = target(s); });
      list.appendChild(a);
    });
    var exit = document.createElement('a');
    exit.className = 'probe-exit';
    exit.textContent = 'Generalprobe beenden';
    exit.href = '../../start.html';
    bar.append(text, list, exit);
    header.after(bar);
  });
})();
