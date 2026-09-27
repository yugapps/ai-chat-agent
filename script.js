(() => {
  const root = document.documentElement;
  const header = document.querySelector('[data-header]');
  const navToggle = document.querySelector('.nav-toggle');
  const navigation = document.querySelector('#primary-navigation');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const setNavigation = (open) => {
    if (!navToggle || !navigation) return;
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    navigation.classList.toggle('is-open', open);
  };

  if (navToggle && navigation) {
    navToggle.addEventListener('click', () => {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      setNavigation(!isOpen);
    });

    navigation.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setNavigation(false));
    });

    document.addEventListener('click', (event) => {
      if (
        navToggle.getAttribute('aria-expanded') === 'true' &&
        !navigation.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        setNavigation(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        setNavigation(false);
        navToggle.focus();
      }
    });
  }

  const revealItems = document.querySelectorAll('[data-reveal]');
  revealItems.forEach((item) => {
    const delay = item.dataset.delay;
    if (delay) item.style.transitionDelay = `${delay}ms`;
  });

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            currentObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -9% 0px', threshold: 0.08 },
    );

    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  const form = document.querySelector('#quote-form');
  const formStatus = document.querySelector('#form-status');
  const submitButton = form?.querySelector('button[type="submit"]');

  const fieldError = (field, message) => {
    const error = document.querySelector(`[data-error-for="${field.id}"]`);
    if (error) error.textContent = message;
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
  };

  const validateField = (field) => {
    const value = field.value.trim();
    let message = '';

    if (field.required && !value) {
      message = 'This field is required.';
    } else if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      message = 'Enter a valid email address.';
    }

    fieldError(field, message);
    return !message;
  };

  if (form) {
    const fields = [...form.querySelectorAll('input')];

    fields.forEach((field) => {
      field.addEventListener('blur', () => validateField(field));
      field.addEventListener('input', () => {
        if (field.getAttribute('aria-invalid') === 'true') validateField(field);
        if (formStatus?.classList.contains('is-success')) {
          formStatus.textContent = '';
          formStatus.classList.remove('is-success');
        }
      });
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const isValid = fields.map(validateField).every(Boolean);

      if (!isValid) {
        const firstInvalid = fields.find((field) => field.getAttribute('aria-invalid') === 'true');
        firstInvalid?.focus();
        if (formStatus) {
          formStatus.textContent = 'A couple of details need your attention.';
          formStatus.classList.remove('is-success');
        }
        return;
      }

      if (submitButton) {
        submitButton.setAttribute('aria-busy', 'true');
        submitButton.disabled = true;
      }
      if (formStatus) {
        formStatus.textContent = 'Preparing your inquiry…';
        formStatus.classList.remove('is-success');
      }

      window.setTimeout(() => {
        if (submitButton) {
          submitButton.removeAttribute('aria-busy');
          submitButton.disabled = false;
        }
        if (formStatus) {
          formStatus.textContent =
            'Thanks. Your inquiry is ready for the inbox connection that will be added before launch.';
          formStatus.classList.add('is-success');
        }
        form.reset();
        fields.forEach((field) => field.removeAttribute('aria-invalid'));
      }, 700);
    });
  }

  if (header) {
    const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
  }
})();
