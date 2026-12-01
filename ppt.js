(function () {
    'use strict';

    var DEFAULT_ORDER = ['edge-ai', 'golf', 'lumi', 'kinderbot', 'rppg'];
    var SHORT_LABELS = {
        'edge-ai': 'Edge AI Vision',
        'golf': 'Eagle Eye',
        'lumi': 'Lumi',
        'kinderbot': 'KinderBot',
        'rppg': 'rPPG'
    };

    var selectedOrder = DEFAULT_ORDER.slice();
    var isPrintCustomized = false;
    var isPresenting = false;
    var currentSlideIdx = 0;

    var modal = document.getElementById('print-modal');
    var openBtn = document.getElementById('open-print-modal-btn');
    var closeBtn = document.getElementById('close-print-modal-btn');
    var cancelBtn = document.getElementById('cancel-print-modal-btn');
    var confirmBtn = document.getElementById('confirm-print-btn');
    var selectAllBtn = document.getElementById('print-select-all');
    var clearAllBtn = document.getElementById('print-clear-all');
    var resetOrderBtn = document.getElementById('print-reset-order');
    var previewEl = document.getElementById('print-order-preview');
    var summarySlide = document.getElementById('slide-summary');
    var summaryTbody = document.getElementById('summary-tbody');

    var presentBtn = document.getElementById('toggle-present-btn');
    var hudPrev = document.getElementById('hud-prev');
    var hudNext = document.getElementById('hud-next');
    var hudExit = document.getElementById('hud-exit');
    var hudCounter = document.getElementById('hud-counter');

    var checkboxes = Array.prototype.slice.call(
        document.querySelectorAll('#print-project-list input[type="checkbox"]')
    );

    function getAllSlides() {
        return Array.prototype.slice.call(document.querySelectorAll('.slide'));
    }

    function getVisibleSlides() {
        return getAllSlides().filter(function (el) {
            return !el.classList.contains('print-excluded');
        });
    }

    /* ---------- Presentation Mode ---------- */
    function renderPresentationSlide() {
        var slides = getVisibleSlides();
        if (!slides.length) return;
        if (currentSlideIdx < 0) currentSlideIdx = 0;
        if (currentSlideIdx >= slides.length) currentSlideIdx = slides.length - 1;

        slides.forEach(function (slide, idx) {
            slide.classList.toggle('is-current-slide', idx === currentSlideIdx);
        });
        if (hudCounter) {
            hudCounter.textContent = (currentSlideIdx + 1) + ' / ' + slides.length;
        }
    }

    function enterPresentation(startIdx) {
        isPresenting = true;
        currentSlideIdx = typeof startIdx === 'number' ? startIdx : 0;
        document.body.classList.add('is-presenting');
        renderPresentationSlide();
    }

    function exitPresentation() {
        isPresenting = false;
        document.body.classList.remove('is-presenting');
        getAllSlides().forEach(function (slide) {
            slide.classList.remove('is-current-slide');
        });
    }

    function stepSlide(delta) {
        if (!isPresenting) return;
        currentSlideIdx += delta;
        renderPresentationSlide();
    }

    /* ---------- Selective PDF Print Modal ---------- */
    function syncModalUI() {
        checkboxes.forEach(function (cb) {
            var id = cb.value;
            var idx = selectedOrder.indexOf(id);
            cb.checked = idx !== -1;

            var badge = document.querySelector('[data-order-badge="' + id + '"]');
            if (badge) {
                if (idx !== -1) {
                    badge.textContent = String(idx + 1);
                    badge.classList.remove('is-empty');
                } else {
                    badge.textContent = '-';
                    badge.classList.add('is-empty');
                }
            }
        });

        var count = selectedOrder.length;
        var totalSlides = count === 0 ? 3 : 4 + count * 2;
        if (count === 0) {
            previewEl.textContent = '선택 0개 · 총 3슬라이드 (Profile, Skills, Experience만 인쇄 · Summary 제외)';
        } else {
            var listStr = selectedOrder.map(function (id, i) {
                return (i + 1) + '. ' + (SHORT_LABELS[id] || id);
            }).join(' → ');
            previewEl.textContent = '선택 ' + count + '개 · 총 ' + totalSlides + '슬라이드 | ' + listStr;
        }
    }

    function openModal() {
        if (isPresenting) exitPresentation();
        syncModalUI();
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function closeModal() {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
    }

    function applySlideLayout(order) {
        var rowsById = {};
        if (summaryTbody) {
            Array.prototype.slice.call(summaryTbody.querySelectorAll('tr[data-project]')).forEach(function (tr) {
                rowsById[tr.getAttribute('data-project')] = tr;
            });
        }

        var slidesById = {};
        Array.prototype.slice.call(document.querySelectorAll('.slide[data-project]')).forEach(function (slide) {
            var id = slide.getAttribute('data-project');
            if (!slidesById[id]) slidesById[id] = [];
            slidesById[id].push(slide);
        });

        if (summarySlide) {
            summarySlide.classList.toggle('print-excluded', order.length === 0);
        }

        var summaryAnchor = summaryTbody;
        var slideAnchor = summarySlide;

        order.forEach(function (id, idx) {
            var tr = rowsById[id];
            if (tr && summaryAnchor) {
                tr.classList.remove('print-excluded');
                var numCell = tr.querySelector('.sum-num');
                if (numCell) numCell.textContent = '(' + (idx + 1) + ')';
                var startSlide = 5 + idx * 2;
                var endSlide = startSlide + 1;
                var linkEl = tr.querySelector('.sum-link a');
                if (linkEl) linkEl.textContent = startSlide + '–' + endSlide + 'p ↗';
                summaryAnchor.appendChild(tr);
            }

            var pair = slidesById[id] || [];
            pair.forEach(function (slide) {
                slide.classList.remove('print-excluded');
                slideAnchor.parentNode.insertBefore(slide, slideAnchor.nextSibling);
                slideAnchor = slide;
            });
        });

        DEFAULT_ORDER.forEach(function (id) {
            if (order.indexOf(id) !== -1) return;
            var tr = rowsById[id];
            if (tr && summaryAnchor) {
                tr.classList.add('print-excluded');
                summaryAnchor.appendChild(tr);
            }
            var pair = slidesById[id] || [];
            pair.forEach(function (slide) {
                slide.classList.add('print-excluded');
                slideAnchor.parentNode.insertBefore(slide, slideAnchor.nextSibling);
                slideAnchor = slide;
            });
        });

        var visibleSlides = getVisibleSlides();
        var total = visibleSlides.length;
        getAllSlides().forEach(function (s) {
            s.classList.remove('is-last-print-slide');
        });
        visibleSlides.forEach(function (slide, idx) {
            var numEl = slide.querySelector('.slide-num');
            if (numEl) numEl.textContent = (idx + 1) + ' / ' + total;
        });
        if (visibleSlides.length > 0) {
            visibleSlides[visibleSlides.length - 1].classList.add('is-last-print-slide');
        }
    }

    function restoreDefaultLayout() {
        if (!isPrintCustomized) return;
        applySlideLayout(DEFAULT_ORDER);
        isPrintCustomized = false;
    }

    /* ---------- Event Listeners ---------- */
    if (openBtn) openBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

    if (modal) {
        modal.addEventListener('click', function (e) {
            if (e.target === modal) closeModal();
        });
    }

    checkboxes.forEach(function (cb) {
        cb.addEventListener('change', function () {
            var id = cb.value;
            var idx = selectedOrder.indexOf(id);
            if (cb.checked) {
                if (idx === -1) selectedOrder.push(id);
            } else {
                if (idx !== -1) selectedOrder.splice(idx, 1);
            }
            syncModalUI();
        });
    });

    if (selectAllBtn) {
        selectAllBtn.addEventListener('click', function () {
            DEFAULT_ORDER.forEach(function (id) {
                if (selectedOrder.indexOf(id) === -1) selectedOrder.push(id);
            });
            syncModalUI();
        });
    }

    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', function () {
            selectedOrder = [];
            syncModalUI();
        });
    }

    if (resetOrderBtn) {
        resetOrderBtn.addEventListener('click', function () {
            selectedOrder = DEFAULT_ORDER.slice();
            syncModalUI();
        });
    }

    if (confirmBtn) {
        confirmBtn.addEventListener('click', function () {
            applySlideLayout(selectedOrder);
            isPrintCustomized = true;
            closeModal();
            window.print();
        });
    }

    window.addEventListener('afterprint', restoreDefaultLayout);

    if (presentBtn) {
        presentBtn.addEventListener('click', function () {
            enterPresentation(0);
        });
    }
    if (hudPrev) hudPrev.addEventListener('click', function () { stepSlide(-1); });
    if (hudNext) hudNext.addEventListener('click', function () { stepSlide(1); });
    if (hudExit) hudExit.addEventListener('click', exitPresentation);

    document.addEventListener('keydown', function (e) {
        if (modal && modal.classList.contains('is-open')) {
            if (e.key === 'Escape') closeModal();
            return;
        }
        if (isPresenting) {
            if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
                e.preventDefault();
                stepSlide(1);
            } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
                e.preventDefault();
                stepSlide(-1);
            } else if (e.key === 'Escape') {
                exitPresentation();
            }
        }
    });

    syncModalUI();
})();
