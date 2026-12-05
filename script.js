/* Passenger list · Roll call – Storyline Web Object
   The panel writes these Storyline variables (create the ones you use in Storyline):
     RC_Recorded     (Number)      rows with a status recorded (0–6)
     RC_Present      (Number)      rows marked Present
     RC_Unaccounted  (Number)      rows marked Not yet accounted for
     RC_AllRecorded  (True/False)  true when all six rows have a status
     RC_RowsCorrect  (True/False)  true when every row matches the answer key (Passenger 04 = not accounted for)
   The panel also watches these Storyline variables, so your own Submit / Try again buttons can drive it:
     RC_Check        (True/False)  set to True to lock the panel and tint each row green (right) or red (wrong)
     RC_Reset        (True/False)  set to True to clear all statuses (responses stay revealed); the panel sets it back to False */
(function () {
  'use strict';
  var PASSENGERS = [
    { id: '01', response: '“Here.”', key: 'P' },
    { id: '02', response: '“Here.”', key: 'P' },
    { id: '03', response: '“Here.”', key: 'P' },
    { id: '04', response: 'No confirmed response', key: 'U' },
    { id: '05', response: '“Here.”', key: 'P' },
    { id: '06', response: '“Here.”', key: 'P' }
  ];
  var state = { called: [], status: [], checked: false };
  var rowsEl = document.getElementById('rows');
  var progressEl = document.getElementById('progress');
  var stage = document.getElementById('stage');

  function player() {
    try { if (window.parent && typeof window.parent.GetPlayer === 'function') return window.parent.GetPlayer(); } catch (e) {}
    return null;
  }
  function setVar(n, v) { var p = player(); if (p) { try { p.SetVar(n, v); } catch (e) {} } }
  function getVar(n) { var p = player(); if (p) { try { return p.GetVar(n); } catch (e) {} } return undefined; }

  var MEGA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10v4h4l5 4V6L7 10H3z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>';

  PASSENGERS.forEach(function (p, i) {
    var row = document.createElement('div');
    row.className = 'row';
    row.setAttribute('role', 'listitem');
    row.innerHTML =
      '<span class="pax"><span class="avatar" aria-hidden="true">' + p.id + '</span>Passenger ' + p.id + '</span>' +
      '<span class="resp"><button type="button" class="btn-call">' + MEGA + 'Call name</button></span>' +
      '<span class="status" role="group" aria-label="Status for Passenger ' + p.id + '">' +
        '<button type="button" class="btn-status present" aria-pressed="false" disabled>Present</button>' +
        '<button type="button" class="btn-status unacc" aria-pressed="false" disabled>Not yet accounted for</button>' +
      '</span>';
    var call = row.querySelector('.btn-call'), pres = row.querySelector('.present'), un = row.querySelector('.unacc');
    call.addEventListener('click', function () {
      state.called[i] = true;
      row.querySelector('.resp').innerHTML = '<span class="response ' + (p.key === 'U' ? 'none' : 'yes') + '">' + p.response + '</span>';
      pres.disabled = false; un.disabled = false; pres.focus();
    });
    pres.addEventListener('click', function () { setStatus(i, 'P'); });
    un.addEventListener('click', function () { setStatus(i, 'U'); });
    rowsEl.appendChild(row);
  });

  function setStatus(i, v) {
    if (state.checked) return;
    state.status[i] = v;
    var row = rowsEl.children[i];
    row.querySelector('.present').setAttribute('aria-pressed', v === 'P');
    row.querySelector('.unacc').setAttribute('aria-pressed', v === 'U');
    report();
  }

  function report() {
    var rec = 0, pr = 0, un = 0, ok = true;
    PASSENGERS.forEach(function (p, i) {
      var s = state.status[i];
      if (s) rec++;
      if (s === 'P') pr++;
      if (s === 'U') un++;
      if (s !== p.key) ok = false;
    });
    progressEl.textContent = rec + ' / 6 recorded';
    setVar('RC_Recorded', rec);
    setVar('RC_Present', pr);
    setVar('RC_Unaccounted', un);
    setVar('RC_AllRecorded', rec === 6);
    setVar('RC_RowsCorrect', ok);
  }

  function check(on) {
    state.checked = on;
    stage.classList.toggle('locked', on);
    PASSENGERS.forEach(function (p, i) {
      var row = rowsEl.children[i];
      row.classList.toggle('right', on && state.status[i] === p.key);
      row.classList.toggle('wrong', on && state.status[i] !== p.key);
      Array.prototype.forEach.call(row.querySelectorAll('.btn-status'), function (b) { b.disabled = on || !state.called[i]; });
    });
  }

  function reset() {
    state.status = [];
    check(false);
    Array.prototype.forEach.call(rowsEl.children, function (row) {
      row.querySelector('.present').setAttribute('aria-pressed', 'false');
      row.querySelector('.unacc').setAttribute('aria-pressed', 'false');
    });
    report();
  }

  // Watch Storyline's RC_Check / RC_Reset (only works when published, not in Storyline preview)
  setInterval(function () {
    var c = getVar('RC_Check'), r = getVar('RC_Reset');
    if (r === true) { setVar('RC_Reset', false); setVar('RC_Check', false); reset(); return; }
    if (c === true && !state.checked) check(true);
    if (c === false && state.checked) check(false);
  }, 300);

  function fit() {
    var s = Math.min(window.innerWidth / 1195, window.innerHeight / 760);
    if (!isFinite(s) || s <= 0) s = 1;
    stage.style.transform = s === 1 ? 'none' : 'scale(' + s + ')';
  }
  window.addEventListener('resize', fit);
  fit();
  report();
})();
