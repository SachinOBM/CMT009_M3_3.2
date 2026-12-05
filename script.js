/* M3-3.2 Roll-call simulation – Storyline Web Object
   Storyline variables (optional – create them in Storyline if you want to use them):
     RollCallCorrect  (True/False)  set to true when the learner submits the correct answer
     RollCallAttempts (Number)      number of Submit attempts
     RollCallContinue (True/False)  set to true when the learner selects Continue
   Add a trigger in Storyline, e.g. "Jump to next slide when RollCallContinue changes, if = True". */
(function () {
  'use strict';

  var PASSENGERS = [
    { id: '01', response: '“Here.”',               key: 'P' },
    { id: '02', response: '“Here.”',               key: 'P' },
    { id: '03', response: '“Here.”',               key: 'P' },
    { id: '04', response: 'No confirmed response', key: 'U' },
    { id: '05', response: '“Here.”',               key: 'P' },
    { id: '06', response: '“Here.”',               key: 'P' }
  ];
  var ANSWER = { present: 5, unaccounted: 1 };

  var FEEDBACK = {
    correct: {
      title: 'Correct.',
      body: 'Five passengers have been confirmed present. Passenger 04 has not been accounted for.',
      button: 'Continue',
      color: '#1f9d55',
      icon: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>'
    },
    incorrect: {
      title: 'Check the individual responses again.',
      body: 'Only passengers whose presence has been confirmed should be marked present.',
      button: 'Try again',
      color: '#c0161d',
      icon: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg>'
    }
  };

  var state = { called: [], status: [], done: false, correct: false, attempts: 0 };

  var el = {
    stage: document.getElementById('stage'),
    sim: document.querySelector('.sim'),
    rows: document.getElementById('rows'),
    progress: document.getElementById('progress'),
    tp: document.getElementById('tp'),
    tu: document.getElementById('tu'),
    submit: document.getElementById('submit'),
    feedback: document.getElementById('feedback'),
    fbIcon: document.getElementById('fbIcon'),
    fbTitle: document.getElementById('fbTitle'),
    fbBody: document.getElementById('fbBody'),
    fbBtn: document.getElementById('fbBtn')
  };

  /* ---------- Storyline bridge (safe if not running inside Storyline) ---------- */
  function getPlayer() {
    try {
      if (window.parent && typeof window.parent.GetPlayer === 'function') return window.parent.GetPlayer();
    } catch (e) { /* cross-origin preview */ }
    return null;
  }
  function setSLVar(name, value) {
    var p = getPlayer();
    if (p) { try { p.SetVar(name, value); } catch (e) { /* variable not defined in Storyline */ } }
  }

  /* ---------- Build rows ---------- */
  var MEGAPHONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10v4h4l5 4V6L7 10H3z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>';

  function buildRows() {
    el.rows.innerHTML = '';
    PASSENGERS.forEach(function (p, i) {
      var row = document.createElement('div');
      row.className = 'row';
      row.setAttribute('role', 'listitem');
      row.innerHTML =
        '<span class="pax"><span class="avatar" aria-hidden="true">' + p.id + '</span>Passenger ' + p.id + '</span>' +
        '<span class="resp"><button type="button" class="btn-call">' + MEGAPHONE + 'Call name</button></span>' +
        '<span class="status" role="group" aria-label="Status for Passenger ' + p.id + '">' +
          '<button type="button" class="btn-status present" aria-pressed="false" disabled>Present</button>' +
          '<button type="button" class="btn-status unacc" aria-pressed="false" disabled>Not yet accounted for</button>' +
        '</span>';

      var callBtn = row.querySelector('.btn-call');
      var presentBtn = row.querySelector('.present');
      var unaccBtn = row.querySelector('.unacc');

      callBtn.addEventListener('click', function () {
        state.called[i] = true;
        var resp = row.querySelector('.resp');
        resp.innerHTML = '<span class="response ' + (p.key === 'U' ? 'none' : 'yes') + '">' + p.response + '</span>';
        presentBtn.disabled = false;
        unaccBtn.disabled = false;
        presentBtn.focus();
      });
      presentBtn.addEventListener('click', function () { setStatus(i, 'P'); });
      unaccBtn.addEventListener('click', function () { setStatus(i, 'U'); });

      el.rows.appendChild(row);
    });
  }

  function setStatus(i, value) {
    if (state.done) return;
    state.status[i] = value;
    var row = el.rows.children[i];
    row.querySelector('.present').setAttribute('aria-pressed', value === 'P');
    row.querySelector('.unacc').setAttribute('aria-pressed', value === 'U');
    update();
  }

  /* ---------- Validation ---------- */
  function recordedCount() {
    return state.status.filter(function (s) { return s; }).length;
  }
  function ready() {
    return recordedCount() === PASSENGERS.length && el.tp.value !== '' && el.tu.value !== '';
  }
  function update() {
    el.progress.textContent = recordedCount() + ' / ' + PASSENGERS.length + ' recorded';
    el.submit.disabled = !ready() || state.done;
  }

  function submit() {
    if (!ready() || state.done) return;
    state.attempts += 1;
    var rowsOk = PASSENGERS.every(function (p, i) { return state.status[i] === p.key; });
    var totalsOk = Number(el.tp.value) === ANSWER.present && Number(el.tu.value) === ANSWER.unaccounted;
    state.correct = rowsOk && totalsOk;
    state.done = true;

    lock(true);
    if (!state.correct) {
      PASSENGERS.forEach(function (p, i) {
        el.rows.children[i].classList.toggle('wrong', state.status[i] !== p.key);
      });
    }
    showFeedback(state.correct ? FEEDBACK.correct : FEEDBACK.incorrect);
    setSLVar('RollCallAttempts', state.attempts);
    setSLVar('RollCallCorrect', state.correct);
  }

  function lock(on) {
    el.sim.classList.toggle('done', on);
    el.tp.disabled = on;
    el.tu.disabled = on;
    el.submit.disabled = true;
    Array.prototype.forEach.call(el.rows.querySelectorAll('.btn-status'), function (b, idx) {
      var rowIndex = Math.floor(idx / 2);
      b.disabled = on || !state.called[rowIndex];
    });
  }

  function showFeedback(fb) {
    el.feedback.style.setProperty('--fb', fb.color);
    el.fbIcon.innerHTML = fb.icon;
    el.fbTitle.textContent = fb.title;
    el.fbBody.textContent = fb.body;
    el.fbBtn.textContent = fb.button;
    el.feedback.hidden = false;
    el.fbBtn.focus();
  }

  function onFeedbackButton() {
    if (state.correct) {
      setSLVar('RollCallContinue', true);
      return;
    }
    // Try again: keep revealed responses, clear statuses and totals
    state.done = false;
    state.status = [];
    el.feedback.hidden = true;
    el.tp.value = '';
    el.tu.value = '';
    Array.prototype.forEach.call(el.rows.children, function (row) {
      row.classList.remove('wrong');
      row.querySelector('.present').setAttribute('aria-pressed', 'false');
      row.querySelector('.unacc').setAttribute('aria-pressed', 'false');
    });
    lock(false);
    update();
  }

  /* ---------- Scale 1195 × 760 design to the web object frame ---------- */
  function fit() {
    var s = Math.min(window.innerWidth / 1195, window.innerHeight / 760);
    if (!isFinite(s) || s <= 0) s = 1;
    el.stage.style.transform = s === 1 ? 'none' : 'scale(' + s + ')';
  }

  /* ---------- Init ---------- */
  buildRows();
  el.tp.addEventListener('input', update);
  el.tu.addEventListener('input', update);
  el.submit.addEventListener('click', submit);
  el.fbBtn.addEventListener('click', onFeedbackButton);
  window.addEventListener('resize', fit);
  fit();
  update();
})();
