/* ==========================================================================
   SŌLEA landing — interactions (vanilla JS, no dependencies)
   ========================================================================== */
(() => {
  'use strict';

  const config = window.SOLEA_CONFIG || {};
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const desktopMQ = window.matchMedia('(min-width: 1200px)');
  const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollBehavior = () => (reducedMotionMQ.matches ? 'auto' : 'smooth');

  /** A config value counts as set unless it is empty or starts with "TODO". */
  const isConfigured = (value) =>
    typeof value === 'string' && value.trim() !== '' && !value.trim().startsWith('TODO');

  /* Body scroll lock shared by both dialogs */
  let openDialogs = 0;
  const lockScroll = (lock) => {
    openDialogs = Math.max(0, openDialogs + (lock ? 1 : -1));
    document.body.classList.toggle('is-locked', openDialogs > 0);
  };

  /** Scrolls to a section and moves focus there without a second jump. */
  const goToSection = (target) => {
    if (!target) return;
    target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  };

  /* ------------------------------------------------------------------------
     1. Contact links (placeholders live in js/config.js)
     ------------------------------------------------------------------------ */
  function initContacts() {
    const contacts = config.contacts || {};

    $$('[data-contact]').forEach((link) => {
      const key = link.dataset.contact;
      const value = contacts[key];

      if (key === 'phone') {
        // Not configured: keep the fallback (#contacts → footer).
        if (isConfigured(value)) link.href = `tel:${value.replace(/[^\d+]/g, '')}`;
        return;
      }

      if (isConfigured(value)) {
        link.href = value;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        return;
      }

      link.setAttribute('aria-disabled', 'true');
      link.title = 'Link coming soon';
      link.addEventListener('click', (event) => event.preventDefault());
    });
  }

  /* ------------------------------------------------------------------------
     2. Mobile / tablet menu
     ------------------------------------------------------------------------ */
  function initMenu() {
    const dialog = $('#mobile-menu');
    const toggle = $('[data-menu-open]');
    if (!dialog || !toggle) return;

    let pendingTarget = null;

    const open = () => {
      dialog.showModal();
      toggle.setAttribute('aria-expanded', 'true');
      lockScroll(true);
    };

    const close = () => dialog.open && dialog.close();

    dialog.addEventListener('close', () => {
      toggle.setAttribute('aria-expanded', 'false');
      lockScroll(false);
      // Scroll after the dialog has returned focus to the toggle.
      if (pendingTarget) {
        const target = pendingTarget;
        pendingTarget = null;
        requestAnimationFrame(() => goToSection(target));
      }
    });

    toggle.addEventListener('click', open);
    $('[data-menu-close]', dialog).addEventListener('click', close);

    // Click on the tan frame around the panel closes the menu.
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) close();
    });

    $$('.menu__link', dialog).forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        pendingTarget = $(link.hash);
        history.replaceState(null, '', link.hash);
        close();
      });
    });

    desktopMQ.addEventListener('change', (event) => {
      if (event.matches) close();
    });
  }

  /* ------------------------------------------------------------------------
     3. Scroll spy — marks the current section in both navigations
     ------------------------------------------------------------------------ */
  function initScrollSpy() {
    const sections = $$('main > section[id]');
    const links = $$('.menu__link, .site-nav__link, .footer-nav__link');
    if (!('IntersectionObserver' in window) || !sections.length) return;

    const setCurrent = (id) => {
      links.forEach((link) => {
        if (link.hash === `#${id}`) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setCurrent(entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );

    sections.forEach((section) => observer.observe(section));
    setCurrent('home');
  }

  /* ------------------------------------------------------------------------
     4. Accessible custom select (button + listbox), styled like Figma
     ------------------------------------------------------------------------ */
  let selectCount = 0;

  class Select {
    constructor(root) {
      this.root = root;
      this.name = root.dataset.select;
      this.placeholder = root.dataset.placeholder || '';
      this.required = root.hasAttribute('data-required');
      this.options = [];
      this.value = '';
      this.activeIndex = -1;
      this.onChange = null;

      const uid = `select-${this.name}-${++selectCount}`;
      const labelId = $('.visually-hidden', root)?.id;

      root.insertAdjacentHTML(
        'beforeend',
        `<button type="button" class="field__control select__trigger" id="${uid}-trigger"
                 aria-haspopup="listbox" aria-expanded="false" aria-controls="${uid}-list"
                 aria-labelledby="${labelId} ${uid}-value">
           <span class="select__value" id="${uid}-value">${this.placeholder}</span>
           <img class="select__chevron select__chevron-down" src="assets/icons/chevron-down.svg" width="24" height="24" alt="">
           <img class="select__chevron select__chevron-up" src="assets/icons/chevron-up.svg" width="24" height="24" alt="">
         </button>
         <ul class="select__panel" id="${uid}-list" role="listbox" tabindex="-1" aria-labelledby="${labelId}"></ul>
         <input type="hidden" name="${this.name}">
         <p class="field__error">${root.dataset.error || ''}</p>`,
      );

      this.trigger = $('.select__trigger', root);
      this.valueEl = $('.select__value', root);
      this.list = $('.select__panel', root);
      this.input = $('input[type="hidden"]', root);
      this.uid = uid;

      this.trigger.addEventListener('click', () => (this.isOpen ? this.close() : this.open()));
      this.trigger.addEventListener('keydown', (event) => this.onTriggerKey(event));
      this.list.addEventListener('keydown', (event) => this.onListKey(event));
      this.list.addEventListener('click', (event) => {
        const option = event.target.closest('[role="option"]');
        if (option) this.choose(Number(option.dataset.index));
      });
      document.addEventListener('pointerdown', (event) => {
        if (this.isOpen && !root.contains(event.target)) this.close(false);
      });
    }

    get isOpen() {
      return this.root.classList.contains('is-open');
    }

    setOptions(options) {
      this.options = options;
      this.list.innerHTML = options
        .map(
          (option, index) =>
            `<li class="select__option" role="option" id="${this.uid}-opt-${index}" data-index="${index}" aria-selected="false">${option.label}</li>`,
        )
        .join('');
      if (!options.some((option) => option.value === this.value)) this.setValue('', { silent: true });
      else this.syncSelected();
    }

    setValue(value, { silent = false } = {}) {
      const option = this.options.find((item) => item.value === value);
      this.value = option ? option.value : '';
      this.input.value = this.value;
      this.valueEl.textContent = option ? option.short || option.label : this.placeholder;
      this.root.classList.toggle('has-value', Boolean(option));
      if (option) this.root.classList.remove('is-invalid');
      this.syncSelected();
      if (!silent && typeof this.onChange === 'function') this.onChange(this.value);
    }

    syncSelected() {
      $$('[role="option"]', this.list).forEach((el, index) => {
        el.setAttribute('aria-selected', String(this.options[index]?.value === this.value));
      });
    }

    open() {
      if (!this.options.length) return;
      this.root.classList.add('is-open');
      this.trigger.setAttribute('aria-expanded', 'true');
      const selected = this.options.findIndex((option) => option.value === this.value);
      this.highlight(selected >= 0 ? selected : 0);
      this.list.focus({ preventScroll: true });
    }

    close(returnFocus = true) {
      this.root.classList.remove('is-open');
      this.trigger.setAttribute('aria-expanded', 'false');
      this.list.removeAttribute('aria-activedescendant');
      if (returnFocus) this.trigger.focus({ preventScroll: true });
    }

    highlight(index) {
      const items = $$('[role="option"]', this.list);
      if (!items.length) return;
      this.activeIndex = (index + items.length) % items.length;
      items.forEach((el, i) => el.classList.toggle('is-active', i === this.activeIndex));
      const active = items[this.activeIndex];
      this.list.setAttribute('aria-activedescendant', active.id);
      active.scrollIntoView({ block: 'nearest' });
    }

    choose(index) {
      const option = this.options[index];
      if (option) this.setValue(option.value);
      this.close();
    }

    onTriggerKey(event) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        this.open();
      }
    }

    onListKey(event) {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          this.highlight(this.activeIndex + 1);
          break;
        case 'ArrowUp':
          event.preventDefault();
          this.highlight(this.activeIndex - 1);
          break;
        case 'Home':
          event.preventDefault();
          this.highlight(0);
          break;
        case 'End':
          event.preventDefault();
          this.highlight(this.options.length - 1);
          break;
        case 'Enter':
        case ' ':
          event.preventDefault();
          this.choose(this.activeIndex);
          break;
        case 'Escape':
          // Close only the list, not the surrounding dialog.
          event.preventDefault();
          event.stopPropagation();
          this.close();
          break;
        case 'Tab':
          this.close(false);
          break;
        default:
          break;
      }
    }

    validate() {
      const valid = !this.required || Boolean(this.value);
      this.root.classList.toggle('is-invalid', !valid);
      return valid;
    }

    reset() {
      this.setValue('', { silent: true });
      this.root.classList.remove('is-invalid');
      if (this.isOpen) this.close(false);
    }
  }

  /* ------------------------------------------------------------------------
     5. Booking modal
     ------------------------------------------------------------------------ */
  function initBooking() {
    const dialog = $('#booking');
    const form = $('[data-booking-form]', dialog);
    const success = $('[data-booking-success]', dialog);
    const booking = config.booking || {};
    if (!dialog || !form) return;

    const selects = {};
    $$('[data-select]', form).forEach((root) => {
      selects[root.dataset.select] = new Select(root);
    });

    // Services
    selects.service.setOptions((booking.services || []).map((s) => ({ value: s.id, label: s.label })));

    // Masters (filtered by the chosen service)
    const masters = booking.masters || [];
    const refreshMasters = () => {
      const service = selects.service.value;
      const current = selects.master.value;
      const available = masters.filter((m) => !service || m.services.includes(service));
      selects.master.setOptions(available.map((m) => ({ value: m.id, label: m.label })));
      if (available.some((m) => m.id === current)) selects.master.setValue(current, { silent: true });
    };
    selects.service.onChange = refreshMasters;
    selects.master.onChange = (id) => {
      const master = masters.find((m) => m.id === id);
      if (master && master.id !== 'any' && master.services.length === 1 && !selects.service.value) {
        selects.service.setValue(master.services[0], { silent: true });
        refreshMasters();
      }
    };
    refreshMasters();

    // Dates: the next N days, starting tomorrow
    const longFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    const shortFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
    const buildDates = () => {
      const days = [];
      const today = new Date();
      for (let i = 1; i <= (booking.daysAhead || 14); i += 1) {
        const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
        const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
        days.push({ value: iso, label: longFormat.format(day), short: shortFormat.format(day) });
      }
      return days;
    };
    selects.date.setOptions(buildDates());
    selects.time.setOptions((booking.times || []).map((t) => ({ value: t, label: t })));

    // Text inputs: clear the error state while typing
    const inputs = $$('input.field__control', form);
    inputs.forEach((input) => {
      input.addEventListener('input', () => {
        if (input.checkValidity()) input.closest('.field').classList.remove('is-invalid');
      });
    });

    const resetForm = () => {
      form.reset();
      Object.values(selects).forEach((select) => select.reset());
      refreshMasters();
      inputs.forEach((input) => input.closest('.field').classList.remove('is-invalid'));
      form.hidden = false;
      success.hidden = true;
    };

    const open = ({ service, master } = {}) => {
      resetForm();
      if (service) {
        selects.service.setValue(service, { silent: true });
        refreshMasters();
      }
      if (master) selects.master.setValue(master);
      dialog.showModal();
      lockScroll(true);
    };

    const close = () => dialog.open && dialog.close();

    dialog.addEventListener('close', () => lockScroll(false));
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) close();
    });
    $$('[data-booking-close]', dialog).forEach((btn) => btn.addEventListener('click', close));

    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-open-booking]');
      if (!trigger) return;
      event.preventDefault();
      open({ service: trigger.dataset.service, master: trigger.dataset.master });
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      let firstInvalid = null;

      ['service', 'master', 'date', 'time'].forEach((key) => {
        if (!selects[key].validate() && !firstInvalid) firstInvalid = selects[key].trigger;
      });

      inputs.forEach((input) => {
        input.value = input.value.trim();
        const valid = input.checkValidity();
        input.closest('.field').classList.toggle('is-invalid', !valid);
        input.setAttribute('aria-invalid', String(!valid));
        if (!valid && !firstInvalid) firstInvalid = input;
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const name = form.elements.name.value;
      $('.booking-success__title', success).textContent = `Thank you, ${name}!`;
      form.hidden = true;
      success.hidden = false;
      success.focus();
    });
  }

  /* ------------------------------------------------------------------------
     5b. Hero cards — accordion: exactly one card is expanded at a time.
         Mouse/pen: hovering a card expands it.
         Keyboard: focusing a card expands it; Enter follows the link.
         Touch: the first tap on a collapsed card expands it, a tap on the
         expanded card follows the link.
     ------------------------------------------------------------------------ */
  function initHeroCards() {
    const cards = $$('.hero-card');
    if (!cards.length) return;

    const expand = (card) => {
      cards.forEach((item) => item.classList.toggle('is-expanded', item === card));
    };

    let lastPointer = 'mouse';

    cards.forEach((card) => {
      const link = $('.hero-card__link', card);

      card.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'touch') expand(card);
      });

      link.addEventListener('pointerdown', (event) => {
        lastPointer = event.pointerType;
      });

      // Keyboard focus only (a tap or click focuses the link without :focus-visible).
      link.addEventListener('focus', () => {
        if (link.matches(':focus-visible')) expand(card);
      });

      link.addEventListener('click', (event) => {
        if (lastPointer === 'touch' && !card.classList.contains('is-expanded')) {
          event.preventDefault();
          expand(card);
        }
        lastPointer = 'mouse';
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Experts — desktop: hover / focus / click makes a card the active one
     ------------------------------------------------------------------------ */
  function initExperts() {
    const cards = $$('.expert');
    if (!cards.length) return;

    const activate = (card) => {
      if (!desktopMQ.matches || card.classList.contains('is-active')) return;
      cards.forEach((item) => {
        const on = item === card;
        item.classList.toggle('is-active', on);
        $('.expert__select', item).setAttribute('aria-pressed', String(on));
      });
    };

    cards.forEach((card) => {
      const select = $('.expert__select', card);
      card.addEventListener('mouseenter', () => activate(card));
      select.addEventListener('focus', () => activate(card));
      select.addEventListener('click', () => activate(card));
    });

    // Hover belongs to the whole row: crossing a gap keeps the current card,
    // leaving the row returns to the first card (Emma).
    cards[0].parentElement.addEventListener('mouseleave', () => activate(cards[0]));

    // Height of each description (incl. its 11px spacer): a static card's
    // info bar sits that much lower, so only name + role show.
    const setDescHeight = (desc) => desc.closest('.expert').style.setProperty('--desc-h', `${desc.offsetHeight}px`);
    const descObserver = new ResizeObserver((entries) => entries.forEach((entry) => setDescHeight(entry.target)));
    cards.forEach((card) => descObserver.observe($('.expert__desc', card)));

    initExpertsBookArrow(cards);
  }

  /* Tablet/mobile: the arrow under the experts carousel only books the expert
     whose card is in view; the carousel itself scrolls by swipe only. It is a
     booking trigger (data-open-booking + data-master, read by initBooking);
     this keeps data-master and the label in step with the visible card. */
  function initExpertsBookArrow(cards) {
    const button = $('.experts__next');
    const list = cards[0].parentElement;
    if (!button) return;
    const nameOf = (card) => $('.expert__name', card).firstChild.textContent.trim();

    const currentCard = () => {
      const start = list.getBoundingClientRect().left + (parseFloat(getComputedStyle(list).paddingLeft) || 0);
      return cards.reduce((best, card) =>
        Math.abs(card.getBoundingClientRect().left - start) < Math.abs(best.getBoundingClientRect().left - start) ? card : best);
    };

    const sync = () => {
      const card = currentCard();
      button.dataset.master = card.dataset.expert;
      button.setAttribute('aria-label', `Book with ${nameOf(card)}`);
    };

    let frame = 0;
    list.addEventListener('scroll', () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    }, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    sync();
  }

  /* ------------------------------------------------------------------------
     7. Carousels (tablet / mobile "next" arrows)
     ------------------------------------------------------------------------ */
  function initCarousels() {
    $$('[data-carousel-next]').forEach((button) => {
      const list = document.getElementById(button.dataset.carouselNext);
      if (!list) return;

      button.addEventListener('click', () => {
        const first = list.firstElementChild;
        if (!first) return;
        const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
        const step = first.getBoundingClientRect().width + gap;
        const atEnd = list.scrollLeft >= list.scrollWidth - list.clientWidth - 4;
        list.scrollTo({ left: atEnd ? 0 : list.scrollLeft + step, behavior: scrollBehavior() });
      });
    });
  }

  /* ------------------------------------------------------------------------
     8. Reviews — desktop slot rotation + mobile "more" toggles
     ------------------------------------------------------------------------ */
  function initReviews() {
    const list = $('#reviews-list');
    if (!list) return;
    const items = $$('.review', list);
    let busy = false;

    const rotate = (direction) => {
      if (busy) return;
      busy = true;
      list.classList.add('is-switching');

      window.setTimeout(() => {
        items.forEach((item) => {
          const slot = Number(item.dataset.slot);
          // next: slot 2 → 1, 3 → 2, 1 → 3; prev: the reverse
          item.dataset.slot = String(direction > 0 ? ((slot + 1) % 3) + 1 : (slot % 3) + 1);
        });
        // Keep DOM order equal to visual order for screen readers.
        items
          .slice()
          .sort((a, b) => a.dataset.slot - b.dataset.slot)
          .forEach((item) => list.appendChild(item));
        list.classList.remove('is-switching');
        busy = false;
      }, reducedMotionMQ.matches ? 0 : 200);
    };

    $('[data-reviews-next]')?.addEventListener('click', () => rotate(1));
    $('[data-reviews-prev]')?.addEventListener('click', () => rotate(-1));

    $$('.review__more', list).forEach((button) => {
      button.addEventListener('click', () => {
        const review = button.closest('.review');
        const expanded = review.classList.toggle('is-expanded');
        button.setAttribute('aria-expanded', String(expanded));
        button.textContent = expanded ? 'less' : 'more';
      });
    });
  }

  /* ------------------------------------------------------------------------
     9. Footer email form (no backend: validates and confirms locally)
     ------------------------------------------------------------------------ */
  function initSubscribe() {
    const form = $('[data-subscribe]');
    if (!form) return;
    const input = $('input[type="email"]', form);
    const status = $('.subscribe__status', form);

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      input.value = input.value.trim();
      if (!input.value || !input.checkValidity()) {
        input.setAttribute('aria-invalid', 'true');
        status.textContent = 'Please enter a valid email address.';
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      status.textContent = 'Thank you! (Demo: no newsletter service is connected yet.)';
      form.reset();
    });

    input.addEventListener('input', () => {
      if (status.textContent) status.textContent = '';
    });
  }

  initContacts();
  initMenu();
  initScrollSpy();
  initBooking();
  initHeroCards();
  initExperts();
  initCarousels();
  initReviews();
  initSubscribe();
})();
