/* ============================================================
   다빛언어인지심리연구소 홈페이지 스크립트
   - 모바일 메뉴 / 보호자 고민 카드 이동 / 30초 맞춤 찾기
   - 검사·평가 아코디언 / 바우처 카드 아코디언 / FAQ 아코디언 / 상담 문장 복사
   개인정보(이름·생년월일·전화번호)는 어디에서도 입력받지 않습니다.
   ============================================================ */
(function () {
  'use strict';

  var KAKAO_URL = 'https://pf.kakao.com/_wxaxiWX/chat';

  function $(sel, ctx) {
    return (ctx || document).querySelector(sel);
  }

  function $$(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }

  var prefersReduced = !!(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  /* ------------------------------------------------------------
     모바일 메뉴와 드롭다운
  ------------------------------------------------------------ */
  var navToggle = $('#navToggle');
  var siteNav = $('#siteNav');
  var dropdownToggles = $$('.nav-submenu-toggle');

  function closeDropdowns() {
    $$('.nav-dropdown').forEach(function (dropdown) {
      dropdown.classList.remove('is-open');
      var toggle = $('.nav-submenu-toggle', dropdown);
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
  }

  function setNavOpen(open) {
    if (!navToggle || !siteNav) return;
    siteNav.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    if (!open) closeDropdowns();
  }

  var brandLink = $('.brand');
  if (brandLink) brandLink.addEventListener('click', function () { setNavOpen(false); });

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', function () {
      setNavOpen(!siteNav.classList.contains('open'));
    });

    dropdownToggles.forEach(function (toggle) {
      toggle.addEventListener('click', function () {
        var dropdown = toggle.closest('.nav-dropdown');
        var willOpen = !dropdown.classList.contains('is-open');
        closeDropdowns();
        dropdown.classList.toggle('is-open', willOpen);
        toggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
    });

    $$('a', siteNav).forEach(function (link) {
      link.addEventListener('click', function () {
        if (link.hasAttribute('data-show-notices')) revealNoticeList();
        var hash = link.getAttribute('href');
        var target = hash && hash.charAt(0) === '#' ? document.getElementById(hash.slice(1)) : null;
        if (target) {
          var testItem = target.matches('.test-item') ? target : target.closest('.test-item');
          var testButton = testItem ? $('.test-toggle', testItem) : null;
          if (testButton) setTestOpen(testButton, true);

          var voucherButton = target.matches('.voucher-toggle') ? target : null;
          if (voucherButton) {
            var voucherItem = voucherButton.closest('.voucher-badge');
            if (voucherItem) {
              voucherItem.classList.add('open');
              voucherButton.setAttribute('aria-expanded', 'true');
            }
          }
        }
        setNavOpen(false);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setNavOpen(false);
    });
  }

  var primaryNavLinks = siteNav ? $$('a[data-section]', siteNav) : [];
  var primaryNavSections = primaryNavLinks.map(function (link) {
    return document.getElementById(link.getAttribute('data-section'));
  }).filter(Boolean);

  function updatePrimaryNav() {
    if (!primaryNavLinks.length || !primaryNavSections.length) return;
    var threshold = window.innerWidth <= 1080 ? 76 : 92;
    var activeIndex = 0;
    primaryNavSections.forEach(function (section, index) {
      if (section.getBoundingClientRect().top <= threshold) activeIndex = index;
    });
    primaryNavLinks.forEach(function (link, index) {
      if (index === activeIndex) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  var primaryNavTicking = false;
  window.addEventListener('scroll', function () {
    if (primaryNavTicking) return;
    primaryNavTicking = true;
    window.requestAnimationFrame(function () {
      updatePrimaryNav();
      primaryNavTicking = false;
    });
  }, { passive: true });
  window.addEventListener('resize', updatePrimaryNav);
  window.addEventListener('hashchange', updatePrimaryNav);
  updatePrimaryNav();

  /* ------------------------------------------------------------
     보호자 고민 카드 → 해당 프로그램으로 부드럽게 이동
  ------------------------------------------------------------ */
  function flashHighlight(el) {
    el.classList.remove('is-highlight');
    // 연속 클릭 시에도 애니메이션이 다시 시작되도록 강제로 리플로우합니다.
    void el.offsetWidth;
    el.classList.add('is-highlight');
    window.clearTimeout(el._highlightTimer);
    el._highlightTimer = window.setTimeout(function () {
      el.classList.remove('is-highlight');
    }, 2000);
  }

  function scrollToTarget(selector, rowSelector) {
    var el = document.querySelector(selector);
    if (!el) return;
    var row = rowSelector ? document.querySelector(rowSelector) : null;
    var scrollEl = row || el;
    var isSub = scrollEl.classList.contains('program-sub');
    scrollEl.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: isSub ? 'center' : 'start'
    });
    if (scrollEl.classList.contains('program-card') || isSub) {
      flashHighlight(scrollEl);
    }
    if (row) {
      var testBtn = $('.test-toggle', row);
      if (testBtn) setTestOpen(testBtn, true);
      flashHighlight(row);
    }
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', selector);
    }
  }

  $$('.concern-card').forEach(function (card) {
    card.addEventListener('click', function () {
      var target = card.getAttribute('data-target');
      if (target) scrollToTarget(target, card.getAttribute('data-highlight-row'));
    });
  });

  /* ------------------------------------------------------------
     토스트
  ------------------------------------------------------------ */
  var toastEl = $('#toast');
  var toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('show');
    }, 2600);
  }

  /* ------------------------------------------------------------
     30초 우리 아이 맞춤 찾기
  ------------------------------------------------------------ */
  var AGE = {
    a0: {
      label: '만 18개월 미만',
      tests: [],
      note: '검사 가능 시기와 방법은 아이의 현재 모습에 따라 달라질 수 있어 상담으로 안내해 드립니다.'
    },
    a1: {
      label: '만 18개월~2세 5개월',
      tests: ['language'],
      note: '웩슬러 지능검사는 만 2세 6개월부터, 기질 및 성격검사(TCI)는 만 3세부터, 정서·심리검사는 만 3~4세 전후부터 참고하실 수 있습니다.'
    },
    a2: {
      label: '만 2세 6개월~3세 11개월',
      tests: ['language', 'wisc'],
      note: '만 3세에 해당하는 경우 기질 및 성격검사(TCI, 만 3세부터)도 참고할 수 있으며, 정서·심리검사는 만 3~4세 전후부터 가능합니다.'
    },
    a3: {
      label: '만 4~6세',
      tests: ['language', 'wisc', 'tci', 'emotion'],
      note: '연령은 검사 선택을 위한 참고 정보이며, 실제 검사 가능 여부는 상담을 통해 확인합니다.'
    },
    a4: {
      label: '만 7세 이상(초등 포함)',
      tests: ['language', 'wisc', 'tci', 'emotion'],
      note: '연령은 검사 선택을 위한 참고 정보이며, 실제 검사 가능 여부는 상담을 통해 확인합니다.'
    }
  };

  var CONCERNS = {
    c1: { label: '말이 늦어요', programs: ['language'] },
    c2: { label: '읽기·학습', programs: ['literacy'] },
    c3: { label: '집중력·기억력', programs: ['cognitive', 'fie'] },
    c4: { label: '기질·성격', programs: ['eval', 'play'] },
    c5: { label: '정서·불안', programs: ['play', 'eval'] },
    c6: { label: '또래·사회성', programs: ['play'] }
  };

  var REGIONS = {
    r1: { label: '천안' },
    r2: { label: '아산(탕정·배방 등)' },
    r3: { label: '기타' }
  };

  var VOUCHERS = {
    v1: { label: '관심 있음' },
    v2: { label: '잘 모르겠음' },
    v3: { label: '일반 상담' }
  };

  var TESTS = {
    language: { name: '언어발달검사', min: '만 18개월 전후부터' },
    wisc: { name: '웩슬러 지능검사', min: '만 2세 6개월부터' },
    tci: { name: '기질 및 성격검사(TCI)', min: '만 3세부터' },
    emotion: { name: '정서·심리검사', min: '만 3~4세 전후부터' }
  };

  var PROGRAM_ORDER = ['language', 'literacy', 'cognitive', 'fie', 'play', 'eval'];

  var PROGRAMS = {
    language: {
      id: 'program-language',
      title: '언어치료',
      desc: '말과 의사소통을 아이의 발달 단계에 맞춰 살펴보고 지원합니다.'
    },
    literacy: {
      id: 'program-literacy',
      title: '난독·읽기 학습 지원',
      desc: '읽기의 기초 기능을 살펴보고 아이에게 필요한 연습을 돕습니다.'
    },
    cognitive: {
      id: 'program-cognitive',
      title: '전산화 인지치료(아이점프)',
      desc: '컴퓨터 기반 과제를 활용해 주의집중과 인지 기능을 연습합니다.'
    },
    fie: {
      id: 'program-fie',
      title: 'FIE 이스라엘 인지치료',
      desc: '문제를 풀며 생각하는 과정과 학습 전략을 연습하는 프로그램입니다.'
    },
    play: {
      id: 'program-play',
      title: '심리·놀이치료 및 사회성 그룹',
      desc: '놀이와 상호작용을 통해 감정 표현과 관계 맺기를 연습합니다.'
    },
    eval: {
      id: 'program-eval',
      title: '감각통합 및 발달·심리평가',
      desc: '감각통합 지원과 발달·심리평가 두 영역으로 진행합니다.'
    }
  };

  var VOUCHER_NAMES = [
    '장애아동가족 심리지원서비스',
    '아동·청소년 심리지원서비스',
    '천안교육지원청 치료지원(디딤카드)'
  ];

  var state = {
    step: 1,
    age: null,
    concerns: [],
    region: null,
    voucher: null,
    showingResult: false
  };

  var finderCard = $('#finderCard');
  var finderResult = $('#finderResult');
  var finderFoot = $('#finderFoot');
  var finderPrev = $('#finderPrev');
  var finderNext = $('#finderNext');
  var finderStepNum = $('#finderStepNum');
  var finderStepLabel = $('#finderStepLabel');
  var finderBar = $('#finderBar');
  var finderBarFill = $('#finderBarFill');

  var STEP_LABELS = {
    1: '1단계 · 연령',
    2: '2단계 · 궁금한 점',
    3: '3단계 · 거주 지역',
    4: '4단계 · 바우처 관심'
  };

  function optionButtons(group) {
    return $$('.opt[data-group="' + group + '"]');
  }

  function syncOptionStates() {
    optionButtons('age').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-value') === state.age ? 'true' : 'false');
    });
    optionButtons('concern').forEach(function (btn) {
      var on = state.concerns.indexOf(btn.getAttribute('data-value')) !== -1;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    optionButtons('region').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-value') === state.region ? 'true' : 'false');
    });
    optionButtons('voucher').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-value') === state.voucher ? 'true' : 'false');
    });
  }

  function stepIsValid(step) {
    if (step === 1) return !!state.age;
    if (step === 2) return state.concerns.length > 0;
    if (step === 3) return !!state.region;
    if (step === 4) return !!state.voucher;
    return false;
  }

  function updateNextState() {
    if (finderNext) finderNext.disabled = !stepIsValid(state.step);
  }

  function renderStep() {
    $$('.finder-step').forEach(function (sec) {
      sec.hidden = Number(sec.getAttribute('data-step')) !== state.step;
    });
    if (finderResult) {
      finderResult.hidden = true;
      finderResult.innerHTML = '';
    }
    if (finderFoot) finderFoot.hidden = false;
    if (finderCard) finderCard.classList.remove('is-result');

    if (finderStepLabel) finderStepLabel.textContent = STEP_LABELS[state.step];
    if (finderStepNum) finderStepNum.textContent = String(state.step);
    if (finderBarFill) finderBarFill.style.width = state.step * 25 + '%';
    if (finderBar) finderBar.setAttribute('aria-valuenow', String(state.step));
    if (finderPrev) finderPrev.disabled = state.step === 1;
    if (finderNext) finderNext.textContent = state.step === 4 ? '결과 보기' : '다음';

    syncOptionStates();
    updateNextState();
  }

  function buildInquiryMessage() {
    var age = AGE[state.age];
    var concernLabels = state.concerns.map(function (key) {
      return CONCERNS[key].label;
    });
    var lines = [];
    lines.push('안녕하세요, 다빛언어인지심리연구소에 상담 문의드립니다.');
    lines.push('');
    lines.push('· 아이 연령: ' + age.label);
    lines.push('· 궁금한 점: ' + concernLabels.join(', '));
    lines.push('· 거주 지역: ' + REGIONS[state.region].label);
    if (state.voucher === 'v1') {
      lines.push('· 바우처 관련: 바우처 이용에 관심이 있습니다.');
    } else if (state.voucher === 'v2') {
      lines.push('· 바우처 관련: 바우처 이용 가능 여부를 잘 모르겠어서 함께 확인하고 싶습니다.');
    } else {
      lines.push('· 바우처 관련: 일반 상담을 원합니다.');
    }
    lines.push('');
    lines.push('감사합니다.');
    return lines.join('\n');
  }

  function recommendedPrograms() {
    var picked = {};
    state.concerns.forEach(function (key) {
      CONCERNS[key].programs.forEach(function (p) {
        picked[p] = true;
      });
    });
    return PROGRAM_ORDER.filter(function (p) {
      return picked[p];
    });
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildVoucherBlock() {
    if (state.region === 'r3') {
      return (
        '<div class="result-block">' +
          '<h4>바우처 안내</h4>' +
          '<p class="result-voucher-info">거주 지역(기타)에서 이용 가능한 바우처는 거주지 및 제도 운영에 따라 달라질 수 있습니다.</p>' +
          '<p class="result-voucher-info">카카오톡 상담으로 이용 가능 여부를 확인해 주세요.</p>' +
        '</div>'
      );
    }
    var cards = VOUCHER_NAMES.map(function (name) {
      return '<div class="result-voucher">' + escapeHtml(name) + '</div>';
    }).join('');
    return (
      '<div class="result-block">' +
        '<h4>천안·아산 지역 바우처 안내</h4>' +
        '<div class="result-vouchers">' + cards + '</div>' +
        '<p class="result-voucher-info">천안뿐 아니라 아산(탕정·배방 등) 지역에서 바우처 신청 시에도 다빛에서 이용 가능합니다.</p>' +
        '<p class="result-voucher-info">바우처 신청용 소견서와 발달평가 결과지 발급이 가능합니다.</p>' +
        '<p class="result-note">※ 바우처 대상과 신청 일정은 거주지 및 제도 운영에 따라 달라질 수 있으므로, 신청기관에 확인해 주세요.</p>' +
      '</div>'
    );
  }

  function renderResult() {
    if (!finderResult) return;

    var age = AGE[state.age];
    var concernLabels = state.concerns.map(function (key) {
      return CONCERNS[key].label;
    });

    var testItems = age.tests.map(function (key) {
      var test = TESTS[key];
      return (
        '<li class="result-test">' +
          '<strong>' + escapeHtml(test.name) + '</strong>' +
          '<span>' + escapeHtml(test.min) + '</span>' +
        '</li>'
      );
    }).join('') || '<li class="result-test"><strong>검사 가능 시기 상담</strong><span>카카오톡 또는 전화로 문의해 주세요.</span></li>';

    var progItems = recommendedPrograms().map(function (key) {
      var p = PROGRAMS[key];
      return (
        '<a class="result-prog" href="#' + p.id + '">' +
          '<strong>' + escapeHtml(p.title) + '</strong>' +
          '<span>' + escapeHtml(p.desc) + '</span>' +
          '<em>프로그램 보기 →</em>' +
        '</a>'
      );
    }).join('');

    var message = buildInquiryMessage();

    var html =
      '<p class="result-kicker">30초 우리 아이 맞춤 찾기</p>' +
      '<h3 class="result-title">선택하신 내용을 바탕으로 정리해 드렸어요</h3>' +
      '<p class="result-sub">아래 내용은 상담 전 참고 안내이며, 카카오톡 상담 문장으로 바로 이어서 문의하실 수 있습니다.</p>' +
      '<div class="result-chips">' +
        '<span class="result-chip"><em>연령</em>' + escapeHtml(age.label) + '</span>' +
        '<span class="result-chip"><em>궁금한 점</em>' + escapeHtml(concernLabels.join(', ')) + '</span>' +
        '<span class="result-chip"><em>지역</em>' + escapeHtml(REGIONS[state.region].label) + '</span>' +
        '<span class="result-chip"><em>바우처</em>' + escapeHtml(VOUCHERS[state.voucher].label) + '</span>' +
      '</div>' +

      '<div class="result-block">' +
        '<h4>참고할 수 있는 검사</h4>' +
        '<ul class="result-test-list">' + testItems + '</ul>' +
        '<p class="result-note">※ ' + escapeHtml(age.note) + '</p>' +
      '</div>' +

      '<div class="result-block">' +
        '<h4>추천 프로그램</h4>' +
        '<div class="result-progs">' + progItems + '</div>' +
      '</div>' +

      buildVoucherBlock() +

      '<div class="result-block">' +
        '<h4>카카오톡 상담 문장</h4>' +
        '<pre class="result-msg" id="resultMsg" tabindex="0">' + escapeHtml(message) + '</pre>' +
        '<div class="result-actions">' +
          '<button type="button" class="btn btn-primary" id="copyMsgBtn">상담 문장 복사하기</button>' +
          '<a class="btn btn-kakao" href="' + KAKAO_URL + '" target="_blank" rel="noopener">카카오톡 상담 바로 열기</a>' +
        '</div>' +
        '<p class="result-disclaimer">이 결과는 상담을 대신하거나 진단을 내리는 것이 아닌 상담 전 참고 안내입니다.</p>' +
      '</div>' +

      '<div class="result-foot">' +
        '<button type="button" class="btn btn-outline" id="resultBack">이전</button>' +
        '<button type="button" class="btn btn-outline" id="resultReset">다시 하기</button>' +
      '</div>';

    finderResult.innerHTML = html;
    finderResult.hidden = false;

    $$('.finder-step').forEach(function (sec) {
      sec.hidden = true;
    });
    if (finderFoot) finderFoot.hidden = true;
    if (finderCard) finderCard.classList.add('is-result');
    if (finderStepLabel) finderStepLabel.textContent = '맞춤 결과';
    if (finderStepNum) finderStepNum.textContent = '4';
    if (finderBarFill) finderBarFill.style.width = '100%';
    if (finderBar) finderBar.setAttribute('aria-valuenow', '4');

    state.showingResult = true;

    var copyBtn = $('#copyMsgBtn', finderResult);
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        copyText(message).then(function (ok) {
          if (ok) {
            showToast('상담 문장이 복사되었습니다. 카카오톡에 붙여넣어 주세요.');
          } else {
            selectResultMessage();
            showToast('복사가 어려우면 문장을 길게 눌러 직접 복사해 주세요.');
          }
        });
      });
    }

    var backBtn = $('#resultBack', finderResult);
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        state.showingResult = false;
        state.step = 4;
        renderStep();
        scrollFinderIntoView();
      });
    }

    var resetBtn = $('#resultReset', finderResult);
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        resetFinder();
        scrollFinderIntoView();
      });
    }

    $$('.result-prog', finderResult).forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        scrollToTarget(link.getAttribute('href'));
      });
    });

    scrollFinderIntoView();
  }

  function scrollFinderIntoView() {
    if (!finderCard) return;
    var rect = finderCard.getBoundingClientRect();
    // 화면 밖으로 한참 벗어나 있을 때만 위로 부드럽게 올립니다.
    if (rect.top < 0 || rect.top > window.innerHeight * 0.6) {
      finderCard.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start'
      });
    }
  }

  function resetFinder() {
    state.step = 1;
    state.age = null;
    state.concerns = [];
    state.region = null;
    state.voucher = null;
    state.showingResult = false;
    renderStep();
  }

  /* 복사 실패 시 문장을 직접 선택해 줄 수 있게 합니다. */
  function selectResultMessage() {
    var msg = $('#resultMsg', finderResult);
    if (!msg) return;
    try {
      var range = document.createRange();
      range.selectNodeContents(msg);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (err) {
      /* 선택 지원이 없으면 조용히 넘어갑니다. */
    }
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  if (finderCard) {
    $$('.opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var group = btn.getAttribute('data-group');
        var value = btn.getAttribute('data-value');
        if (group === 'concern') {
          var idx = state.concerns.indexOf(value);
          if (idx === -1) {
            state.concerns.push(value);
          } else {
            state.concerns.splice(idx, 1);
          }
        } else if (group === 'age') {
          state.age = value;
        } else if (group === 'region') {
          state.region = value;
        } else if (group === 'voucher') {
          state.voucher = value;
        }
        syncOptionStates();
        updateNextState();
      });
    });

    if (finderPrev) {
      finderPrev.addEventListener('click', function () {
        if (state.step > 1) {
          state.step -= 1;
          renderStep();
        }
      });
    }

    if (finderNext) {
      finderNext.addEventListener('click', function () {
        if (!stepIsValid(state.step)) return;
        if (state.step < 4) {
          state.step += 1;
          renderStep();
        } else {
          renderResult();
        }
      });
    }

    renderStep();
  }

  /* ------------------------------------------------------------
     검사·평가 아코디언 (검사명을 누르면 세부 검사도구 펼침)
  ------------------------------------------------------------ */
  var testToggles = $$('.test-toggle');

  function setTestOpen(btn, open) {
    var item = btn.closest('.test-item');
    if (!item) return;
    item.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  testToggles.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.test-item');
      if (!item) return;
      setTestOpen(btn, !item.classList.contains('open'));
    });
  });

  /* ------------------------------------------------------------
     바우처 카드 접기/펼치기 아코디언
  ------------------------------------------------------------ */
  $$('.voucher-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.voucher-badge');
      if (!item) return;
      var willOpen = !item.classList.contains('open');
      item.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
  });

  /* ------------------------------------------------------------
     FAQ 아코디언
  ------------------------------------------------------------ */
  var faqButtons = $$('.faq-q');

  faqButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.faq-item');
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!item || !panel) return;
      var willOpen = !item.classList.contains('open');

      faqButtons.forEach(function (otherBtn) {
        if (otherBtn === btn) return;
        var otherItem = otherBtn.closest('.faq-item');
        var otherPanel = document.getElementById(otherBtn.getAttribute('aria-controls'));
        if (otherItem) otherItem.classList.remove('open');
        otherBtn.setAttribute('aria-expanded', 'false');
        if (otherPanel) otherPanel.hidden = true;
      });

      item.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      panel.hidden = !willOpen;
    });
  });

  /* ------------------------------------------------------------
     센터 공간 사진 크게 보기 (라이트박스)
  ------------------------------------------------------------ */
  var spaceLightbox = $('#spaceLightbox');
  var spaceLightboxImg = $('#spaceLightboxImg');
  var spaceLightboxCaption = $('#spaceLightboxCaption');
  var lastSpaceTrigger = null;

  function closeSpaceLightbox() {
    if (!spaceLightbox || spaceLightbox.hidden) return;
    spaceLightbox.hidden = true;
    document.body.classList.remove('lightbox-open');
    if (spaceLightboxImg) {
      spaceLightboxImg.removeAttribute('src');
      spaceLightboxImg.alt = '';
    }
    if (lastSpaceTrigger) {
      lastSpaceTrigger.focus();
      lastSpaceTrigger = null;
    }
  }

  function openSpaceLightbox(trigger) {
    if (!spaceLightbox || !spaceLightboxImg) return;
    var img = $('img', trigger);
    if (!img) return;
    spaceLightboxImg.src = img.getAttribute('src');
    spaceLightboxImg.alt = img.getAttribute('alt') || '';
    if (spaceLightboxCaption) {
      spaceLightboxCaption.textContent = trigger.getAttribute('data-space-caption') || '';
    }
    spaceLightbox.hidden = false;
    document.body.classList.add('lightbox-open');
    lastSpaceTrigger = trigger;
    var closeBtn = $('.lightbox-close', spaceLightbox);
    if (closeBtn) closeBtn.focus();
  }

  $$('.space-photo').forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      openSpaceLightbox(trigger);
    });
  });

  if (spaceLightbox) {
    $$('[data-lightbox-close]', spaceLightbox).forEach(function (el) {
      el.addEventListener('click', closeSpaceLightbox);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSpaceLightbox();
    });
  }


  /* ------------------------------------------------------------
     다빛소식 및 공지 데이터
     assets/notices.json을 카드, 전체 목록, 상세 팝업이 함께 사용합니다.
  ------------------------------------------------------------ */
  var noticeData = [];
  var noticeDialog = $('#noticeDialog');
  var noticeDialogContent = $('#noticeDialogContent');
  var noticeCards = $('#newsCards');
  var noticeList = $('#noticeList');
  var noticeListPanel = $('#notices');
  var lastNoticeTrigger = null;

  var noticeIconPaths = {
    calendar: [
      'M7 3.5v3M17 3.5v3M4.5 9h15',
      'M6 5h12a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-12A1.5 1.5 0 0 1 6 5z'
    ],
    certificate: [
      'M6 3.5h9l3 3V15H6zM15 3.5V7h3',
      'M10.5 11a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM9 15.2l-.8 3.3 2.3-1.1 2.3 1.1-.8-3.3'
    ],
    assessment: [
      'M6 4h12a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 6 4z',
      'M8 8h8M8 11.5h4M8 15l1.7 1.7L16 10.5'
    ]
  };

  function createNoticeIcon(name) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '28');
    svg.setAttribute('height', '28');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.7');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    (noticeIconPaths[name] || noticeIconPaths.assessment).forEach(function (pathData) {
      var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', pathData);
      svg.appendChild(path);
    });
    return svg;
  }

  function currentKoreaDate() {
    var parts = new Intl.DateTimeFormat('en', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    var values = {};
    parts.forEach(function (part) {
      if (part.type !== 'literal') values[part.type] = part.value;
    });
    return values.year + '-' + values.month + '-' + values.day;
  }

  function isNoticeEnded(notice) {
    return !!(notice.eventEndDate && currentKoreaDate() > notice.eventEndDate);
  }

  function sortedPublishedNotices() {
    return noticeData.filter(function (notice) {
      return notice && notice.isPublished === true;
    }).slice().sort(function (a, b) {
      if (!!a.isPinned !== !!b.isPinned) return a.isPinned ? -1 : 1;
      var aDate = Date.parse(a.publishedAt || '') || 0;
      var bDate = Date.parse(b.publishedAt || '') || 0;
      return bDate - aDate;
    });
  }

  function makeNoticeCard(notice, listMode) {
    var button = document.createElement('button');
    button.type = 'button';
    button.dataset.noticeId = notice.id;
    if (listMode) {
      button.className = 'notice-list-row';
      var category = document.createElement('span');
      category.className = 'news-category' + (isNoticeEnded(notice) ? ' news-status-ended' : '');
      category.textContent = isNoticeEnded(notice) ? '종료' : notice.category;
      var title = document.createElement('span');
      title.className = 'notice-list-row-title';
      title.textContent = notice.title;
      button.appendChild(category);
      button.appendChild(title);
      if (notice.publishedAt) {
        var date = document.createElement('span');
        date.className = 'notice-list-date';
        date.textContent = notice.publishedAt.replace(/-/g, '.');
        button.appendChild(date);
      }
    } else {
      button.className = 'news-card';
      button.dataset.category = notice.category;
      var image = document.createElement('img');
      image.className = 'news-card-image';
      image.src = notice.image;
      image.alt = notice.imageAlt || notice.title;
      image.loading = 'lazy';
      image.decoding = 'async';

      var cardContent = document.createElement('span');
      cardContent.className = 'news-card-content';
      var top = document.createElement('span');
      top.className = 'news-card-top';
      var icon = document.createElement('span');
      icon.className = 'news-icon';
      icon.appendChild(createNoticeIcon(notice.icon));
      var badge = document.createElement('span');
      badge.className = 'news-category';
      badge.textContent = notice.category;
      top.appendChild(icon);
      top.appendChild(badge);
      if (isNoticeEnded(notice)) {
        var ended = document.createElement('span');
        ended.className = 'news-category news-status-ended';
        ended.textContent = '종료';
        top.appendChild(ended);
      }
      var heading = document.createElement('span');
      heading.className = 'news-card-title';
      heading.textContent = notice.title;
      var summary = document.createElement('span');
      summary.className = 'news-card-summary';
      (Array.isArray(notice.summary) ? notice.summary : [notice.summary]).forEach(function (line) {
        if (!line) return;
        var p = document.createElement('p');
        p.textContent = line;
        summary.appendChild(p);
      });
      var more = document.createElement('span');
      more.className = 'news-card-more';
      more.textContent = '자세히 보기 →';
      top.setAttribute('aria-hidden', 'true');
      cardContent.appendChild(top);
      cardContent.appendChild(heading);
      cardContent.appendChild(summary);
      cardContent.appendChild(more);
      button.appendChild(image);
      button.appendChild(cardContent);
    }
    button.addEventListener('click', function () {
      openNoticeDialog(notice, button);
    });
    return button;
  }

  function renderNoticeViews() {
    if (!noticeCards || !noticeList) return;
    var sorted = sortedPublishedNotices();
    noticeCards.textContent = '';
    noticeList.textContent = '';
    if (!sorted.length) {
      var error = document.createElement('p');
      error.className = 'news-error';
      error.textContent = '현재 등록된 공지사항이 없습니다.';
      noticeCards.appendChild(error);
      noticeList.appendChild(error.cloneNode(true));
      return;
    }
    sorted.slice(0, 3).forEach(function (notice) {
      noticeCards.appendChild(makeNoticeCard(notice, false));
    });
    sorted.forEach(function (notice) {
      noticeList.appendChild(makeNoticeCard(notice, true));
    });
  }

  function revealNoticeList() {
    if (!noticeListPanel) return;
    noticeListPanel.hidden = false;
    if (newsMore) newsMore.setAttribute('aria-expanded', 'true');
    noticeListPanel.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  var newsMore = $('#newsMore');
  if (newsMore) newsMore.addEventListener('click', revealNoticeList);
  var noticeListClose = $('#noticeListClose');
  if (noticeListClose) {
    noticeListClose.addEventListener('click', function () {
      if (noticeListPanel) noticeListPanel.hidden = true;
      if (newsMore) newsMore.setAttribute('aria-expanded', 'false');
      if ($('#news')) $('#news').scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    });
  }

  function appendNoticeBodyBlock(container, block) {
    if (block.type === 'heading') {
      var heading = document.createElement('h3');
      heading.textContent = block.text || '';
      container.appendChild(heading);
    } else if (block.type === 'list') {
      var list = document.createElement('ul');
      (block.items || []).forEach(function (item) {
        var li = document.createElement('li');
        li.textContent = item;
        list.appendChild(li);
      });
      container.appendChild(list);
    } else {
      var paragraph = document.createElement('p');
      paragraph.textContent = block.text || '';
      container.appendChild(paragraph);
    }
  }

  function openNoticeDialog(notice, trigger) {
    if (!noticeDialog || !noticeDialogContent || typeof noticeDialog.showModal !== 'function') return;
    noticeDialogContent.textContent = '';
    var category = document.createElement('p');
    category.className = 'notice-dialog-category';
    category.textContent = isNoticeEnded(notice) ? notice.category + ' · 종료' : notice.category;
    var title = document.createElement('h2');
    title.className = 'notice-dialog-title';
    title.id = 'noticeDialogTitle';
    title.textContent = notice.detailTitle || notice.title;
    var body = document.createElement('div');
    body.className = 'notice-dialog-body';
    (notice.body || []).forEach(function (block) {
      appendNoticeBodyBlock(body, block);
    });
    noticeDialogContent.appendChild(category);
    noticeDialogContent.appendChild(title);
    noticeDialogContent.appendChild(body);
    lastNoticeTrigger = trigger;
    noticeDialog.showModal();
    document.body.classList.add('notice-dialog-open');
    var closeButton = $('.notice-dialog-x', noticeDialog);
    if (closeButton) closeButton.focus();
  }

  function closeNoticeDialog() {
    if (noticeDialog && noticeDialog.open) noticeDialog.close();
  }

  if (noticeDialog) {
    $$('[data-close-notice]', noticeDialog).forEach(function (button) {
      button.addEventListener('click', closeNoticeDialog);
    });
    noticeDialog.addEventListener('click', function (event) {
      if (event.target === noticeDialog) closeNoticeDialog();
    });
    noticeDialog.addEventListener('close', function () {
      document.body.classList.remove('notice-dialog-open');
      if (lastNoticeTrigger && document.contains(lastNoticeTrigger)) lastNoticeTrigger.focus();
      lastNoticeTrigger = null;
    });
  }

  var noticeRequest = Array.isArray(window.DABIT_NOTICE_PREVIEW_DATA)
    ? Promise.resolve(window.DABIT_NOTICE_PREVIEW_DATA)
    : fetch('assets/notices.json', { cache: 'no-cache' }).then(function (response) {
      if (!response.ok) throw new Error('공지 데이터 요청 실패');
      return response.json();
    });

  noticeRequest
    .then(function (data) {
      noticeData = Array.isArray(data) ? data : [];
      renderNoticeViews();
    })
    .catch(function () {
      if (!noticeCards) return;
      noticeCards.textContent = '';
      var error = document.createElement('p');
      error.className = 'news-error';
      error.textContent = '소식을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.';
      noticeCards.appendChild(error);
    });

})();
