(function () {
  'use strict';
  var list = document.getElementById('pt-list');
  var updated = document.getElementById('pt-updated');

  function fmt(s) {
    var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return d ? d + 'd ' + h + 'h' : h ? h + 'h ' + m + 'm' : m + 'm';
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  fetch('playtime.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var players = data.players || [];
      if (!players.length) { updated.textContent = 'No playtime recorded yet.'; return; }
      updated.textContent = 'Updated ' + new Date(data.updated * 1000).toLocaleString();
      var max = players[0].seconds;
      players.forEach(function (p, i) {
        var li = el('li', 'pt-row');
        li.appendChild(el('span', 'pt-rank', String(i + 1)));
        var img = el('img', 'pt-head');
        img.src = 'https://mc-heads.net/avatar/' + encodeURIComponent(p.uuid) + '/44';
        img.alt = '';
        img.width = 44; img.height = 44; img.loading = 'lazy';
        li.appendChild(img);
        var mid = el('div');
        mid.appendChild(el('div', 'pt-name', p.name));
        var bar = el('div', 'pt-bar'), fill = el('i');
        fill.style.width = Math.max(2, p.seconds / max * 100) + '%';
        bar.appendChild(fill);
        mid.appendChild(bar);
        li.appendChild(mid);
        li.appendChild(el('span', 'pt-time', fmt(p.seconds)));
        var stats = el('dl', 'pt-stats');
        Object.keys(p.stats || {}).forEach(function (label) {
          var box = el('div');
          box.appendChild(el('dt', '', label));
          box.appendChild(el('dd', '', p.stats[label]));
          stats.appendChild(box);
        });
        li.appendChild(stats);
        list.appendChild(li);
      });
    })
    .catch(function () { updated.textContent = 'Couldn\u2019t load playtime right now.'; });
})();
